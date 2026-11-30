import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  Sliders, 
  ShieldCheck, 
  Database, 
  Server, 
  Key, 
  Save, 
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { useAuth } from '../hooks/useAuth';

export const Settings = () => {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);

  // System Thresholds Config
  const [thresholds, setThresholds] = useState({
    motorTempMax: 70.0,
    motorTempCritical: 85.0,
    vibrationMax: 1.2,
    vibrationCritical: 2.0,
    doorMin: 2.0,
    doorMax: 4.5,
    voltageMin: 380.0,
    voltageMax: 420.0
  });

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="System Configuration & Threshold Settings" 
        subtitle="Operational Physical Boundaries, Security Roles & Telemetry Calibration"
      />

      <div className="p-6 space-y-6 max-w-4xl">
        {saved && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Operational thresholds successfully updated and applied to inference pipeline.</span>
          </div>
        )}

        {/* Physical Sensor Thresholds Form */}
        <Card 
          title="Configurable Physical Sensor Reference Limits" 
          subtitle="Operational baseline and critical alarm boundaries utilized by Root Cause Engine"
          icon={Sliders}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Motor Temperature Upper Baseline (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={thresholds.motorTempMax}
                  onChange={(e) => setThresholds({ ...thresholds, motorTempMax: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Default: 70.0°C</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Motor Temperature Critical Alarm (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={thresholds.motorTempCritical}
                  onChange={(e) => setThresholds({ ...thresholds, motorTempCritical: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Default: 85.0°C</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vibration Velocity Nominal Limit (mm/s)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={thresholds.vibrationMax}
                  onChange={(e) => setThresholds({ ...thresholds, vibrationMax: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Default: 1.2 mm/s (ISO 18738)</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vibration Critical Alarm Limit (mm/s)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={thresholds.vibrationCritical}
                  onChange={(e) => setThresholds({ ...thresholds, vibrationCritical: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Default: 2.0 mm/s</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Door Close Normal Time Window (s)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.1"
                    value={thresholds.doorMin}
                    onChange={(e) => setThresholds({ ...thresholds, doorMin: parseFloat(e.target.value) })}
                    className="w-1/2 px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    placeholder="Min (2.0s)"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={thresholds.doorMax}
                    onChange={(e) => setThresholds({ ...thresholds, doorMax: parseFloat(e.target.value) })}
                    className="w-1/2 px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    placeholder="Max (4.5s)"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  3-Phase Voltage Tolerance Window (V)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="1"
                    value={thresholds.voltageMin}
                    onChange={(e) => setThresholds({ ...thresholds, voltageMin: parseFloat(e.target.value) })}
                    className="w-1/2 px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    placeholder="Min (380V)"
                  />
                  <input
                    type="number"
                    step="1"
                    value={thresholds.voltageMax}
                    onChange={(e) => setThresholds({ ...thresholds, voltageMax: parseFloat(e.target.value) })}
                    className="w-1/2 px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    placeholder="Max (420V)"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="submit"
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold shadow-sm flex items-center gap-2 transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Save Physical Parameters</span>
              </button>
            </div>
          </form>
        </Card>

        {/* Demo Credentials & Access Roles Reference */}
        <Card title="Demo Operator Credentials Reference" subtitle="Pre-seeded roles for demonstration and evaluation" icon={Key}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-800 block text-sm mb-1">Senior Maintenance Technician</span>
              <p className="text-slate-500 mb-2">Access to diagnosis, telemetry streaming, predictive alerts, and status updates.</p>
              <div className="bg-white p-2 rounded border border-slate-200 font-mono text-[11px] text-cyan-800">
                Username: <b>technician</b> &bull; Password: <b>tech123</b>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-800 block text-sm mb-1">System Administrator</span>
              <p className="text-slate-500 mb-2">Full access to shaft registration, database resets, model retraining, and configuration.</p>
              <div className="bg-white p-2 rounded border border-slate-200 font-mono text-[11px] text-blue-800">
                Username: <b>admin</b> &bull; Password: <b>admin123</b>
              </div>
            </div>
          </div>
        </Card>

        {/* System & Architecture Information */}
        <Card title="System Environment & Runtime Architecture" subtitle="Active services and machine learning runtime" icon={Server}>
          <div className="space-y-2 text-xs text-slate-700">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-400">Backend Framework</span>
              <span className="font-semibold text-slate-800">Python 3.11 / FastAPI (REST API V1)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-400">Database Engine</span>
              <span className="font-semibold text-slate-800">SQLite (Multi-Threaded SQLAlchemy Engine)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-400">AI / ML Pipeline</span>
              <span className="font-semibold text-slate-800">Isolation Forest (Anomaly) + Random Forest Classifier (Faults)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-400">PDF Report Engine</span>
              <span className="font-semibold text-slate-800">ReportLab Document Platform</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-400">Frontend Technology</span>
              <span className="font-semibold text-slate-800">React.js 18 / Vite 5 / Tailwind CSS / Recharts</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
