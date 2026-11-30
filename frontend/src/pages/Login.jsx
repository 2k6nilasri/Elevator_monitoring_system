import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const Login = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('elevate@gmail.com');
  const [password, setPassword] = useState('elevatorai');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    let registrationCompleted = false;

    try {
      if (isRegistering) {
        await register({ username, password, email, full_name: fullName });
        registrationCompleted = true;
        await login(username, password);
      } else {
        await login(username, password);
      }
      navigate('/');
    } catch (err) {
      if (registrationCompleted) {
        setError('Your account was created, but automatic sign-in failed. Use Sign In with your username or email and password.');
      } else {
        const detail = err.response?.data?.detail;
        if (typeof detail === 'string') {
          setError(
            err.response.status === 401
              ? `${detail}. If this is your first time, select Register Operator to create an account with these credentials.`
              : detail
          );
        } else if (Array.isArray(detail)) {
          setError(detail.map((item) => item.msg).filter(Boolean).join(' '));
        } else if (!err.response) {
          setError('Cannot reach the authentication server. Check the backend URL and CORS settings; deployed frontends need VITE_API_BASE_URL set to the backend API URL ending in /api.');
        } else {
          setError(`Authentication request failed (HTTP ${err.response.status}). Please try again or contact the system administrator.`);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden">
      {/* Background Graphic Accents */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="max-w-md w-full relative z-10">
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white shadow-xl shadow-cyan-900/40 mb-3 border border-cyan-400/30">
            <Cpu className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight leading-tight">
            ELEVATOR AUTONOMOUS FAULT ASSISTANT
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Hybrid AI Root Cause Analysis & Predictive Isolation Platform
          </p>
        </div>

        {/* Card */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-md">
          <div className="flex border-b border-slate-800 pb-3 mb-6">
            <button
              onClick={() => { setIsRegistering(false); setError(''); }}
              className={`flex-1 pb-2 text-sm font-semibold border-b-2 transition-colors ${
                !isRegistering
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                if (username.includes('@')) setEmail(username);
                setIsRegistering(true);
                setError('');
              }}
              className={`flex-1 pb-2 text-sm font-semibold border-b-2 transition-colors ${
                isRegistering
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Register Operator
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegistering && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="operator@facility.com"
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {isRegistering ? 'Operator Username' : 'Username or Email'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={isRegistering ? 'Choose a username' : 'Enter username or email'}
                  autoComplete="username"
                  className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={isRegistering ? 8 : undefined}
                  maxLength={isRegistering ? 128 : undefined}
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>
              {isRegistering && (
                <p className="mt-1 text-[11px] text-slate-400">
                  Use 8-128 characters; choose any characters you prefer.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-sm shadow-lg shadow-cyan-950/50 flex items-center justify-center gap-2 transition-all mt-2 disabled:opacity-50"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>{isRegistering ? 'Complete Registration' : 'Access Control Portal'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

        </div>

        {/* Footer Notice */}
        <p className="text-center text-[11px] text-slate-400 mt-6">
          KONE Elevator Engineering Simulation &bull; Fault Diagnosis Suite
        </p>
      </div>
    </div>
  );
};
