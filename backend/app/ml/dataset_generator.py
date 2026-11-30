"""
Synthetic Dataset Generator for Elevator Fault Diagnosis
Generates at least 10,000 realistic records with physical parameter distributions
across normal operation and 9 fault categories.
"""

import os
import numpy as np
import pandas as pd
from app.core.config import settings

FAULT_CLASSES = [
    "Normal",
    "Motor Overheating",
    "Excessive Vibration",
    "Door Malfunction",
    "Sensor Failure",
    "Power Supply Failure",
    "Communication Failure",
    "Position Sensor Error",
    "Irregular Movement",
    "Brake System Abnormality"
]

def generate_elevator_dataset(num_records: int = 12000, save_path: str = None) -> pd.DataFrame:
    """
    Generates realistic synthetic operational data.
    Ensures balanced and edge-case samples for each fault scenario.
    """
    np.random.seed(42)
    records_per_class = num_records // len(FAULT_CLASSES)
    
    data_list = []
    
    for class_idx, fault_name in enumerate(FAULT_CLASSES):
        n = records_per_class
        
        # Nominal baselines
        # Floor position: 1 to 25
        floor_position = np.random.randint(1, 26, size=n)
        
        if fault_name == "Normal":
            # Normal parameters
            motor_temp = np.random.normal(loc=52.0, scale=6.0, size=n)
            motor_temp = np.clip(motor_temp, 35.0, 68.0)
            
            vibration = np.random.normal(loc=0.6, scale=0.2, size=n)
            vibration = np.clip(vibration, 0.15, 1.15)
            
            door_time = np.random.normal(loc=3.2, scale=0.35, size=n)
            door_time = np.clip(door_time, 2.1, 4.3)
            
            voltage = np.random.normal(loc=400.0, scale=4.5, size=n)
            voltage = np.clip(voltage, 385.0, 415.0)
            
            door_sensor = np.ones(n, dtype=int)
            movement = np.random.choice([0, 1], size=n, p=[0.25, 0.75])
            brake = np.ones(n, dtype=int)
            comm = np.ones(n, dtype=int)
            pos_sensor = np.ones(n, dtype=int)

        elif fault_name == "Motor Overheating":
            motor_temp = np.random.normal(loc=94.0, scale=8.0, size=n)
            motor_temp = np.clip(motor_temp, 76.0, 125.0)
            
            vibration = np.random.normal(loc=1.1, scale=0.35, size=n)
            vibration = np.clip(vibration, 0.4, 1.8)
            
            door_time = np.random.normal(loc=3.2, scale=0.35, size=n)
            door_time = np.clip(door_time, 2.1, 4.3)
            
            voltage = np.random.normal(loc=396.0, scale=8.0, size=n)
            voltage = np.clip(voltage, 375.0, 418.0)
            
            door_sensor = np.ones(n, dtype=int)
            movement = np.random.choice([1, 2], size=n, p=[0.7, 0.3])
            brake = np.ones(n, dtype=int)
            comm = np.ones(n, dtype=int)
            pos_sensor = np.ones(n, dtype=int)

        elif fault_name == "Excessive Vibration":
            motor_temp = np.random.normal(loc=64.0, scale=8.0, size=n)
            motor_temp = np.clip(motor_temp, 45.0, 80.0)
            
            vibration = np.random.normal(loc=2.7, scale=0.6, size=n)
            vibration = np.clip(vibration, 1.6, 5.2)
            
            door_time = np.random.normal(loc=3.2, scale=0.35, size=n)
            door_time = np.clip(door_time, 2.1, 4.3)
            
            voltage = np.random.normal(loc=400.0, scale=5.0, size=n)
            voltage = np.clip(voltage, 385.0, 415.0)
            
            door_sensor = np.ones(n, dtype=int)
            movement = np.random.choice([1, 2], size=n, p=[0.4, 0.6])
            brake = np.ones(n, dtype=int)
            comm = np.ones(n, dtype=int)
            pos_sensor = np.ones(n, dtype=int)

        elif fault_name == "Door Malfunction":
            motor_temp = np.random.normal(loc=50.0, scale=5.0, size=n)
            motor_temp = np.clip(motor_temp, 35.0, 65.0)
            
            vibration = np.random.normal(loc=0.5, scale=0.15, size=n)
            vibration = np.clip(vibration, 0.2, 0.9)
            
            # Slow closing or rapid jam
            door_time = np.random.choice([
                np.random.normal(loc=7.5, scale=1.5, size=n),
                np.random.normal(loc=0.8, scale=0.2, size=n)
            ][0])
            door_time = np.clip(door_time, 0.5, 15.0)
            
            voltage = np.random.normal(loc=400.0, scale=5.0, size=n)
            voltage = np.clip(voltage, 385.0, 415.0)
            
            door_sensor = np.random.choice([0, 1], size=n, p=[0.75, 0.25])
            movement = np.zeros(n, dtype=int) # Car usually interlocked stationary
            brake = np.ones(n, dtype=int)
            comm = np.ones(n, dtype=int)
            pos_sensor = np.ones(n, dtype=int)

        elif fault_name == "Sensor Failure":
            motor_temp = np.random.normal(loc=52.0, scale=6.0, size=n)
            vibration = np.random.normal(loc=0.6, scale=0.2, size=n)
            door_time = np.random.normal(loc=3.2, scale=0.35, size=n)
            voltage = np.random.normal(loc=398.0, scale=6.0, size=n)
            
            # Multiple sensors failing or inconsistent
            door_sensor = np.random.choice([0, 1], size=n, p=[0.5, 0.5])
            movement = np.random.choice([0, 1], size=n, p=[0.6, 0.4])
            brake = np.random.choice([0, 1], size=n, p=[0.3, 0.7])
            comm = np.ones(n, dtype=int)
            pos_sensor = np.random.choice([0, 1], size=n, p=[0.6, 0.4])

        elif fault_name == "Power Supply Failure":
            motor_temp = np.random.normal(loc=58.0, scale=8.0, size=n)
            vibration = np.random.normal(loc=0.9, scale=0.4, size=n)
            door_time = np.random.normal(loc=4.5, scale=1.0, size=n)
            
            # Severe voltage depression or surge
            voltage = np.random.choice([
                np.random.uniform(310.0, 355.0, size=n),
                np.random.uniform(445.0, 480.0, size=n)
            ][0])
            
            door_sensor = np.ones(n, dtype=int)
            movement = np.random.choice([0, 2], size=n, p=[0.6, 0.4])
            brake = np.random.choice([0, 1], size=n, p=[0.4, 0.6])
            comm = np.random.choice([0, 1], size=n, p=[0.3, 0.7])
            pos_sensor = np.ones(n, dtype=int)

        elif fault_name == "Communication Failure":
            motor_temp = np.random.normal(loc=52.0, scale=5.0, size=n)
            vibration = np.random.normal(loc=0.6, scale=0.2, size=n)
            door_time = np.random.normal(loc=3.2, scale=0.35, size=n)
            voltage = np.random.normal(loc=400.0, scale=5.0, size=n)
            
            door_sensor = np.ones(n, dtype=int)
            movement = np.random.choice([0, 1], size=n, p=[0.7, 0.3])
            brake = np.ones(n, dtype=int)
            comm = np.zeros(n, dtype=int) # Communication bus down
            pos_sensor = np.random.choice([0, 1], size=n, p=[0.4, 0.6])

        elif fault_name == "Position Sensor Error":
            motor_temp = np.random.normal(loc=53.0, scale=5.0, size=n)
            vibration = np.random.normal(loc=0.7, scale=0.25, size=n)
            door_time = np.random.normal(loc=3.2, scale=0.35, size=n)
            voltage = np.random.normal(loc=400.0, scale=5.0, size=n)
            
            door_sensor = np.ones(n, dtype=int)
            movement = np.random.choice([1, 2], size=n, p=[0.6, 0.4])
            brake = np.ones(n, dtype=int)
            comm = np.ones(n, dtype=int)
            pos_sensor = np.zeros(n, dtype=int) # Vane / pulse mismatch

        elif fault_name == "Irregular Movement":
            motor_temp = np.random.normal(loc=68.0, scale=7.0, size=n)
            vibration = np.random.normal(loc=1.8, scale=0.4, size=n)
            vibration = np.clip(vibration, 1.3, 3.2)
            door_time = np.random.normal(loc=3.2, scale=0.35, size=n)
            voltage = np.random.normal(loc=395.0, scale=8.0, size=n)
            
            door_sensor = np.ones(n, dtype=int)
            movement = np.full(n, 2, dtype=int) # Status 2: Irregular / Jerking
            brake = np.ones(n, dtype=int)
            comm = np.ones(n, dtype=int)
            pos_sensor = np.random.choice([0, 1], size=n, p=[0.2, 0.8])

        elif fault_name == "Brake System Abnormality":
            motor_temp = np.random.normal(loc=78.0, scale=10.0, size=n)
            vibration = np.random.normal(loc=1.9, scale=0.5, size=n)
            door_time = np.random.normal(loc=3.2, scale=0.35, size=n)
            voltage = np.random.normal(loc=398.0, scale=6.0, size=n)
            
            door_sensor = np.ones(n, dtype=int)
            movement = np.random.choice([0, 2], size=n, p=[0.3, 0.7])
            brake = np.zeros(n, dtype=int) # Brake unseated or slipping
            comm = np.ones(n, dtype=int)
            pos_sensor = np.ones(n, dtype=int)

        class_df = pd.DataFrame({
            "motor_temperature": np.round(motor_temp, 2),
            "vibration_level": np.round(vibration, 3),
            "door_closing_time": np.round(door_time, 2),
            "door_sensor_status": door_sensor,
            "power_supply_voltage": np.round(voltage, 1),
            "floor_position": floor_position,
            "movement_status": movement,
            "brake_status": brake,
            "communication_status": comm,
            "position_sensor_status": pos_sensor,
            "fault_label": class_idx,
            "fault_category": fault_name
        })
        
        data_list.append(class_df)

    full_df = pd.concat(data_list, ignore_index=True)
    # Shuffle dataset
    full_df = full_df.sample(frac=1.0, random_state=42).reset_index(drop=True)

    if save_path:
        os.makedirs(os.path.dirname(save_path), exist_ok=True)
        full_df.to_csv(save_path, index=False)
        print(f"Synthetic dataset saved ({len(full_df)} records) to {save_path}")

    return full_df

if __name__ == "__main__":
    out_file = os.path.join(settings.DATASETS_DIR, "synthetic_elevator_data.csv")
    generate_elevator_dataset(num_records=12000, save_path=out_file)
