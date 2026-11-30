import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { DashboardLayout } from './layouts/DashboardLayout';

import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Elevators } from './pages/Elevators';
import { Diagnosis } from './pages/Diagnosis';
import { RootCauseAnalysis } from './pages/RootCauseAnalysis';
import { PredictiveMaintenance } from './pages/PredictiveMaintenance';
import { SimulationCenter } from './pages/SimulationCenter';
import { FaultHistory } from './pages/FaultHistory';
import { Analytics } from './pages/Analytics';
import { ModelPerformance } from './pages/ModelPerformance';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-cyan-400">
        <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected Enterprise SaaS Modules */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="elevators" element={<Elevators />} />
            <Route path="diagnosis" element={<Diagnosis />} />
            <Route path="root-cause" element={<RootCauseAnalysis />} />
            <Route path="predictive" element={<PredictiveMaintenance />} />
            <Route path="simulation" element={<SimulationCenter />} />
            <Route path="history" element={<FaultHistory />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="ml-performance" element={<ModelPerformance />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
