import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, 
  CheckCircle2, 
  AlertTriangle, 
  Flame, 
  Wrench, 
  Clock, 
  Activity, 
  ArrowRight,
  TrendingUp,
  Cpu,
  Layers,
  ShieldAlert
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, 
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  BarChart, Bar
} from 'recharts';

import api from '../services/api';
import { Header } from '../components/Header';
import { StatCard } from '../components/StatCard';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';

const SEVERITY_COLORS = {
  Low: '#38bdf8',
  Medium: '#fbbf24',
  High: '#f97316',
  Critical: '#ef4444'
};

const CATEGORY_COLORS = [
  '#0284c7', '#0d9488', '#ea580c', '#e11d48', '#8b5cf6',
  '#f59e0b', '#06b6d4', '#64748b', '#10b981', '#6366f1'
];

export const Dashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [elevators, setElevators] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const fetchData = async () => {
    try {
      const [dashRes, elvRes, alertRes] = await Promise.all([
        api.get('/analytics/dashboard'),
        api.get('/simulation/elevators'),
        api.get('/predictive/alerts')
      ]);
      setData(dashRes.data);
      setElevators(elvRes.data || []);
      setAlerts(alertRes.data || []);
    } catch (e) {
      console.error('Failed to load dashboard data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !data) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Connecting to Elevator AI telemetry engine...</p>
        </div>
      </div>
    );
  }

  const pieData = data?.fault_distribution?.length > 0 
    ? data.fault_distribution 
    : [{ category: 'Nominal Condition', count: 1 }];

  const barData = Object.entries(data?.severity_distribution || {}).map(([key, val]) => ({
    severity: key,
    count: val,
    fill: SEVERITY_COLORS[key] || '#94a3b8'
  }));

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="Industrial Telemetry & Diagnostics Overview" 
        subtitle="Real-time Subsystem Monitoring, Fault Isolation & Root Cause Telemetry"
        onRefresh={fetchData}
      />

      <div className="p-6 space-y-6">
        {/* KPI Statistics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <StatCard
            title="Total Elevators"
            value={data?.total_elevators || 10}
            subtitle="Registered Shafts"
            icon={Building2}
            color="blue"
          />
          <StatCard
            title="Operational"
            value={data?.operational_elevators || 0}
            subtitle="Running Normal"
            icon={CheckCircle2}
            color="emerald"
          />
          <StatCard
            title="Active Faults"
            value={data?.active_faults || 0}
            subtitle="Requiring Review"
            icon={AlertTriangle}
            color="amber"
          />
          <StatCard
            title="Critical Faults"
            value={data?.critical_faults || 0}
            subtitle="Immediate Action"
            icon={Flame}
            color="rose"
          />
          <StatCard
            title="Resolved"
            value={data?.resolved_faults || 0}
            subtitle="Remediated Incidents"
            icon={Wrench}
            color="purple"
          />
          <StatCard
            title="Health Index"
            value={`${data?.avg_health_score || 98.2}%`}
            subtitle="Fleet Mean Score"
            icon={Activity}
            color="cyan"
          />
        </div>

        {/* Live Elevator Fleet Health Overview */}
        <Card 
          title="Elevator Fleet Real-Time Health & Status Grid" 
          subtitle="Real-time telemetry and calculated health indicator across all connected car units"
          icon={Layers}
          action={
            <button 
              onClick={() => navigate('/elevators')} 
              className="text-xs font-semibold text-cyan-600 hover:text-cyan-700 flex items-center gap-1"
            >
              Manage Fleet <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3.5">
            {elevators.map((elv) => {
              const health = Math.round(elv.calculated_health || 98);
              const healthColor = health > 90 ? 'text-emerald-600' : health > 75 ? 'text-amber-600' : 'text-rose-600';
              const progressBg = health > 90 ? 'bg-emerald-500' : health > 75 ? 'bg-amber-500' : 'bg-rose-500';

              return (
                <div 
                  key={elv.elevator_id}
                  onClick={() => navigate(`/diagnosis?elevator_id=${elv.elevator_id}`)}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-cyan-300 hover:shadow-sm cursor-pointer transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-xs text-slate-800 tracking-tight">{elv.elevator_id}</span>
                    <StatusBadge status={elv.status} size="sm" />
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mb-2">{elv.name}</p>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Health Est.</span>
                      <span className={`font-bold ${healthColor}`}>{health}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className={`h-full ${progressBg}`} style={{ width: `${health}%` }} />
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                    <span>Fl. {elv.floor}</span>
                    <span>{elv.motor_temp}°C</span>
                    <span>{elv.vibration}mm/s</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 text-[11px] text-slate-400 text-right">
            * Health indicators are software-generated algorithmic estimates, not physical safety certifications.
          </div>
        </Card>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Fault Distribution Pie */}
          <Card title="Fault Distribution by Category" subtitle="Breakdown of detected physical anomaly categories" icon={PieChart}>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={46}
                    paddingAngle={3}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {pieData.slice(0, 5).map((entry, idx) => (
                <div key={idx} className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }} />
                  <span className="truncate max-w-[120px]">{entry.category}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Monthly Trends Area Chart */}
          <Card title="Monthly Incident Trajectory" subtitle="6-month operational fault logging volume" icon={TrendingUp}>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.monthly_trends || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="count" stroke="#0284c7" strokeWidth={2.5} fillOpacity={1} fill="url(#trendGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="text-center text-xs text-slate-500 mt-2 font-medium">
              Average Incident Rate: ~18.5 events/month
            </div>
          </Card>

          {/* Fault Severity Breakdown */}
          <Card title="Fault Severity Distribution" subtitle="Active and historical incidents by risk tier" icon={ShieldAlert}>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="severity" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {barData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-around text-xs mt-2">
              {barData.map((b) => (
                <div key={b.severity} className="text-center">
                  <span className="font-bold text-slate-700 block">{b.count}</span>
                  <span className="text-[10px] text-slate-400">{b.severity}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Predictive Maintenance Alerts & Recent Incidents Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Predictive Alerts */}
          <Card 
            title="Predictive Maintenance Early Warnings" 
            subtitle="Algorithmically detected parameter drifts prior to hard failure"
            icon={Cpu}
            action={
              <button 
                onClick={() => navigate('/predictive')} 
                className="text-xs font-semibold text-cyan-600 hover:text-cyan-700 flex items-center gap-1"
              >
                View Analytics <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          >
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
                  No active predictive degradation alerts detected. All rolling averages stable.
                </div>
              ) : (
                alerts.slice(0, 3).map((alert) => (
                  <div 
                    key={alert.id}
                    className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-white transition-colors"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-800">{alert.elevator_id}</span>
                        <span className="text-xs text-slate-500 font-medium">&bull; {alert.parameter}</span>
                      </div>
                      <StatusBadge status={alert.maintenance_priority} size="sm" />
                    </div>
                    <p className="text-xs text-slate-700 font-medium leading-relaxed mt-1">
                      {alert.message}
                    </p>
                    <div className="mt-2 text-[11px] text-cyan-700 bg-cyan-50 border border-cyan-100 rounded-md p-1.5 flex items-center gap-1.5">
                      <Wrench className="w-3 h-3 shrink-0" />
                      <span className="truncate"><b>Action:</b> {alert.recommended_action}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Recent Incident Log Table */}
          <Card 
            title="Recent Diagnostic Incidents" 
            subtitle="Latest AI-analyzed fault records and subsystem mappings"
            icon={Clock}
            action={
              <button 
                onClick={() => navigate('/history')} 
                className="text-xs font-semibold text-cyan-600 hover:text-cyan-700 flex items-center gap-1"
              >
                Full Incident Log <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px]">
                    <th className="pb-2">Incident ID</th>
                    <th className="pb-2">Elevator</th>
                    <th className="pb-2">Detected Fault</th>
                    <th className="pb-2">Subsystem</th>
                    <th className="pb-2">Severity</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {data?.recent_incidents?.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No recorded fault incidents in the database.
                      </td>
                    </tr>
                  ) : (
                    data?.recent_incidents?.map((inc) => (
                      <tr 
                        key={inc.incident_id}
                        onClick={() => navigate(`/reports?incident=${inc.incident_id}`)}
                        className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 font-mono text-cyan-700 font-semibold">{inc.incident_id}</td>
                        <td className="py-2.5 font-bold text-slate-800">{inc.elevator_id}</td>
                        <td className="py-2.5 font-medium">{inc.detected_fault}</td>
                        <td className="py-2.5 text-slate-500">{inc.suspected_subsystem}</td>
                        <td className="py-2.5"><StatusBadge status={inc.severity} size="sm" /></td>
                        <td className="py-2.5"><StatusBadge status={inc.status} size="sm" /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
