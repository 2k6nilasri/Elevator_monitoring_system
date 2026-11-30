import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  FileText, 
  Download, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  Building2, 
  Calendar,
  Layers,
  Wrench,
  ShieldCheck,
  Printer
} from 'lucide-react';
import api from '../services/api';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';

export const Reports = () => {
  const [searchParams] = useSearchParams();
  const initialIncident = searchParams.get('incident') || '';

  const [incidents, setIncidents] = useState([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState(initialIncident);
  const [incidentDetail, setIncidentDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchIncidents = async () => {
    try {
      const res = await api.get('/diagnosis/history?limit=50');
      setIncidents(res.data);
      if (res.data.length > 0 && !selectedIncidentId) {
        setSelectedIncidentId(res.data[0].incident_id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchDetail = async (id) => {
    try {
      const res = await api.get(`/diagnosis/${id}`);
      setIncidentDetail(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  useEffect(() => {
    if (selectedIncidentId) {
      fetchDetail(selectedIncidentId);
    }
  }, [selectedIncidentId]);

  const handleDownloadPdf = (id) => {
    window.open(`/api/reports/diagnosis/${id}/pdf`, '_blank');
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="Diagnostic Reports & Certified Documentation" 
        subtitle="ReportLab Industrial Engineering Dossiers, Subsystem Evidence & Safety Notices"
      />

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Incident Selector (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Diagnostic Incidents List ({incidents.length})
            </h3>

            <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
              {incidents.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No diagnostic records found.
                </div>
              ) : (
                incidents.map((inc) => {
                  const isSelected = inc.incident_id === selectedIncidentId;
                  return (
                    <button
                      key={inc.incident_id}
                      onClick={() => setSelectedIncidentId(inc.incident_id)}
                      className={`w-full p-3.5 text-left transition-colors flex items-center justify-between ${
                        isSelected
                          ? 'bg-cyan-50/80 border-l-4 border-cyan-600 text-slate-900'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div>
                        <div className="font-mono font-bold text-xs text-cyan-800">{inc.incident_id}</div>
                        <div className="font-semibold text-xs text-slate-800 mt-0.5">{inc.detected_fault}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {inc.elevator_id} &bull; {new Date(inc.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                      <StatusBadge status={inc.severity} size="sm" />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Document Preview (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {!incidentDetail ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-400">
                Select an incident on the left to preview the diagnostic report.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-6 sm:p-8 space-y-6">
                {/* Document Header Bar */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
                  <div>
                    <span className="text-[10px] font-bold text-cyan-700 uppercase tracking-widest block">
                      AUTONOMOUS ELEVATOR FAULT DIAGNOSTIC REPORT
                    </span>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                      Engineering Diagnostic Dossier
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 font-mono">
                      Incident: <span className="font-bold text-slate-800">{incidentDetail.incident_id}</span> | 
                      Elevator: <span className="font-bold text-slate-800">{incidentDetail.elevator_id}</span>
                    </p>
                  </div>

                  <button
                    onClick={() => handleDownloadPdf(incidentDetail.incident_id)}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md shadow-cyan-900/30 flex items-center gap-2 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Official PDF</span>
                  </button>
                </div>

                {/* Section 1: Overview Table */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Elevator Car</span>
                    <span className="font-bold text-slate-800">{incidentDetail.elevator_id}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Detected Fault</span>
                    <span className="font-bold text-slate-800">{incidentDetail.detected_fault}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Suspected Subsystem</span>
                    <span className="font-semibold text-slate-800">{incidentDetail.suspected_subsystem}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Fault Severity</span>
                    <StatusBadge status={incidentDetail.fault_severity} size="sm" />
                  </div>
                </div>

                {/* Section 2: AI Isolation Details */}
                <div className="p-4 rounded-xl border border-slate-200 bg-cyan-50/30 text-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                      AI Classification & Anomaly Boundary
                    </span>
                    <span className="font-bold text-cyan-800 font-mono">
                      Confidence: {(incidentDetail.confidence_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Isolation Forest Anomaly Status: <b>{incidentDetail.anomaly_status}</b> with normalized deviation score 
                    of <b>{incidentDetail.anomaly_score.toFixed(3)}</b>. Primary failure classification is corroborated by 
                    Random Forest multi-class decision boundaries.
                  </p>
                </div>

                {/* Section 3: Ranked Root Causes */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                    1. Ranked Possible Root Causes (Hybrid Inference)
                  </h4>
                  <div className="space-y-2">
                    {incidentDetail.possible_root_causes?.map((c) => (
                      <div key={c.rank} className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-start justify-between gap-3 text-xs">
                        <div>
                          <span className="font-bold text-slate-800">#{c.rank}. {c.cause}</span>
                          <p className="text-slate-600 mt-0.5 leading-relaxed">{c.description}</p>
                        </div>
                        <span className="font-mono font-bold text-cyan-700 bg-white px-2 py-1 rounded border border-slate-200 shrink-0">
                          {c.probability_pct}% Prob
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 4: Supporting Evidence */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                    2. Supporting Telemetry Evidence
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {incidentDetail.supporting_evidence?.map((ev, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Section 5: Action Plan */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                    3. Recommended Technical Work Orders (EN 81-20 Compliant)
                  </h4>
                  <div className="space-y-2 text-xs">
                    {incidentDetail.recommended_actions?.map((act, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 flex items-start gap-2">
                        <span className="font-bold text-cyan-700">{i + 1}.</span>
                        <span>{act}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 6: Regulatory Disclaimer */}
                <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-400 italic leading-relaxed">
                  <b>SAFETY & REGULATORY NOTICE:</b> The findings, ranked hypotheses, and recommendations presented are 
                  software-generated estimates from synthetic operational telemetry and AI inference models. They DO NOT 
                  constitute a certified physical safety inspection or confirmed diagnosis. All corrective interventions 
                  must be conducted exclusively by certified elevator maintenance professionals adhering strictly to standard 
                  Lockout/Tagout (LOTO) protocols and EN 81-20 / ASME A17.1 elevator safety codes. NEVER bypass safety interlocks.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
