"""
Predictive Maintenance Engine
Performs rolling window moving averages, linear trend slope calculation,
repeated anomaly clustering, and maintenance priority scoring.
"""

from typing import List, Dict, Any
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.models import SensorData, FaultRecord, Elevator
from app.core.config import settings

class PredictiveMaintenanceEngine:
    def get_elevator_trends(self, db: Session, elevator_id: str, limit: int = 30) -> Dict[str, Any]:
        """Fetches historical readings and computes moving averages and trend slopes."""
        readings = (
            db.query(SensorData)
            .filter(SensorData.elevator_id == elevator_id)
            .order_by(SensorData.timestamp.asc())
            .all()
        )
        
        # If fewer readings, take all
        if len(readings) > limit:
            readings = readings[-limit:]

        datapoints = []
        temps = []
        vibrations = []

        window_size = 5

        for i, r in enumerate(readings):
            temps.append(r.motor_temperature)
            vibrations.append(r.vibration_level)

            # Compute moving averages
            start_idx = max(0, i - window_size + 1)
            temp_ma = sum(temps[start_idx:i+1]) / (i - start_idx + 1)
            vib_ma = sum(vibrations[start_idx:i+1]) / (i - start_idx + 1)

            datapoints.append({
                "timestamp": r.timestamp.strftime("%H:%M:%S") if r.timestamp else f"T-{i}",
                "motor_temperature": round(r.motor_temperature, 2),
                "motor_temp_ma": round(temp_ma, 2),
                "vibration_level": round(r.vibration_level, 2),
                "vibration_ma": round(vib_ma, 2),
                "voltage": round(r.power_supply_voltage, 1),
                "door_time": round(r.door_closing_time, 2),
                "floor": r.floor_position
            })

        # Calculate slope for vibration and temperature
        temp_trend = "Stable"
        vib_trend = "Stable"

        if len(temps) >= 4:
            recent_temps = temps[-5:]
            temp_diff = recent_temps[-1] - recent_temps[0]
            if temp_diff > 3.0:
                temp_trend = "Increasing"
            elif temp_diff < -3.0:
                temp_trend = "Decreasing"

            recent_vibs = vibrations[-5:]
            vib_diff = recent_vibs[-1] - recent_vibs[0]
            if vib_diff > 0.2:
                vib_trend = "Increasing"
            elif vib_diff < -0.2:
                vib_trend = "Decreasing"

        return {
            "elevator_id": elevator_id,
            "datapoints": datapoints,
            "temperature_trend": temp_trend,
            "vibration_trend": vib_trend,
            "latest_temp": round(temps[-1], 2) if temps else 0.0,
            "latest_vib": round(vibrations[-1], 2) if vibrations else 0.0,
            "ref_temp_max": settings.MOTOR_TEMP_NORMAL_MAX,
            "ref_vib_max": settings.VIBRATION_NORMAL_MAX
        }

    def generate_predictive_alerts(self, db: Session) -> List[Dict[str, Any]]:
        """Scans all registered elevators and generates predictive maintenance alerts."""
        elevators = db.query(Elevator).all()
        alerts = []

        for elv in elevators:
            readings = (
                db.query(SensorData)
                .filter(SensorData.elevator_id == elv.elevator_id)
                .order_by(SensorData.timestamp.desc())
                .limit(10)
                .all()
            )

            if len(readings) < 3:
                continue

            # Invert to chronological order
            readings = list(reversed(readings))
            vibs = [r.vibration_level for r in readings]
            temps = [r.motor_temperature for r in readings]

            # 1. Check increasing vibration trend
            if len(vibs) >= 4:
                is_vib_rising = all(vibs[i] <= vibs[i+1] + 0.05 for i in range(len(vibs)-3, len(vibs)-1)) and (vibs[-1] - vibs[-4] > 0.25)
                latest_vib = vibs[-1]
                if is_vib_rising or latest_vib > settings.VIBRATION_NORMAL_MAX:
                    priority = "Urgent" if latest_vib > settings.VIBRATION_CRITICAL else "High"
                    alerts.append({
                        "id": f"PRED-VIB-{elv.elevator_id}",
                        "elevator_id": elv.elevator_id,
                        "parameter": "Vibration Level",
                        "trend": "Monotonically Increasing",
                        "current_value": round(latest_vib, 2),
                        "baseline_value": settings.VIBRATION_NORMAL_MAX,
                        "repeated_count": len([v for v in vibs if v > settings.VIBRATION_NORMAL_MAX]),
                        "maintenance_priority": priority,
                        "message": f"Elevator {elv.elevator_id} has experienced increasing vibration readings over the previous 5 records ({vibs[-4]:.2f} -> {latest_vib:.2f} mm/s). Preventive technical inspection is recommended.",
                        "recommended_action": "Schedule hoistway rope tension verification and traction machine bedplate vibration isolation inspection."
                    })

            # 2. Check thermal accumulation trend
            if len(temps) >= 4:
                is_temp_rising = all(temps[i] <= temps[i+1] + 1.0 for i in range(len(temps)-3, len(temps)-1)) and (temps[-1] - temps[-4] > 5.0)
                latest_temp = temps[-1]
                if is_temp_rising or latest_temp > settings.MOTOR_TEMP_NORMAL_MAX:
                    priority = "Urgent" if latest_temp > settings.MOTOR_TEMP_CRITICAL else "High"
                    alerts.append({
                        "id": f"PRED-TEMP-{elv.elevator_id}",
                        "elevator_id": elv.elevator_id,
                        "parameter": "Motor Temperature",
                        "trend": "Thermal Accumulation",
                        "current_value": round(latest_temp, 1),
                        "baseline_value": settings.MOTOR_TEMP_NORMAL_MAX,
                        "repeated_count": len([t for t in temps if t > settings.MOTOR_TEMP_NORMAL_MAX]),
                        "maintenance_priority": priority,
                        "message": f"Elevator {elv.elevator_id} thermal dissipation efficiency is decaying. Stator temperature rose to {latest_temp:.1f}°C under normal traffic.",
                        "recommended_action": "Check motor auxiliary cooling fan blower circuit and clean heat sink thermal dissipation fins."
                    })

            # 3. Check repeated door cycle delays
            door_times = [r.door_closing_time for r in readings]
            sluggish_doors = [d for d in door_times if d > settings.DOOR_CLOSE_TIME_NORMAL_MAX]
            if len(sluggish_doors) >= 2:
                alerts.append({
                    "id": f"PRED-DOOR-{elv.elevator_id}",
                    "elevator_id": elv.elevator_id,
                    "parameter": "Door Mechanism",
                    "trend": "Closing Drag Friction",
                    "current_value": round(door_times[-1], 2),
                    "baseline_value": settings.DOOR_CLOSE_TIME_NORMAL_MAX,
                    "repeated_count": len(sluggish_doors),
                    "maintenance_priority": "Medium",
                    "message": f"Elevator {elv.elevator_id} door operator logged multiple slow closing cycles exceeding nominal {settings.DOOR_CLOSE_TIME_NORMAL_MAX}s.",
                    "recommended_action": "Clean car door sill grooves, inspect hanger rollers, and adjust door motor inverter close torque profile."
                })

        return alerts

predictive_engine = PredictiveMaintenanceEngine()
