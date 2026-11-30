import React, { useState } from 'react';
import { 
  Network, 
  Cpu, 
  Layers, 
  HelpCircle, 
  ShieldAlert, 
  CheckCircle, 
  AlertTriangle,
  Wrench,
  Search,
  BookOpen
} from 'lucide-react';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';

const KNOWLEDGE_BASE = [
  {
    category: 'Motor Overheating',
    subsystem: 'Motor System',
    criticality: 'High',
    primaryComponents: ['Permanent Magnet Synchronous Motor', 'Stator Windings', 'Cooling Fan Blower', 'PT100 Temperature Sensors'],
    symptoms: 'Motor temperature exceeding 70°C nominal threshold, irregular speed drift under full load.',
    causes: [
      { rank: 1, cause: 'Forced Cooling Blower Failure', prob: '48%', desc: 'Auxiliary cooling fan motor failure or airflow vents obstructed with dust and lint.' },
      { rank: 2, cause: 'Drive Bearing Friction & Lubrication Breakdown', prob: '32%', desc: 'Bearing grease drying or cage pitting generating additional mechanical friction torque.' },
      { rank: 3, cause: 'Inverter Current Waveform Harmonics', prob: '20%', desc: 'Drive switching frequency mismatch resulting in excessive eddy current and copper losses.' }
    ],
    supportingConditions: 'Stator temperature > 85°C, high duty cycle, ambient machine room temperature > 38°C.',
    recommendations: [
      'Inspect forced ventilation blower fan operation and clear machine room heat sink airways.',
      'Conduct thermal imaging scan across stator housing and motor terminal lugs.',
      'Measure drive output current per phase using True-RMS clamp meter to verify balance.'
    ]
  },
  {
    category: 'Excessive Vibration',
    subsystem: 'Motor / Traction System',
    criticality: 'High',
    primaryComponents: ['Drive Sheave', 'Motor Bearings', 'Suspension Wire Ropes', 'Machine Bed Dampers'],
    symptoms: 'Vibration velocity > 1.2 mm/s, acoustic rumbling or harmonics during acceleration.',
    causes: [
      { rank: 1, cause: 'Sheave Bearing Race Spalling / Pitting', prob: '52%', desc: 'Localized fatigue pit on bearing race exciting 500-1500Hz structural harmonics.' },
      { rank: 2, cause: 'Suspension Rope Tension Imbalance', prob: '30%', desc: 'Uneven load sharing between hoist ropes inducing lateral car cab oscillations.' },
      { rank: 3, cause: 'Degraded Bedplate Vibration Dampers', prob: '18%', desc: 'Hardened elastomer damping pads transmitting machine vibration to the building slab.' }
    ],
    supportingConditions: 'Peak-to-peak vibration exceeding 1.2 mm/s, constant velocity phase vibration.',
    recommendations: [
      'Perform ISO 18738 FFT vibration analysis across X, Y, and Z axes on motor bedplate.',
      'Check individual wire rope tensions using hydraulic rope tension meter.',
      'Inspect guide shoes/roller guides for lateral wear and verify rail lubrication condition.'
    ]
  },
  {
    category: 'Door Malfunction',
    subsystem: 'Door Mechanism',
    criticality: 'Medium',
    primaryComponents: ['Door Inverter Drive', 'Hanger Rollers', 'Light Curtain Infrared Safety Edge', 'Interlock Contacts'],
    symptoms: 'Door closing duration > 4.5s or < 1.0s, repeated reopen cycles, interlock bounce.',
    causes: [
      { rank: 1, cause: 'Door Track Foreign Object Obstruction', prob: '45%', desc: 'Debris inside sill tracks increasing mechanical resistance beyond motor torque limits.' },
      { rank: 2, cause: 'Light Curtain Optical Misalignment', prob: '35%', desc: 'Dust coating on infrared lenses or optical axis vibration triggering false trip.' },
      { rank: 3, cause: 'Door Clutch Mechanical Wear', prob: '20%', desc: 'Landing door roller pick-up clearance out of tolerance.' }
    ],
    supportingConditions: 'Door sensor status = 0 (tripped), closing duration > 6.0 seconds.',
    recommendations: [
      'Clean car sill grooves and landing sill tracks of accumulated dirt and debris.',
      'Inspect and clean multi-beam infrared safety light curtain lenses; verify test trip LED.',
      'Check door drive belt tension and motor belt pulley wear.'
    ]
  },
  {
    category: 'Power Supply Failure',
    subsystem: 'Electrical Power System',
    criticality: 'Critical',
    primaryComponents: ['Main Isolation Contactor', 'Phase Failure Relay', 'Inverter DC Bus Capacitors', 'Braking Resistor'],
    symptoms: '3-Phase supply voltage < 380V or > 420V, inverter undervoltage fault lockouts.',
    causes: [
      { rank: 1, cause: 'Building Mains 3-Phase Grid Undervoltage', prob: '55%', desc: 'Grid brownout or transformer tap mismatch depressing bus voltage.' },
      { rank: 2, cause: 'Main Isolation Contactor Tip Oxidation', prob: '28%', desc: 'High contact resistance causing voltage drop across one or more phases.' },
      { rank: 3, cause: 'DC Bus Capacitor Degradation', prob: '17%', desc: 'Capacitor drying increasing ripple voltage under full motor acceleration.' }
    ],
    supportingConditions: 'Recorded voltage < 360V or > 440V, phase imbalance > 5%.',
    recommendations: [
      'Measure 3-phase line-to-line voltages (L1-L2, L2-L3, L3-L1) at elevator main breaker under load.',
      'Inspect main power contactors for arcing pits, discoloration, and coil hum.',
      'Verify DC bus voltage stability on the VVVF drive display during full car acceleration.'
    ]
  },
  {
    category: 'Communication Failure',
    subsystem: 'Communication System',
    criticality: 'High',
    primaryComponents: ['CAN Bus Transceiver', 'Traveling Cable Shielded Pairs', 'Car Top Controller Node', 'Machine Room Master'],
    symptoms: 'Serial link loss, Car Top Node heartbeat timeout, missed hall call dispatches.',
    causes: [
      { rank: 1, cause: 'Traveling Cable Serial Shield Fatigue', prob: '50%', desc: 'Broken cable shield braid inducing electromagnetic interference onto CAN/RS-485 pair.' },
      { rank: 2, cause: 'Car Top Node Transceiver IC Failure', prob: '32%', desc: 'Thermal degradation or transient ESD damage on differential transceiver chips.' },
      { rank: 3, cause: 'Loose Screw Terminal Connection', prob: '18%', desc: 'Vibration loosening screw terminals at dispatcher termination strip.' }
    ],
    supportingConditions: 'Communication status = 0, high CRC checksum error counts in error log.',
    recommendations: [
      'Verify 120-ohm bus termination resistors at both ends of serial network with power disconnected.',
      'Inspect traveling cable flex loop for localized twisting, pinching, or physical insulation breakdown.',
      'Check 24V DC auxiliary power supply ripple to Car Top Inspection Station.'
    ]
  },
  {
    category: 'Position Sensor Error',
    subsystem: 'Position Detection System',
    criticality: 'High',
    primaryComponents: ['Magnetic Tape Reader Head', 'Floor Leveling Vanes', 'Rotary Encoder Shaft Coupling'],
    symptoms: 'Floor position mismatch, car overshooting or undershooting leveling zone.',
    causes: [
      { rank: 1, cause: 'Magnetic Reader Head Gap Misalignment', prob: '46%', desc: 'Sensor air gap exceeding ±5mm tolerance due to bracket vibration.' },
      { rank: 2, cause: 'Encoder Coupling Looseness / Slip', prob: '34%', desc: 'Flexible shaft coupling slipped, resulting in pulse count mismatch relative to floor vanes.' },
      { rank: 3, cause: 'Distorted Landing Vane Marker', prob: '20%', desc: 'Physical damage or missing leveling magnet on hoistway wall.' }
    ],
    supportingConditions: 'Position sensor status = 0, car stopped outside door zone.',
    recommendations: [
      'Inspect shaft positioning reader head mounting brackets and clean magnetic tape sensor window.',
      'Perform shaft floor learning run (position calibration) via controller service terminal.',
      'Check encoder coupling set screws on motor shaft for tightness.'
    ]
  },
  {
    category: 'Irregular Movement',
    subsystem: 'Motor / Drive System',
    criticality: 'High',
    primaryComponents: ['VVVF Inverter Drive', 'Speed Feedback Encoder', 'Guide Shoes', 'Guide Rails'],
    symptoms: 'Ride vibration jerk > 0.8 m/s³, uneven acceleration profile, car shuddering.',
    causes: [
      { rank: 1, cause: 'Inverter Speed Loop PI Gain Instability', prob: '44%', desc: 'Sub-optimal velocity controller gains causing hunting oscillations under load.' },
      { rank: 2, cause: 'Dry Guide Rail / Roller Guide Bearing Wear', prob: '36%', desc: 'Boundary lubrication failure on guide rails creating stick-slip friction.' },
      { rank: 3, cause: 'Counterweight Overbalance Deviation', prob: '20%', desc: 'Counterweight ratio outside 45-50% contract specification.' }
    ],
    supportingConditions: 'Movement status = 2 (irregular), elevated vibration during steady travel.',
    recommendations: [
      'Check guide rail lubrication system and verify automatic oiler wick status.',
      'Inspect car frame and counterweight roller guide assemblies for flat spots or binding.',
      'Recalibrate drive speed feedback loop and execute empty/full load brake-to-brake ride curve test.'
    ]
  },
  {
    category: 'Brake System Abnormality',
    subsystem: 'Brake System',
    criticality: 'Critical',
    primaryComponents: ['Electromechanical Brake Coils', 'Brake Lining Pads', 'Brake Microswitch Contacts', 'Rectifier Module'],
    symptoms: 'Brake auxiliary switch mismatch, brake shoe drag friction, thermal odor.',
    causes: [
      { rank: 1, cause: 'Brake Plunger Microswitch Air Gap Misalignment', prob: '52%', desc: 'Brake stroke switch failing to confirm complete magnetic shoe lift during run request.' },
      { rank: 2, cause: 'Brake Lining Pad Glaze / Oil Contamination', prob: '30%', desc: 'Residual oil mist or glazed lining diminishing holding torque capacity.' },
      { rank: 3, cause: 'Brake Coil Holding Voltage Drop', prob: '18%', desc: 'Defective rectifier lowering coil holding voltage causing partial mechanical drag.' }
    ],
    supportingConditions: 'Brake status = 0, motor temperature rising rapidly with movement status = 2.',
    recommendations: [
      'Immediately verify brake opening clearance with feeler gauge per manufacturer specifications (e.g. 0.20-0.35mm).',
      'Inspect brake shoe friction pads for glazing, oil ingress, or minimum thickness wear.',
      'Measure brake coil pick-up and hold DC voltages across terminal block.'
    ]
  },
  {
    category: 'Sensor Failure',
    subsystem: 'Sensor System',
    criticality: 'Medium',
    primaryComponents: ['Safety Chain Microswitches', 'Door Interlock Contacts', 'Pit Emergency Switches', 'Buffer Limit Switches'],
    symptoms: 'Safety chain intermittent opening, false tripped status indicators.',
    causes: [
      { rank: 1, cause: 'Safety Circuit Interlock Contact Oxidation', prob: '50%', desc: 'High contact resistance across pit switch, governor contact, or buffer limit switch.' },
      { rank: 2, cause: 'Auxiliary 24V DC Sensor Power Rail Drift', prob: '30%', desc: 'Power supply voltage regulator ripple causing intermittent optical sensor drops.' },
      { rank: 3, cause: 'Hoistway Wiring Harness Flex Fatigue', prob: '20%', desc: 'Fatigue crack on safety circuit branch wire inside hoistway trunking.' }
    ],
    supportingConditions: 'Safety circuit status erratic while all mechanical components physically seated.',
    recommendations: [
      'Measure loop resistance across safety circuit nodes from machine room test terminals.',
      'Check auxiliary 24V DC power supply voltage ripple under full sensor load.',
      'Inspect hoistway limit switches and pit safety switches for physical engagement and water ingress.'
    ]
  }
];

