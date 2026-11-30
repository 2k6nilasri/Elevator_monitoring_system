"""
Hybrid Root Cause Analysis Engine for Elevator Systems
Combines Machine Learning predictions, rule-based engineering logic, and parametric thresholding
to formulate ranked hypotheses with supporting evidence and qualified technician action plans.
"""

from typing import List, Dict, Any
from app.core.config import settings
from app.services.fault_isolation import isolate_fault

SAFETY_DISCLAIMER = (
    "NOTICE: The findings, ranked hypotheses, and recommendations presented are software-generated "
    "estimates from synthetic operational telemetry and AI inference models. They DO NOT constitute a "
    "certified physical safety inspection or confirmed diagnosis. All corrective interventions must be "
    "conducted exclusively by certified elevator maintenance professionals adhering strictly to standard "
    "Lockout/Tagout (LOTO) protocols and EN 81-20 / ASME A17.1 elevator safety codes. NEVER bypass safety interlocks."
)

class RootCauseAnalysisEngine:
    def __init__(self):
        self.ref_temp_max = settings.MOTOR_TEMP_NORMAL_MAX
        self.ref_vib_max = settings.VIBRATION_NORMAL_MAX
        self.ref_door_min = settings.DOOR_CLOSE_TIME_NORMAL_MIN
        self.ref_door_max = settings.DOOR_CLOSE_TIME_NORMAL_MAX
        self.ref_volt_min = settings.VOLTAGE_NORMAL_MIN
        self.ref_volt_max = settings.VOLTAGE_NORMAL_MAX

    def analyze(self, sensor_data: Dict[str, Any], ml_prediction: str, anomaly_score: float, is_anomaly: bool) -> Dict[str, Any]:
        temp = float(sensor_data.get("motor_temperature", 50.0))
        vib = float(sensor_data.get("vibration_level", 0.5))
        door_time = float(sensor_data.get("door_closing_time", 3.0))
        door_sensor = int(sensor_data.get("door_sensor_status", 1))
        voltage = float(sensor_data.get("power_supply_voltage", 400.0))
        movement = int(sensor_data.get("movement_status", 1))
        brake = int(sensor_data.get("brake_status", 1))
        comm = int(sensor_data.get("communication_status", 1))
        pos_sensor = int(sensor_data.get("position_sensor_status", 1))

        fault = ml_prediction
        isolation = isolate_fault(fault)
        subsystem = isolation["subsystem"]

        # 1. Identify abnormal parameters
        abnormal_params = []
        evidence = []

        if temp > self.ref_temp_max:
            pct_over = round(((temp - self.ref_temp_max) / self.ref_temp_max) * 100, 1)
            abnormal_params.append({
                "parameter": "Motor Temperature",
                "value": f"{temp}°C",
                "nominal_range": f"{settings.MOTOR_TEMP_NORMAL_MIN}°C - {self.ref_temp_max}°C",
                "deviation": f"+{pct_over}% above baseline",
                "status": "Critical" if temp > settings.MOTOR_TEMP_CRITICAL else "Warning"
            })
            evidence.append(f"Motor temperature reached {temp:.1f}°C, exceeding the nominal limit of {self.ref_temp_max}°C by {pct_over}%.")
        elif temp < settings.MOTOR_TEMP_NORMAL_MIN:
            abnormal_params.append({
                "parameter": "Motor Temperature",
                "value": f"{temp}°C",
                "nominal_range": f"{settings.MOTOR_TEMP_NORMAL_MIN}°C - {self.ref_temp_max}°C",
                "deviation": "Sub-normal ambient",
                "status": "Info"
            })

        if vib > self.ref_vib_max:
            pct_over = round(((vib - self.ref_vib_max) / self.ref_vib_max) * 100, 1)
            abnormal_params.append({
                "parameter": "Vibration Level",
                "value": f"{vib:.2f} mm/s",
                "nominal_range": f"{settings.VIBRATION_NORMAL_MIN} - {self.ref_vib_max} mm/s",
                "deviation": f"+{pct_over}% above baseline",
                "status": "Critical" if vib > settings.VIBRATION_CRITICAL else "Warning"
            })
            evidence.append(f"Vibration velocity measured {vib:.2f} mm/s, exceeding normal tolerance ({self.ref_vib_max} mm/s).")

        if door_time > self.ref_door_max or door_time < self.ref_door_min or door_sensor == 0:
            status_desc = "Obstruction / Open" if door_sensor == 0 else ("Sluggish" if door_time > self.ref_door_max else "Abnormally rapid")
            abnormal_params.append({
                "parameter": "Door System",
                "value": f"{door_time:.2f}s (Sensor: {'Normal' if door_sensor == 1 else 'Fault/Tripped'})",
                "nominal_range": f"{self.ref_door_min}s - {self.ref_door_max}s",
                "deviation": status_desc,
                "status": "Warning"
            })
            evidence.append(f"Door cycle duration measured {door_time:.2f}s with optical safety status {door_sensor}.")

        if voltage < self.ref_volt_min or voltage > self.ref_volt_max:
            diff = round(voltage - 400.0, 1)
            abnormal_params.append({
                "parameter": "Power Voltage",
                "value": f"{voltage:.1f} V",
                "nominal_range": f"{self.ref_volt_min}V - {self.ref_volt_max}V",
                "deviation": f"{diff:+}V from nominal 400V",
                "status": "Critical" if (voltage < settings.VOLTAGE_CRITICAL_LOW or voltage > settings.VOLTAGE_CRITICAL_HIGH) else "Warning"
            })
            evidence.append(f"3-phase supply voltage recorded at {voltage:.1f}V (outside 380V-420V nominal).")

        if brake == 0:
            abnormal_params.append({
                "parameter": "Electromechanical Brake",
                "value": "Abnormal (Slip / Contact Open)",
                "nominal_range": "Normal / Verified",
                "deviation": "Brake switch contact discrepancy",
                "status": "Critical"
            })
            evidence.append("Electromechanical brake auxiliary contact signaled an unseated plunger or lining slippage.")

        if comm == 0:
            abnormal_params.append({
                "parameter": "Controller Bus Communication",
                "value": "Link Timeout / CRC Error",
                "nominal_range": "Active / Synchronized",
                "deviation": "Dropped heartbeat",
                "status": "Critical"
            })
            evidence.append("Serial CAN/RS-485 link between Car Top Station and Machine Room Controller timed out.")

        if pos_sensor == 0:
            abnormal_params.append({
                "parameter": "Shaft Position Sensor",
                "value": "Floor Drift / Pulse Mismatch",
                "nominal_range": "Aligned",
                "deviation": "Encoder vane discrepancy",
                "status": "Warning"
            })
            evidence.append("Absolute floor position sensor readings do not correlate with pulse tachometer count.")

        if movement == 2:
            abnormal_params.append({
                "parameter": "Movement Status",
                "value": "Irregular / Jerking Profile",
                "nominal_range": "Smooth Acceleration / Constant Velocity",
                "deviation": "Excessive ride jerk",
                "status": "Warning"
            })
            evidence.append("Motion profile sensors captured irregular jerk and uneven acceleration during car travel.")

        if is_anomaly:
            evidence.append(f"Isolation Forest marked operational pattern as an anomaly with score {anomaly_score:.3f}.")

        if not evidence:
            evidence.append("All physical parameters and safety circuit interlocks reside strictly within nominal engineering thresholds.")

        # 2. Derive Ranked Possible Root Causes & Recommendations
        root_causes, recommendations, severity = self._evaluate_hypotheses(
            fault, temp, vib, door_time, door_sensor, voltage, movement, brake, comm, pos_sensor
        )

        return {
            "detected_fault": fault,
            "suspected_subsystem": subsystem,
            "fault_severity": severity,
            "anomaly_status": "Anomaly Detected" if is_anomaly else "Normal",
            "anomaly_score": round(anomaly_score, 4),
            "abnormal_parameters": abnormal_params,
            "possible_root_causes": root_causes,
            "supporting_evidence": evidence,
            "recommended_actions": recommendations,
            "disclaimer": SAFETY_DISCLAIMER
        }

    def _evaluate_hypotheses(self, fault: str, temp: float, vib: float, door_time: float,
                             door_sensor: int, voltage: float, movement: int, brake: int,
                             comm: int, pos_sensor: int):
        causes = []
        recs = []
        severity = "Medium"

        if fault == "Motor Overheating":
            severity = "Critical" if temp > settings.MOTOR_TEMP_CRITICAL else "High"
            causes = [
                {"rank": 1, "cause": "Forced Cooling Fan / Blower Failure", "probability_pct": 48.0,
                 "description": "Auxiliary cooling motor tripped or airflow vents clogged with dust, impeding thermal dissipation."},
                {"rank": 2, "cause": "Excess Mechanical Friction in Drive Bearings", "probability_pct": 32.0,
                 "description": "Drive-end bearing grease degradation creating additional load on stator windings."},
                {"rank": 3, "cause": "Inverter Current Waveform Harmonic Distortion", "probability_pct": 20.0,
                 "description": "Drive switching frequency harmonic losses causing excessive copper heating."}
            ]
            recs = [
                "Inspect forced ventilation blower fan operation and clear machine room heat sink airways.",
                "Conduct thermal imaging scan across stator housing and motor terminal termination lugs.",
                "Measure drive output current per phase using True-RMS clamp meter to verify current balance.",
                "Review machine room ambient temperature and cooling system capacity."
            ]

        elif fault == "Excessive Vibration":
            severity = "Critical" if vib > settings.VIBRATION_CRITICAL else "High"
            causes = [
                {"rank": 1, "cause": "Drive Sheave Bearing Spalling or Pitting", "probability_pct": 52.0,
                 "description": "Mechanical race defect generating elevated peak vibration in the 500-1500Hz band."},
                {"rank": 2, "cause": "Suspension Rope Tension Imbalance", "probability_pct": 30.0,
                 "description": "Uneven load distribution across hoisting wire ropes causing harmonic oscillation during car travel."},
                {"rank": 3, "cause": "Degraded Machine Bed Anti-Vibration Isolator Pads", "probability_pct": 18.0,
                 "description": "Elastomer damping degradation allowing structural resonance transfer to building floor slab."}
            ]
            recs = [
                "Perform ISO 18738 FFT vibration analysis across X, Y, and Z axes on motor bedplate.",
                "Check individual wire rope tensions using hydraulic rope tension meter.",
                "Inspect guide shoes/roller guides for lateral wear and verify rail lubrication condition.",
                "Verify machine isolation damping rubber pads for elastomer cracking or excessive compression."
            ]

        elif fault == "Door Malfunction":
            severity = "Medium"
            causes = [
                {"rank": 1, "cause": "Door Track Foreign Object Obstruction or Dirt Accumulation", "probability_pct": 45.0,
                 "description": "Sill groove debris increasing mechanical drag torque beyond door inverter trip threshold."},
                {"rank": 2, "cause": "Infrared Light Curtain Optical Obstruction or Misalignment", "probability_pct": 35.0,
                 "description": "Optical transmitter/receiver lens dust coating or misaligned beam safety receiver."},
                {"rank": 3, "cause": "Door Clutch / Skate Mechanical Misalignment", "probability_pct": 20.0,
                 "description": "Car door driving vane gap out of specification relative to landing door roller pick-up."}
            ]
            recs = [
                "Clean car sill grooves and landing sill tracks of accumulated dirt and foreign items.",
                "Inspect and clean multi-beam infrared safety light curtain lenses; verify test trip LED.",
                "Check door drive belt tension and motor belt pulley wear.",
                "Verify door interlock contact wipe and electrical engagement depth according to EN 81-20."
            ]

        elif fault == "Power Supply Failure":
            severity = "Critical"
            causes = [
                {"rank": 1, "cause": "Building Mains 3-Phase Voltage Sag / Grid Undervoltage", "probability_pct": 55.0,
                 "description": "Utility grid voltage depression below 360V triggering inverter low-bus voltage protection."},
                {"rank": 2, "cause": "Main Isolation Contactor Contact Resistance / Pitting", "probability_pct": 28.0,
                 "description": "Burned main power contactor tips causing localized voltage drop across phases."},
                {"rank": 3, "cause": "Inverter DC Bus Capacitor Bank Degradation", "probability_pct": 17.0,
                 "description": "Capacitor ripple voltage excessive, failing to buffer transient load swings during car acceleration."}
            ]
            recs = [
                "Measure 3-phase line-to-line voltages (L1-L2, L2-L3, L3-L1) at elevator main breaker under load.",
                "Inspect main power contactors for arcing pits, discoloration, and coil hum.",
                "Verify DC bus voltage stability on the VVVF drive display during full car acceleration.",
                "Check phase-sequence and phase-failure monitoring relay status indicators."
            ]

        elif fault == "Communication Failure":
            severity = "High"
            causes = [
                {"rank": 1, "cause": "Traveling Cable Serial Bus Shield Degradation / Noise Interference", "probability_pct": 50.0,
                 "description": "Broken cable shield braid inducing electromagnetic interference onto CAN/RS-485 pair."},
                {"rank": 2, "cause": "Car Top Station (TOC) Controller Transceiver Malfunction", "probability_pct": 32.0,
                 "description": "Transient ESD or thermal failure in differential bus interface chip."},
                {"rank": 3, "cause": "Loose Terminal Connector at Machine Room Dispatcher", "probability_pct": 18.0,
                 "description": "Vibration-induced contact loosening at communication terminal block."}
            ]
            recs = [
                "Verify 120-ohm bus termination resistors at both ends of serial network with power disconnected.",
                "Inspect traveling cable flex loop for localized twisting, pinching, or physical insulation breakdown.",
                "Check 24V DC auxiliary power supply ripple to Car Top Inspection Station.",
                "Review controller error logs for CAN CRC errors or packet drop frequency."
            ]

        elif fault == "Position Sensor Error":
            severity = "High"
            causes = [
                {"rank": 1, "cause": "Shaft Magnetic Tape Reader Head Misalignment or Dust", "probability_pct": 46.0,
                 "description": "Reader head air gap deviation exceeding the ±5mm operating tolerance."},
                {"rank": 2, "cause": "Rotary Encoder Pulse Slip or Coupling Looseness", "probability_pct": 34.0,
                 "description": "Flexible encoder shaft coupling slipped, resulting in pulse count mismatch relative to floor vanes."},
                {"rank": 3, "cause": "Floor Leveling Vane Distortion or Missing Magnet", "probability_pct": 20.0,
                 "description": "Mechanical deformation of hoistway landing reference vane."}
            ]
            recs = [
                "Inspect shaft positioning reader head mounting brackets and clean magnetic tape sensor window.",
                "Perform shaft floor learning run (position calibration) via controller service terminal.",
                "Check encoder coupling set screws on motor shaft for tightness.",
                "Verify door zone leveling sensor air gap at all terminal and intermediate landings."
            ]

        elif fault == "Irregular Movement":
            severity = "High"
            causes = [
                {"rank": 1, "cause": "VVVF Speed Control Loop Gain Tuning Instability", "probability_pct": 44.0,
                 "description": "Proportional/Integral (PI) velocity loop gains causing hunting oscillation under load."},
                {"rank": 2, "cause": "Dry Guide Rail or Worn Guide Roller Bearings", "probability_pct": 36.0,
                 "description": "Boundary lubrication failure on T-section steel guide rails creating stick-slip friction."},
                {"rank": 3, "cause": "Counterweight Balance Deviation", "probability_pct": 20.0,
                 "description": "Sub-optimal counterweight overbalance ratio requiring sudden motor torque adjustments."}
            ]
            recs = [
                "Check guide rail lubrication system and verify automatic oiler wick status.",
                "Inspect car frame and counterweight roller guide assemblies for flat spots or binding.",
                "Recalibrate drive speed feedback loop and execute empty/full load brake-to-brake ride curve test.",
                "Verify counterweight balance ratio (typically 45-50% rated contract load)."
            ]

        elif fault == "Brake System Abnormality":
            severity = "Critical"
            causes = [
                {"rank": 1, "cause": "Brake Plunger Microswitch Contact Misalignment / Air Gap Deviation", "probability_pct": 52.0,
                 "description": "Brake stroke limit switch failing to confirm complete magnetic shoe lift during run request."},
                {"rank": 2, "cause": "Brake Pad Friction Lining Wear / Contamination", "probability_pct": 30.0,
                 "description": "Residual oil mist or lining glaze diminishing static holding torque capacity."},
                {"rank": 3, "cause": "Brake Solenoid Rectifier / Coil Voltage Drop", "probability_pct": 18.0,
                 "description": "Reduced coil holding voltage causing sluggish mechanical release."}
            ]
            recs = [
                "Immediately verify brake opening clearance with feeler gauge per manufacturer specifications (e.g. 0.20-0.35mm).",
                "Inspect brake shoe friction pads for glazing, oil ingress, or minimum thickness wear.",
                "Measure brake coil pick-up and hold DC voltages across terminal block.",
                "Conduct controlled static brake torque holding test with 125% rated contract load."
            ]

        elif fault == "Sensor Failure":
            severity = "Medium"
            causes = [
                {"rank": 1, "cause": "Safety Circuit Interlock Switch Micro-Oxidation", "probability_pct": 50.0,
                 "description": "High contact resistance across pit switch, governor contact, or buffer limit switch."},
                {"rank": 2, "cause": "24V DC Sensor Auxiliary Power Rail Fluctuation", "probability_pct": 30.0,
                 "description": "Switching power supply regulator drift causing intermittent optical or Hall sensor drops."},
                {"rank": 3, "cause": "Damaged Sensor Wiring Harness inside Hoistway", "probability_pct": 20.0,
                 "description": "Flex fatigue or rodent damage on auxiliary sensor wiring trunking."}
            ]
            recs = [
                "Measure loop resistance across safety circuit nodes from machine room test terminals.",
                "Check auxiliary 24V DC power supply voltage ripple under full sensor load.",
                "Inspect hoistway limit switches and pit safety switches for physical engagement and water ingress.",
                "Perform digital input diagnostic test using the elevator controller maintenance console."
            ]

        else: # Normal
            severity = "Low"
            causes = [
                {"rank": 1, "cause": "Nominal Baseline Behavior", "probability_pct": 96.0,
                 "description": "All electro-mechanical subsystems are operating within defined engineering tolerances."},
                {"rank": 2, "cause": "Minor Thermal / Dynamic Fluctuation", "probability_pct": 4.0,
                 "description": "Negligible environmental variance well within normal statistical distribution."}
            ]
            recs = [
                "Continue standard scheduled periodic maintenance inspections.",
                "Verify automatic lubrication reservoirs and keep sensor surfaces clean.",
                "Log routine monthly operating hours and cycle counts in the maintenance management portal."
            ]

        return causes, recs, severity

root_cause_engine = RootCauseAnalysisEngine()
