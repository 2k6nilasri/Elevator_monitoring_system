import React, { useState, useEffect } from 'react';
import { Play, Square, Activity, Bell, RefreshCw } from 'lucide-react';
import api from '../services/api';

export const Header = ({ title, subtitle, onRefresh }) => {
  const [isSimRunning, setIsSimRunning] = useState(false);
  const [activeScenario, setActiveScenario] = useState('Normal operation');
  const [loadingSim, setLoadingSim] = useState(false);

  const fetchSimStatus = async () => {
    try {
      const res = await api.get('/simulation/status');
      setIsSimRunning(res.data.is_running);
      setActiveScenario(res.data.active_scenario);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    fetchSimStatus();
    const interval = setInterval(fetchSimStatus, 6000);
    return () => clearInterval(interval);
  }, []);

  const toggleSimulation = async () => {
    setLoadingSim(true);
    try {
      if (isSimRunning) {
        await api.post('/simulation/stop');
        setIsSimRunning(false);
      } else {
        await api.post('/simulation/start?scenario=Normal operation&interval=3');
        setIsSimRunning(true);
      }
      if (onRefresh) onRefresh();
    } catch (e) {
      // error
    } finally {
      setLoadingSim(false);
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between shrink-0">
      <div>
        <h1 className="text-lg font-bold text-slate-800 tracking-tight leading-tight">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500 font-medium">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {/* Simulation Quick Bar */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${isSimRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
            <span className="text-xs font-semibold text-slate-700">
              {isSimRunning ? 'Sim: Active' : 'Sim: Idle'}
            </span>
          </div>
          
          <button
            onClick={toggleSimulation}
            disabled={loadingSim}
            className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors flex items-center gap-1 ${
              isSimRunning
                ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
            }`}
          >
            {isSimRunning ? (
              <>
                <Square className="w-2.5 h-2.5 fill-current" /> Stop
              </>
            ) : (
              <>
                <Play className="w-2.5 h-2.5 fill-current" /> Start
              </>
            )}
          </button>
        </div>

        {/* Global Manual Refresh Button */}
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors border border-slate-200"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
};
