import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Building2, 
  Stethoscope, 
  Network, 
  LineChart, 
  Cpu, 
  History, 
  BarChart3, 
  BrainCircuit, 
  FileText, 
  Settings as SettingsIcon, 
  LogOut,
  ShieldCheck,
  Wrench
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const Sidebar = () => {
  const { user, logout } = useAuth();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Elevator Management', path: '/elevators', icon: Building2 },
    { name: 'Fault Diagnosis', path: '/diagnosis', icon: Stethoscope },
    { name: 'Root Cause Analysis', path: '/root-cause', icon: Network },
    { name: 'Predictive Maintenance', path: '/predictive', icon: LineChart },
    { name: 'Simulation Center', path: '/simulation', icon: Cpu },
    { name: 'Fault History', path: '/history', icon: History },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'AI Model Performance', path: '/ml-performance', icon: BrainCircuit },
    { name: 'Reports', path: '/reports', icon: FileText },
    { name: 'Settings', path: '/settings', icon: SettingsIcon },
  ];

  return (
    <aside className="w-64 bg-navy-900 border-r border-slate-800 flex flex-col shrink-0 min-h-screen text-slate-300 select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-5 border-b border-slate-800/80 bg-navy-950/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-900/40">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-white tracking-tight leading-none flex items-center gap-1.5">
              <span>ELEVATOR-AI</span>
              <span className="text-[10px] uppercase font-semibold tracking-wider px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60">
                PRO
              </span>
            </div>
            <div className="text-[10px] text-slate-400 font-medium tracking-tight mt-1 truncate max-w-[140px]">
              Autonomous RCA Engine
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <div className="flex-1 py-4 px-3 overflow-y-auto space-y-1">
        <div className="px-3 pb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          System Modules
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-cyan-600/15 text-cyan-400 font-semibold border-l-2 border-cyan-400 pl-2.5'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.name}</span>
            </NavLink>
          );
        })}
      </div>

      {/* User Status Bar & Logout */}
      <div className="p-3 border-t border-slate-800/80 bg-navy-950/40">
        <div className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/50 mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-200 shrink-0">
              {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
            </div>
            <div className="truncate">
              <p className="text-xs font-semibold text-slate-200 truncate">{user?.fullName || 'Operator'}</p>
              <p className="text-[10px] text-slate-400 flex items-center gap-1 capitalize">
                {user?.role === 'administrator' ? (
                  <ShieldCheck className="w-3 h-3 text-cyan-400" />
                ) : (
                  <Wrench className="w-3 h-3 text-amber-400" />
                )}
                {user?.role || 'Technician'}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