export const RootCauseAnalysis = () => {
  const [selectedCategory, setSelectedCategory] = useState(KNOWLEDGE_BASE[0]);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredBase = KNOWLEDGE_BASE.filter(item => 
    item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.subsystem.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="Root Cause Analysis & Subsystem Knowledge Base" 
        subtitle="Rule-Based Diagnostic Taxonomy, Physical Component Mapping & Inspection Logic"
      />

      <div className="p-6 space-y-6">
        {/* Conceptual Hierarchy Banner */}
        <div className="bg-navy-900 border border-slate-800 rounded-2xl p-5 text-white">
          <div className="flex items-center gap-2 text-cyan-400 font-semibold text-xs uppercase tracking-wider mb-2">
            <BookOpen className="w-4 h-4" />
            <span>Diagnostic Inference Framework & Epistemology</span>
          </div>
          <h2 className="text-lg font-bold tracking-tight">
            How the Hybrid AI Engine Isolates Root Causes
          </h2>
          <p className="text-xs text-slate-300 max-w-3xl mt-1 leading-relaxed">
            The system adheres strictly to a multi-stage diagnostic separation. It never confuses 
            an empirical anomaly with a proven physical root cause.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Stage 1</span>
              <span className="font-bold text-cyan-400 block text-sm">Detected Abnormality</span>
              <p className="text-[11px] text-slate-300 mt-1">Parametric telemetry exceeding calibrated baseline limits.</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Stage 2</span>
              <span className="font-bold text-blue-400 block text-sm">Predicted Category</span>
              <p className="text-[11px] text-slate-300 mt-1">Random Forest classifier maps feature vector to fault class.</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Stage 3</span>
              <span className="font-bold text-amber-400 block text-sm">Suspected Root Cause</span>
              <p className="text-[11px] text-slate-300 mt-1">Expert rules rank physical failure hypotheses with probabilities.</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Stage 4</span>
              <span className="font-bold text-emerald-400 block text-sm">Confirmed Diagnosis</span>
              <p className="text-[11px] text-slate-300 mt-1">Verified exclusively on-site by certified technician inspection.</p>
            </div>
          </div>
        </div>

        {/* Master-Detail Knowledge Base Explorer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Category List (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Filter categories or subsystems..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden divide-y divide-slate-100">
              {filteredBase.map((item) => {
                const isSelected = selectedCategory.category === item.category;
                return (
                  <button
                    key={item.category}
                    onClick={() => setSelectedCategory(item)}
                    className={`w-full p-3.5 text-left transition-colors flex items-center justify-between ${
                      isSelected
                        ? 'bg-cyan-50/70 border-l-4 border-cyan-600 text-slate-900'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs">{item.category}</div>
                      <div className="text-[11px] text-slate-500">{item.subsystem}</div>
                    </div>
                    <StatusBadge status={item.criticality} size="sm" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Details Panel (8 cols) */}
          <div className="lg:col-span-8 space-y-5">
            {selectedCategory && (
              <>
                {/* Overview Card */}
                <Card 
                  title={`Subsystem Isolation: ${selectedCategory.category}`}
                  subtitle={`Mapped to Hardware Subsystem: ${selectedCategory.subsystem}`}
                  icon={Network}
                  action={<StatusBadge status={selectedCategory.criticality} size="md" />}
                >
                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                        Observable Failure Symptoms
                      </span>
                      <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200/80">
                        {selectedCategory.symptoms}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                        Primary Electromechanical Components Involved
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {selectedCategory.primaryComponents.map((comp, idx) => (
                          <span 
                            key={idx}
                            className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium"
                          >
                            {comp}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Ranked Hypotheses */}
                <Card 
                  title="Ranked Physical Failure Hypotheses" 
                  subtitle="Weighted probability distribution derived from failure modes and effects analysis (FMEA)"
                >
                  <div className="space-y-3">
                    {selectedCategory.causes.map((c) => (
                      <div key={c.rank} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-bold text-slate-800">
                            Rank #{c.rank}: {c.cause}
                          </span>
                          <span className="text-xs font-extrabold text-cyan-700 bg-cyan-100/70 px-2.5 py-0.5 rounded-full border border-cyan-200">
                            {c.prob} Confidence
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {c.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Technician Actions & Safety Checklist */}
                <Card 
                  title="Qualified Maintenance Procedures & Safety Protocols" 
                  subtitle="Mandatory step-by-step diagnostic actions adhering to EN 81-20 safety codes"
                  icon={Wrench}
                >
                  <div className="space-y-2.5 text-xs text-slate-700">
                    {selectedCategory.recommendations.map((rec, i) => (
                      <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-cyan-100 text-cyan-800 flex items-center justify-center font-bold text-[11px] shrink-0">
                          {i + 1}
                        </span>
                        <span className="leading-relaxed">{rec}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <b>Safety Notice:</b> Ensure machine main circuit breaker is padlocked under Lockout/Tagout (LOTO) 
                      and car is mechanically blocked before testing electromechanical brake pads or entering hoistway pit.
                    </span>
                  </div>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
