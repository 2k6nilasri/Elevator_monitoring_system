import React, { useState, useEffect } from 'react';
import { 
  LineChart as LineChartIcon, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  Calendar, 
  Activity, 
  Thermometer, 
  Sliders,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';

import api from '../services/api';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';

export const PredictiveMaintenance = () => {
  const [elevators, setElevators] = useState([]);
  const [selectedElevator, setSelectedElevator] = useState('ELV-101');
  const [trendData, setTrendData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchElevatorsAndAlerts = async () => {
    try {
      const [elvRes, alertRes] = await Promise.all([
        api.get('/elevators'),
        api.get('/predictive/alerts')
      ]);
      setElevators(elvRes.data);
      setAlerts(alertRes.data);
      if (elvRes.data.length > 0 && !selectedElevator) {
        setSelectedElevator(elvRes.data[0].elevator_id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTrends = async (elvId) => {
    setLoading(true);
    try {
      const res = await api.get(`/predictive/trends?elevator_id=${elvId}&limit=30`);
      setTrendData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchElevatorsAndAlerts();
  }, []);

  useEffect(() => {
    if (selectedElevator) {
      fetchTrends(selectedElevator);
    }
  }, [selectedElevator]);

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="Predictive Maintenance & Degradation Analytics" 
        subtitle="Rolling Moving Average Analysis, Parametric Drift Detection & Proactive Work Orders"
        onRefresh={() => fetchTrends(selectedElevator)}
      />

      <div className="p-6 space-y-6">
        {/* Selector & Overview Row */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <label className="text-xs font-bold text-slate-700 whitespace-nowrap">Monitor Elevator Shaft:</label>
            <select
              value={selectedElevator}
              onChange={(e) => setSelectedElevator(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white font-semibold text-cyan-800 focus:outline-none focus:border-cyan-500 min-w-[220px]"
            >
              {elevators.map(elv => (
                <option key={elv.elevator_id} value={elv.elevator_id}>
                  {elv.elevator_id} - {elv.name} ({elv.building})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Thermal Trend:</span>
              <span className={`font-bold ${trendData?.temperature_trend === 'Increasing' ? 'text-rose-600' : 'text-emerald-600'}`}>
                {trendData?.temperature_trend || 'Stable'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Vibration Trend:</span>
              <span className={`font-bold ${trendData?.vibration_trend === 'Increasing' ? 'text-amber-600' : 'text-emerald-600'}`}>
                {trendData?.vibration_trend || 'Stable'}
              </span>
            </div>
          </div>
        </div>

        {/* Trend Graphs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Motor Temperature Trend Chart */}
          <Card 
            title={`Motor Stator Temperature Trend (${selectedElevator})`} 
            subtitle="Raw reading vs 5-point rolling moving average against upper threshold"
            icon={Thermometer}
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData?.datapoints || []} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="timestamp" stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <YAxis domain={['auto', 'auto']} stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Line 
                    type="monotone" 
                    dataKey="motor_temperature" 
                    name="Raw Temp (°C)" 
                    stroke="#f43f5e" 
                    strokeWidth={1.5} 
                    dot={false} 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="motor_temp_ma" 
                    name="5-Pt Moving Avg (°C)" 
                    stroke="#be123c" 
                    strokeWidth={2.5} 
                    dot={false} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 text-right text-[11px] text-slate-500 font-mono">
              Calibrated Nominal Limit: 70.0°C | Critical Ceiling: 85.0°C
            </div>
          </Card>

          {/* Vibration Trend Chart */}
          <Card 
            title={`Machine Bed Vibration Velocity Trend (${selectedElevator})`} 
            subtitle="Raw ISO 18738 RMS vibration velocity vs rolling moving average"
            icon={Activity}
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData?.datapoints || []} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="timestamp" stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <YAxis domain={['auto', 'auto']} stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Line 
                    type="monotone" 
                    dataKey="vibration_level" 
                    name="Raw Vibration (mm/s)" 
                    stroke="#f59e0b" 
                    strokeWidth={1.5} 
                    dot={false} 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="vibration_ma" 
                    name="5-Pt Moving Avg (mm/s)" 
                    stroke="#d97706" 
                    strokeWidth={2.5} 
                    dot={false} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 text-right text-[11px] text-slate-500 font-mono">
              Calibrated Nominal Limit: 1.2 mm/s | Critical Ceiling: 2.0 mm/s
            </div>
          </Card>
        </div>

        {/* Active Predictive Work Orders & Early Warnings */}
        <Card 
          title="Fleet-Wide Active Degradation Alerts" 
          subtitle="Proactive technical warnings automatically computed from slope deviations and anomaly clustering"
          icon={TrendingUp}
        >
          <div className="space-y-4">
            {alerts.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                All connected elevator telemetry slopes are nominal. No active degradation alerts.
              </div>
            ) : (
              alerts.map((alert) => (
                <div 
                  key={alert.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white transition-all shadow-xs"
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-extrabold text-sm text-cyan-800">{alert.elevator_id}</span>
                      <span className="text-xs text-slate-400">&bull;</span>
                      <span className="text-xs font-semibold text-slate-700">{alert.parameter}</span>
                      <span className="text-xs text-slate-400">&bull;</span>
                      <span className="text-xs font-mono text-slate-500">Pattern: {alert.trend}</span>
                    </div>
                    <StatusBadge status={alert.maintenance_priority} size="sm" />
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed font-medium">
                    {alert.message}
                  </p>

                  <div className="mt-3 pt-3 border-t border-slate-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-cyan-800 font-semibold">
                      <span className="text-slate-400 font-normal">Recommended Intervention:</span>
                      <span>{alert.recommended_action}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Exceedance count: {alert.repeated_count} readings
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Engineering Reliability Statement */}
        <div className="p-4 rounded-xl bg-slate-100/90 border border-slate-200 text-xs text-slate-500 leading-relaxed">
          <b>Predictive Maintenance Limitation Notice:</b> Moving average models and parametric slope estimators 
          quantify degradation trajectories based on synthetic operational telemetry. The system does NOT assert or guarantee 
          an exact calendar timestamp for component failure, as unforeseen environmental, dynamic, or human factors cannot 
          be purely modeled in advance. Physical inspection remains mandatory.
        </div>
      </div>
    </div>
  );
};
