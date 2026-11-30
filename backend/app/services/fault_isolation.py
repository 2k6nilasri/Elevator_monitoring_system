"""
Fault Isolation Engine
Maps detected faults to affected elevator subsystems and provides
subsystem-level diagnostic context and physical component boundaries.
"""

FAULT_SUBSYSTEM_MAP = {
    "Normal": {
        "subsystem": "Normal Subsystem State",
        "primary_components": ["All Subsystems Operating Within Tolerance"],
        "criticality": "Nominal",
        "description": "All electro-mechanical telemetry indicates normal nominal behavior."
    },
    "Motor Overheating": {
        "subsystem": "Motor System",
        "primary_components": ["Permanent Magnet Synchronous Motor / Induction Motor", "Stator Winding", "Cooling Blower", "Thermal Sensor (PT100)"],
        "criticality": "High",
        "description": "Excess thermal dissipation detected in traction motor assembly."
    },
    "Excessive Vibration": {
        "subsystem": "Motor / Traction System",
        "primary_components": ["Motor Drive Bearings", "Traction Sheave", "Suspension Ropes", "Machine Bed Vibration Dampers"],
        "criticality": "High",
        "description": "Mechanical vibration acceleration exceeding permissible ISO 18738 baseline."
    },
    "Door Malfunction": {
        "subsystem": "Door Mechanism",
        "primary_components": ["Door Drive Motor (VVVF Inverter)", "Door Hanger Rollers", "Interlock Contacts", "Light Curtain / Optical Safety Edge"],
        "criticality": "Medium",
        "description": "Sluggish travel, cycle timeout, or optical barrier obstruction detected."
    },
    "Sensor Failure": {
        "subsystem": "Sensor System",
        "primary_components": ["Safety Circuit Hall Sensors", "Door Zone Sensors", "Current Transducers", "Limit Switches"],
        "criticality": "Medium",
        "description": "Inconsistent or missing signal states from core safety chain instrumentation."
    },
    "Power Supply Failure": {
        "subsystem": "Electrical Power System",
        "primary_components": ["Main 3-Phase Breaker / Contactor", "Phase Failure Relay", "DC Bus Capacitors", "UPS Emergency Lowering Battery"],
        "criticality": "Critical",
        "description": "Voltage sags, surges, or phase imbalance beyond permissible 380-420V nominal range."
    },
    "Communication Failure": {
        "subsystem": "Communication System",
        "primary_components": ["CAN Bus Transceivers", "Traveling Cable Shielded Serial Pairs", "Car Top Station (TOC) Node", "Machine Room Master Controller"],
        "criticality": "High",
        "description": "Packet collision, CRC checksum mismatch, or bus heartbeat timeout between Car Controller and Group Controller."
    },
    "Position Sensor Error": {
        "subsystem": "Position Detection System",
        "primary_components": ["Shaft Magnetic Tape / Encoder", "Floor Selector Vane Switches", "Car Position Reader Head"],
        "criticality": "High",
        "description": "Discrepancy between pulse encoder count and absolute shaft floor reference markers."
    },
    "Irregular Movement": {
        "subsystem": "Motor / Drive System",
        "primary_components": ["VVVF Inverter IGBT Modules", "Closed-Loop Speed Encoder", "Guide Shoe Liners", "Guide Rails Alignment"],
        "criticality": "High",
        "description": "Jerk, acceleration spikes, or sudden deceleration profiles violating ride comfort boundaries."
    },
    "Brake System Abnormality": {
        "subsystem": "Brake System",
        "primary_components": ["Dual Magnetic Plungers", "Brake Lining Pads", "Microswitch Air Gap Sensor", "Brake Coil Rectifier"],
        "criticality": "Critical",
        "description": "Incomplete brake opening, drag friction, or unintended movement protection (UCMP) trip trigger."
    }
}

def isolate_fault(fault_category: str) -> dict:
    """Returns the subsystem mapping for a given fault category."""
    return FAULT_SUBSYSTEM_MAP.get(fault_category, {
        "subsystem": "General Auxiliary Subsystem",
        "primary_components": ["Undefined Component"],
        "criticality": "Medium",
        "description": "Unknown fault signature detected."
    })
