import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  Play, 
  Square, 
  RefreshCw, 
  AlertTriangle, 
  Zap, 
  Layers, 
  Activity, 
  RotateCcw,
  Sliders,
  CheckCircle2,
  Building2
} from 'lucide-react';
import api from '../services/api';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';

export const SimulationCenter = () => {
  const [telemetry, setTelemetry] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [isSimRunning, setIsSimRunning] = useState(false);
  const [activeScenario, setActiveScenario] = useState('Normal operation');
  const [intervalSec, setIntervalSec] = useState(3);
  const [selectedElevator, setSelectedElevator] = useState('');
  const [targetScenario, setTargetScenario] = useState('Motor overheating');

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const fetchStatusAndData = async () => {
    try {
      const [statusRes, elvRes, scenRes] = await Promise.all([
        api.get('/simulation/status'),
        api.get('/simulation/elevators'),
        api.get('/simulation/scenarios')
      ]);
      setIsSimRunning(statusRes.data.is_running);
      setActiveScenario(statusRes.data.active_scenario);
      setIntervalSec(statusRes.data.interval_seconds);
      setTelemetry(elvRes.data || []);
      setScenarios(scenRes.data.scenarios || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStatusAndData();
    const timer = setInterval(fetchStatusAndData, isSimRunning ? 3000 : 8000);
    return () => clearInterval(timer);
  }, [isSimRunning]);

  const handleStartSim = async () => {
    setLoading(true);
    try {
      await api.post(`/simulation/start?scenario=${encodeURIComponent(targetScenario)}&interval=${intervalSec}`);
      setIsSimRunning(true);
      setMsg(`Simulation loop active under '${targetScenario}' scenario.`);
      fetchStatusAndData();
    } catch (e) {
      setMsg('Failed to start simulation.');
    } finally {
      setLoading(false);
    }
  };

  const handleStopSim = async () => {
    setLoading(true);
    try {
      await api.post('/simulation/stop');
      setIsSimRunning(false);
      setMsg('Simulation stopped.');
      fetchStatusAndData();
    } catch (e) {
      setMsg('Failed to stop simulation.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateNormal = async () => {
    setLoading(true);
    try {
      await api.post('/simulation/generate', {
        action: 'generate_normal',
        scenario: 'Normal operation',
        elevator_id: selectedElevator || null
      });
      setMsg('Generated nominal telemetry batch across fleet.');
      fetchStatusAndData();
    } catch (e) {
      setMsg('Failed to generate normal batch.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFault = async () => {
    setLoading(true);
    try {
      await api.post('/simulation/generate', {
        action: 'generate_fault',
        scenario: targetScenario,
        elevator_id: selectedElevator || null
      });
      setMsg(`Injected fault scenario: '${targetScenario}' into ${selectedElevator || 'all elevators'}.`);
      fetchStatusAndData();
    } catch (e) {
      setMsg('Failed to inject scenario.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSim = async () => {
    if (!window.confirm('Reset all simulation telemetry back to initial factory baseline?')) return;
    setLoading(true);
    try {
      await api.post('/simulation/reset');
      setMsg('Simulation reset to factory baseline.');
      fetchStatusAndData();
    } catch (e) {
      setMsg('Failed to reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="Elevator Simulation Control Center" 
        subtitle="Software Physics Simulation Engine, Fault Scenario Injection & Telemetry Streaming"
        onRefresh={fetchStatusAndData}
      />

      <div className="p-6 space-y-6">
        {/* Status Message */}
        {msg && (
          <div className="p-3.5 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-800 text-xs font-semibold flex items-center justify-between">
            <span>{msg}</span>
            <button onClick={() => setMsg('')} className="text-cyan-600 hover:text-cyan-800 text-xs">Dismiss</button>
          </div>
        )}

        {/* Master Control Deck */}
        <div className="bg-navy-900 border border-slate-800 rounded-2xl p-6 text-white shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className={`w-3 h-3 rounded-full ${isSimRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`} />
                <span className="text-xs uppercase font-bold tracking-wider text-cyan-400">
                  {isSimRunning ? 'Simulation Loop Active' : 'Simulation Engine Standby'}
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight">Real-Time Operational Simulator</h2>
              <p className="text-xs text-slate-400 mt-1 max-w-xl">
                Simulates electro-mechanical dynamics across 10 virtual elevators. Injects thermal overload, 
                vibration harmonics, brake drag, and door obstruction signatures for AI diagnostic testing.
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              {isSimRunning ? (
                <button
                  onClick={handleStopSim}
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-950/40 flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop Simulation</span>
                </button>
              ) : (
                <button
                  onClick={handleStartSim}
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-950/40 flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Live Simulation</span>
                </button>
              )}

              <button
                onClick={handleGenerateNormal}
                disabled={loading}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Generate Normal Data</span>
              </button>

              <button
                onClick={handleResetSim}
                disabled={loading}
                className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-rose-950/40 hover:text-rose-300 text-slate-400 font-semibold text-xs border border-slate-700 flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Simulation</span>
              </button>
            </div>
          </div>

          {/* Fault Scenario Injector Row */}
          <div className="pt-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Select Fault Scenario to Inject:</label>
              <select
                value={targetScenario}
                onChange={(e) => setTargetScenario(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-100 font-medium focus:outline-none focus:border-cyan-500"
              >
                {scenarios.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Target Elevator Unit:</label>
              <select
                value={selectedElevator}
                onChange={(e) => setSelectedElevator(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-100 font-medium focus:outline-none focus:border-cyan-500"
              >
                <option value="">All 10 Elevators (Fleet-Wide)</option>
                {telemetry.map(elv => (
                  <option key={elv.elevator_id} value={elv.elevator_id}>
                    {elv.elevator_id} - {elv.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <button
                onClick={handleGenerateFault}
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white font-bold text-xs shadow-md shadow-rose-950/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <Zap className="w-4 h-4" />
                <span>Inject Fault Scenario</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Telemetry Matrix */}
        <Card 
          title="Live Simulated Fleet Telemetry Stream" 
          subtitle="Real-time physical parameters streaming across 10 active simulated elevator shafts"
          icon={Layers}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-3">Elevator</th>
                  <th className="py-3 px-3">Building</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Health Est.</th>
                  <th className="py-3 px-3">Floor</th>
                  <th className="py-3 px-3">Motor Temp</th>
                  <th className="py-3 px-3">Vibration</th>
                  <th className="py-3 px-3">Door Close</th>
                  <th className="py-3 px-3">Line Voltage</th>
                  <th className="py-3 px-3">Safety Chain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {telemetry.map((elv) => {
                  const tempWarning = elv.motor_temp > 75.0;
                  const vibWarning = elv.vibration > 1.2;
                  const voltWarning = elv.voltage < 380.0 || elv.voltage > 420.0;
                  const doorWarning = elv.door_time > 4.5 || elv.door_sensor === 0;

                  return (
                    <tr key={elv.elevator_id} className="hover:bg-slate-50/70 font-mono text-[11px] transition-colors">
                      <td className="py-2.5 px-3 font-bold font-sans text-cyan-800">{elv.elevator_id}</td>
                      <td className="py-2.5 px-3 font-sans text-slate-600 truncate max-w-[120px]">{elv.building}</td>
                      <td className="py-2.5 px-3 font-sans"><StatusBadge status={elv.status} size="sm" /></td>
                      <td className="py-2.5 px-3 font-bold text-slate-800">{Math.round(elv.calculated_health)}%</td>
                      <td className="py-2.5 px-3 font-bold text-blue-700">L-{elv.floor}</td>
                      <td className={`py-2.5 px-3 font-bold ${tempWarning ? 'text-rose-600 bg-rose-50/50' : 'text-slate-800'}`}>
                        {elv.motor_temp.toFixed(1)}°C
                      </td>
                      <td className={`py-2.5 px-3 font-bold ${vibWarning ? 'text-amber-600 bg-amber-50/50' : 'text-slate-800'}`}>
                        {elv.vibration.toFixed(2)} mm/s
                      </td>
                      <td className={`py-2.5 px-3 ${doorWarning ? 'text-rose-600 font-bold' : 'text-slate-700'}`}>
                        {elv.door_time.toFixed(1)}s
                      </td>
                      <td className={`py-2.5 px-3 ${voltWarning ? 'text-rose-600 font-bold' : 'text-slate-700'}`}>
                        {elv.voltage.toFixed(1)}V
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          elv.brake === 1 && elv.comm === 1 && elv.pos_sensor === 1
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 font-bold'
                        }`}>
                          {elv.brake === 1 && elv.comm === 1 && elv.pos_sensor === 1 ? 'Healthy' : 'Fault Trip'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Informational Disclaimer */}
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-500 leading-relaxed">
          <b>Synthetic Simulation Architecture Notice:</b> All values above are generated programmatically via realistic 
          stochastic models simulating physical elevator operation under nominal, degraded, and severe failure conditions. 
          No physical elevator, hardware transducer, or IoT sensor connection is required.
        </div>
      </div>
    </div>
  );
};
