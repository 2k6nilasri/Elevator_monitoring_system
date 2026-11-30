import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Stethoscope, 
  UploadCloud, 
  FileSpreadsheet, 
  Cpu, 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  Download, 
  Zap, 
  ShieldAlert,
  ArrowRight,
  Info,
  Layers,
  Thermometer,
  Activity,
  Sliders
} from 'lucide-react';
import api from '../services/api';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';

const PRESETS = [
  {
    name: 'Nominal Baseline',
    color: 'emerald',
    values: {
      motor_temperature: 52.4,
      vibration_level: 0.55,
      door_closing_time: 3.10,
      door_sensor_status: 1,
      power_supply_voltage: 400.5,
      floor_position: 6,
      movement_status: 1,
      brake_status: 1,
      communication_status: 1,
      position_sensor_status: 1
    }
  },
  {
    name: 'Motor Overheating',
    color: 'rose',
    values: {
      motor_temperature: 96.5,
      vibration_level: 1.15,
      door_closing_time: 3.20,
      door_sensor_status: 1,
      power_supply_voltage: 396.0,
      floor_position: 14,
      movement_status: 1,
      brake_status: 1,
      communication_status: 1,
      position_sensor_status: 1
    }
  },
  {
    name: 'Excessive Vibration',
    color: 'amber',
    values: {
      motor_temperature: 63.0,
      vibration_level: 2.85,
      door_closing_time: 3.15,
      door_sensor_status: 1,
      power_supply_voltage: 400.0,
      floor_position: 9,
      movement_status: 2,
      brake_status: 1,
      communication_status: 1,
      position_sensor_status: 1
    }
  },
  {
    name: 'Door Mechanism Fault',
    color: 'blue',
    values: {
      motor_temperature: 50.0,
      vibration_level: 0.45,
      door_closing_time: 8.80,
      door_sensor_status: 0,
      power_supply_voltage: 401.0,
      floor_position: 1,
      movement_status: 0,
      brake_status: 1,
      communication_status: 1,
      position_sensor_status: 1
    }
  },
  {
    name: 'Power Fluctuation',
    color: 'purple',
    values: {
      motor_temperature: 58.0,
      vibration_level: 0.90,
      door_closing_time: 4.20,
      door_sensor_status: 1,
      power_supply_voltage: 335.0,
      floor_position: 18,
      movement_status: 2,
      brake_status: 0,
      communication_status: 1,
      position_sensor_status: 1
    }
  }
];

