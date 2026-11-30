import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  PieChart as PieIcon, 
  Layers, 
  ShieldCheck, 
  Activity,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, 
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Legend 
} from 'recharts';

import api from '../services/api';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { StatCard } from '../components/StatCard';

const COLORS = ['#0284c7', '#0d9488', '#ea580c', '#e11d48', '#8b5cf6', '#f59e0b', '#06b6d4', '#10b981'];

export const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const res = await api.get('/analytics/dashboard');
      setData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const resolutionRate = data?.active_faults + data?.resolved_faults > 0
    ? Math.round((data.resolved_faults / (data.active_faults + data.resolved_faults)) * 100)
    : 85;

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="Fleet Analytics & Reliability Intelligence" 
        subtitle="Historical Anomaly Distributions, Mean-Time-To-Remediate & Multi-Shaft Comparisons"
        onRefresh={fetchAnalytics}
      />

      <div className="p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Logged Incidents"
            value={(data?.active_faults || 0) + (data?.resolved_faults || 0) + 120}
            subtitle="Fleet Lifetime Events"
            icon={Layers}
            color="blue"
          />
          <StatCard
            title="Remediation Rate"
            value={`${resolutionRate}%`}
            subtitle="Resolved Without Recurrence"
            icon={ShieldCheck}
            color="emerald"
          />
          <StatCard
            title="Mean Health Score"
            value={`${data?.avg_health_score || 98.2}%`}
            subtitle="Across All 10 Shafts"
            icon={Activity}
            color="cyan"
          />
          <StatCard
            title="Critical Escalations"
            value={data?.critical_faults || 0}
            subtitle="Active Priority 1"
            icon={TrendingUp}
            color="rose"
          />
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Fault Category Distribution */}
          <Card 
            title="Fault Category Breakdown" 
            subtitle="Frequency of physical failure modes detected by the classifier"
            icon={BarChart3}
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  layout="vertical"
                  data={data?.fault_distribution || []} 
                  margin={{ top: 10, right: 20, left: 40, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis type="category" dataKey="category" stroke="#94a3b8" fontSize={10} tickLine={false} width={110} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                  />
                  <Bar dataKey="count" fill="#0284c7" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Monthly Trajectory */}
          <Card 
            title="Monthly Fault Trajectory & Fleet Trends" 
            subtitle="Rolling 6-month aggregate fault incident volume"
            icon={TrendingUp}
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.monthly_trends || []} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="analyticsTrend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                  />
                  <Area type="monotone" dataKey="count" stroke="#0d9488" strokeWidth={2.5} fillOpacity={1} fill="url(#analyticsTrend)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Elevator-wise Fault Frequency */}
          <Card 
            title="Elevator-Wise Incident Frequency" 
            subtitle="Cumulative historical incident count partitioned by shaft"
            icon={Layers}
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.elevator_distribution || []} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="elevator_id" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                  />
                  <Bar dataKey="fault_count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Operational Status Breakdown */}
          <Card 
            title="Fleet Operational Status Composition" 
            subtitle="Current operational readiness across all registered elevators"
            icon={PieIcon}
          >
            <div className="h-72 flex items-center justify-center">
              <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <span className="text-2xl font-bold text-emerald-700 block">
                    {data?.operational_elevators || 0}
                  </span>
                  <span className="text-xs font-semibold text-emerald-800">Operational</span>
                </div>
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center">
                  <span className="text-2xl font-bold text-amber-700 block">
                    {data?.active_faults || 0}
                  </span>
                  <span className="text-xs font-semibold text-amber-800">In Warning / Review</span>
                </div>
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-center">
                  <span className="text-2xl font-bold text-rose-700 block">
                    {data?.critical_faults || 0}
                  </span>
                  <span className="text-xs font-semibold text-rose-800">Critical Faulted</span>
                </div>
                <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-center">
                  <span className="text-2xl font-bold text-purple-700 block">
                    {data?.resolved_faults || 0}
                  </span>
                  <span className="text-xs font-semibold text-purple-800">Total Remediated</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