export const Diagnosis = () => {
  const [searchParams] = useSearchParams();
  const preselectedElevator = searchParams.get('elevator_id') || 'ELV-101';

  const [activeTab, setActiveTab] = useState('manual'); // 'manual' | 'csv'
  const [elevators, setElevators] = useState([]);
  const [selectedElevator, setSelectedElevator] = useState(preselectedElevator);

  // Manual Form State
  const [formData, setFormData] = useState({
    elevator_id: preselectedElevator,
    motor_temperature: 52.4,
    vibration_level: 0.55,
    door_closing_time: 3.10,
    door_sensor_status: 1,
    power_supply_voltage: 400.5,
    floor_position: 5,
    movement_status: 1,
    brake_status: 1,
    communication_status: 1,
    position_sensor_status: 1
  });

  // CSV Upload State
  const [csvFile, setCsvFile] = useState(null);
  const [csvValidationResult, setCsvValidationResult] = useState(null);
  const [csvError, setCsvError] = useState('');

  // Diagnostic Execution & Result
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosticResult, setDiagnosticResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const fetchElevators = async () => {
      try {
        const res = await api.get('/elevators');
        setElevators(res.data);
      } catch (e) {
        console.error(e);
      }
    };
    fetchElevators();
  }, []);

  const handleApplyPreset = (preset) => {
    setFormData(prev => ({
      ...prev,
      ...preset.values,
      elevator_id: selectedElevator
    }));
  };

  const handleManualAnalyze = async (e) => {
    e.preventDefault();
    setAnalyzing(true);
    setErrorMsg('');
    setDiagnosticResult(null);

    try {
      const payload = {
        ...formData,
        elevator_id: selectedElevator,
        motor_temperature: parseFloat(formData.motor_temperature),
        vibration_level: parseFloat(formData.vibration_level),
        door_closing_time: parseFloat(formData.door_closing_time),
        power_supply_voltage: parseFloat(formData.power_supply_voltage),
        floor_position: parseInt(formData.floor_position),
        door_sensor_status: parseInt(formData.door_sensor_status),
        movement_status: parseInt(formData.movement_status),
        brake_status: parseInt(formData.brake_status),
        communication_status: parseInt(formData.communication_status),
        position_sensor_status: parseInt(formData.position_sensor_status)
      };

      const res = await api.post('/diagnosis/analyze', payload);
      setDiagnosticResult(res.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Inference engine failed to analyze telemetry.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCsvUpload = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      setCsvError('Please select a valid CSV telemetry file.');
      return;
    }

    setAnalyzing(true);
    setCsvError('');
    setCsvValidationResult(null);

    const data = new FormData();
    data.append('file', csvFile);

    try {
      const res = await api.post('/diagnosis/upload-csv', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setCsvValidationResult(res.data);
    } catch (err) {
      setCsvError(err.response?.data?.detail || 'Failed to process CSV file.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownloadPdf = (incidentId) => {
    window.open(`/api/reports/diagnosis/${incidentId}/pdf`, '_blank');
  };

  const handleDownloadSampleCsv = () => {
    window.location.href = '/api/diagnosis/sample-csv';
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="Fault Diagnosis & Subsystem Isolation" 
        subtitle="AI Telemetry Evaluation, Anomaly Detection & Explainable Root Cause Engine"
      />

      <div className="p-6 space-y-6">
        {/* Input Method Switcher */}
        <div className="flex bg-slate-200/80 p-1 rounded-xl max-w-md border border-slate-300/60">
          <button
            onClick={() => { setActiveTab('manual'); setErrorMsg(''); }}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'manual'
                ? 'bg-white text-slate-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <Sliders className="w-4 h-4 text-cyan-600" />
            <span>Manual Telemetry Entry</span>
          </button>

          <button
            onClick={() => { setActiveTab('csv'); setErrorMsg(''); }}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'csv'
                ? 'bg-white text-slate-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <UploadCloud className="w-4 h-4 text-blue-600" />
            <span>Bulk CSV File Upload</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* TAB 1: MANUAL TELEMETRY INPUT */}
        {activeTab === 'manual' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Input Form & Presets (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <Card 
                title="Operational Telemetry Input Parameters" 
                subtitle="Configure live electro-mechanical measurements to evaluate through the AI model"
                icon={Stethoscope}
              >
                {/* Presets Bar */}
                <div className="mb-5 pb-4 border-b border-slate-100">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>Quick Diagnostic Simulation Presets:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => handleApplyPreset(p)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors"
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleManualAnalyze} className="space-y-4">
                  {/* Elevator Select */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Target Elevator Shaft</label>
                    <select
                      value={selectedElevator}
                      onChange={(e) => {
                        setSelectedElevator(e.target.value);
                        setFormData({ ...formData, elevator_id: e.target.value });
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white font-medium text-slate-800 focus:outline-none focus:border-cyan-500"
                    >
                      {elevators.map(elv => (
                        <option key={elv.elevator_id} value={elv.elevator_id}>
                          {elv.elevator_id} - {elv.name} ({elv.building})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quantitative Sensor Sliders / Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Motor Temp */}
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                      <div className="flex justify-between items-center mb-1 text-xs">
                        <span className="font-semibold text-slate-700 flex items-center gap-1">
                          <Thermometer className="w-3.5 h-3.5 text-rose-500" /> Motor Temp (°C)
                        </span>
                        <span className="font-mono font-bold text-slate-900">{formData.motor_temperature}°C</span>
                      </div>
                      <input
                        type="range"
                        min="25"
                        max="130"
                        step="0.5"
                        value={formData.motor_temperature}
                        onChange={(e) => setFormData({ ...formData, motor_temperature: e.target.value })}
                        className="w-full accent-rose-500 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>Min: 25°C</span>
                        <span className="text-emerald-600 font-semibold">Nominal: 35-70°C</span>
                        <span>Max: 130°C</span>
                      </div>
                    </div>

                    {/* Vibration */}
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                      <div className="flex justify-between items-center mb-1 text-xs">
                        <span className="font-semibold text-slate-700 flex items-center gap-1">
                          <Activity className="w-3.5 h-3.5 text-amber-500" /> Vibration Level (mm/s)
                        </span>
                        <span className="font-mono font-bold text-slate-900">{formData.vibration_level} mm/s</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="6.0"
                        step="0.05"
                        value={formData.vibration_level}
                        onChange={(e) => setFormData({ ...formData, vibration_level: e.target.value })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>0.1 mm/s</span>
                        <span className="text-emerald-600 font-semibold">Nominal: 0.2-1.2</span>
                        <span>6.0 mm/s</span>
                      </div>
                    </div>

                    {/* Door Time */}
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                      <div className="flex justify-between items-center mb-1 text-xs">
                        <span className="font-semibold text-slate-700">Door Closing Time (s)</span>
                        <span className="font-mono font-bold text-slate-900">{formData.door_closing_time}s</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="14.0"
                        step="0.1"
                        value={formData.door_closing_time}
                        onChange={(e) => setFormData({ ...formData, door_closing_time: e.target.value })}
                        className="w-full accent-blue-500 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>0.5s</span>
                        <span className="text-emerald-600 font-semibold">Nominal: 2.0-4.5s</span>
                        <span>14.0s</span>
                      </div>
                    </div>

                    {/* Voltage */}
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                      <div className="flex justify-between items-center mb-1 text-xs">
                        <span className="font-semibold text-slate-700">3-Phase Line Voltage (V)</span>
                        <span className="font-mono font-bold text-slate-900">{formData.power_supply_voltage}V</span>
                      </div>
                      <input
                        type="range"
                        min="300"
                        max="480"
                        step="1"
                        value={formData.power_supply_voltage}
                        onChange={(e) => setFormData({ ...formData, power_supply_voltage: e.target.value })}
                        className="w-full accent-purple-500 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>300V</span>
                        <span className="text-emerald-600 font-semibold">Nominal: 380-420V</span>
                        <span>480V</span>
                      </div>
                    </div>
                  </div>

                  {/* Discrete State Toggles */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Door Safety Sensor</label>
                      <select
                        value={formData.door_sensor_status}
                        onChange={(e) => setFormData({ ...formData, door_sensor_status: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="1">1: Normal / Clear</option>
                        <option value="0">0: Obstructed / Fault</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Movement Profile</label>
                      <select
                        value={formData.movement_status}
                        onChange={(e) => setFormData({ ...formData, movement_status: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="0">0: Stationary / At Rest</option>
                        <option value="1">1: Smooth Travel</option>
                        <option value="2">2: Irregular / Jerking</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Electromechanical Brake</label>
                      <select
                        value={formData.brake_status}
                        onChange={(e) => setFormData({ ...formData, brake_status: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="1">1: Engaged / Normal</option>
                        <option value="0">0: Abnormal / Slip Trip</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Serial Bus Communication</label>
                      <select
                        value={formData.communication_status}
                        onChange={(e) => setFormData({ ...formData, communication_status: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="1">1: Active / Heartbeat OK</option>
                        <option value="0">0: Timeout / Bus Error</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Shaft Position Sensor</label>
                      <select
                        value={formData.position_sensor_status}
                        onChange={(e) => setFormData({ ...formData, position_sensor_status: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="1">1: Vane Aligned</option>
                        <option value="0">0: Drift / Mismatch</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Car Floor Level</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={formData.floor_position}
                        onChange={(e) => setFormData({ ...formData, floor_position: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={analyzing}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm shadow-md shadow-cyan-900/20 flex items-center justify-center gap-2 transition-all mt-4 disabled:opacity-50"
                  >
                    {analyzing ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Running Isolation & Random Forest Inference...
                      </span>
                    ) : (
                      <>
                        <Cpu className="w-4 h-4" />
                        <span>Execute AI Fault Isolation & Root Cause Analysis</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </Card>
            </div>

            {/* Right: Diagnostic Results Display (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              {!diagnosticResult ? (
                <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center flex flex-col items-center justify-center min-h-[420px]">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                    <Stethoscope className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-700">Awaiting Telemetry Submission</h4>
                  <p className="text-xs text-slate-400 max-w-xs mt-1 leading-relaxed">
                    Select a preset or adjust the telemetry parameters on the left, then click 
                    "Execute AI Fault Isolation" to generate ranked root causes and PDF reports.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Top Fault Diagnostic Banner */}
                  <div className={`p-5 rounded-xl border shadow-sm ${
                    diagnosticResult.detected_fault === 'Normal'
                      ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                      : diagnosticResult.fault_severity === 'Critical'
                      ? 'bg-rose-50/80 border-rose-200 text-rose-950'
                      : 'bg-amber-50/80 border-amber-200 text-amber-950'
                  }`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                          AI Fault Classification
                        </span>
                        <h3 className="text-xl font-extrabold tracking-tight mt-0.5">
                          {diagnosticResult.detected_fault}
                        </h3>
                        <p className="text-xs font-semibold text-slate-600 mt-1">
                          Suspected Subsystem: <span className="text-slate-900">{diagnosticResult.suspected_subsystem}</span>
                        </p>
                      </div>
                      <StatusBadge status={diagnosticResult.fault_severity} size="md" />
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/60 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500 block text-[10px]">MODEL CONFIDENCE</span>
                        <span className="font-bold text-slate-800">
                          {(diagnosticResult.confidence_score * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">ISOLATION FOREST</span>
                        <span className="font-bold text-slate-800">
                          {diagnosticResult.anomaly_status} ({diagnosticResult.anomaly_score.toFixed(3)})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Ranked Root Cause Hypotheses */}
                  <Card title="Ranked Possible Root Causes" subtitle="Formulated from neural inference & parametric rules">
                    <div className="space-y-3">
                      {diagnosticResult.possible_root_causes.map((c) => (
                        <div 
                          key={c.rank}
                          className="p-3 rounded-lg border border-slate-200 bg-slate-50/60"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-bold text-slate-800">
                              #{c.rank}. {c.cause}
                            </span>
                            <span className="text-xs font-extrabold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-200">
                              {c.probability_pct.toFixed(1)}% Prob
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            {c.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </Card>

                  {/* Supporting Evidence */}
                  <Card title="Supporting Physical Evidence" subtitle="Telemetry conditions supporting this hypothesis">
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {diagnosticResult.supporting_evidence.map((ev, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
                          <span>{ev}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>

                  {/* Recommended Qualified Actions */}
                  <Card title="Recommended Actions for Qualified Technicians" subtitle="Inspection procedures adhering to EN 81-20 safety protocols">
                    <div className="space-y-2 text-xs">
                      {diagnosticResult.recommended_actions.map((act, i) => (
                        <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 flex items-start gap-2">
                          <span className="font-bold text-cyan-700 shrink-0">{i + 1}.</span>
                          <span>{act}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => handleDownloadPdf(diagnosticResult.incident_id)}
                      className="w-full mt-4 py-2.5 px-4 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-2 transition-colors"
                    >
                      <Download className="w-4 h-4 text-cyan-400" />
                      <span>Download Certified PDF Diagnostic Report</span>
                    </button>
                  </Card>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: BULK CSV UPLOAD */}
        {activeTab === 'csv' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <Card 
              title="Batch Telemetry CSV Processing" 
              subtitle="Upload large operational elevator logs to batch diagnose faults across multiple shafts"
              icon={FileSpreadsheet}
            >
              {csvError && (
                <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{csvError}</span>
                </div>
              )}

              <form onSubmit={handleCsvUpload} className="space-y-5">
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  <UploadCloud className="w-10 h-10 text-cyan-600 mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-700">Drag and drop elevator telemetry CSV</p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Accepts comma-delimited .csv files containing motor temperature, vibration, door closing time, and voltage.
                  </p>

                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setCsvFile(e.target.files[0])}
                    className="block w-full max-w-xs mx-auto text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100 cursor-pointer"
                  />
                  {csvFile && (
                    <p className="mt-3 text-xs font-semibold text-emerald-600">
                      Selected file: {csvFile.name} ({(csvFile.size / 1024).toFixed(1)} KB)
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleDownloadSampleCsv}
                    className="text-xs font-semibold text-cyan-600 hover:text-cyan-700 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Standard CSV Template</span>
                  </button>

                  <button
                    type="submit"
                    disabled={analyzing || !csvFile}
                    className="px-6 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-sm flex items-center gap-2 disabled:opacity-50 transition-all"
                  >
                    {analyzing ? (
                      <span>Validating & Analyzing...</span>
                    ) : (
                      <>
                        <Cpu className="w-4 h-4" />
                        <span>Run Batch Diagnostics</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Batch Processing Summary */}
              {csvValidationResult && (
                <div className="mt-6 p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>{csvValidationResult.message}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="bg-white p-3 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">TOTAL RECORDS</span>
                      <span className="text-lg font-bold text-slate-800">
                        {csvValidationResult.total_records_processed}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">ANOMALIES DETECTED</span>
                      <span className="text-lg font-bold text-rose-600">
                        {csvValidationResult.anomalies_detected}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">UNIQUE INCIDENTS</span>
                      <span className="text-lg font-bold text-cyan-700">
                        {csvValidationResult.incident_ids?.length || 0}
                      </span>
                    </div>
                  </div>

                  {/* Fault Category Summary */}
                  <div>
                    <h5 className="text-xs font-bold text-slate-700 mb-2">Fault Category Breakdown</h5>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {Object.entries(csvValidationResult.fault_summary || {}).map(([cat, count]) => (
                        <div key={cat} className="flex justify-between p-2 rounded bg-white border border-slate-200">
                          <span className="font-medium text-slate-700">{cat}</span>
                          <span className="font-bold text-slate-900">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};
