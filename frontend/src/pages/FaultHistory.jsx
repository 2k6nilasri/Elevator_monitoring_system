import React, { useState, useEffect } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  Download, 
  Eye, 
  CheckCircle, 
  AlertTriangle,
  Clock,
  Layers,
  FileText
} from 'lucide-react';
import api from '../services/api';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/Modal';

export const FaultHistory = () => {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [elevatorId, setElevatorId] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Incident Details Modal
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [incidentDetail, setIncidentDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusUpdateNotes, setStatusUpdateNotes] = useState('');
  const [statusUpdating, setStatusUpdating] = useState(false);

  const fetchIncidents = async () => {
    try {
      let url = '/diagnosis/history?limit=100&';
      if (search) url += `search=${encodeURIComponent(search)}&`;
      if (elevatorId) url += `elevator_id=${encodeURIComponent(elevatorId)}&`;
      if (severityFilter) url += `severity=${encodeURIComponent(severityFilter)}&`;
      if (statusFilter) url += `status=${encodeURIComponent(statusFilter)}&`;
      const res = await api.get(url);
      setIncidents(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, [search, elevatorId, severityFilter, statusFilter]);

  const handleOpenDetail = async (inc) => {
    setSelectedIncident(inc);
    setDetailLoading(true);
    setStatusUpdateNotes(inc.resolution_notes || '');
    try {
      const res = await api.get(`/diagnosis/${inc.incident_id}`);
      setIncidentDetail(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!selectedIncident) return;
    setStatusUpdating(true);
    try {
      await api.put(`/diagnosis/${selectedIncident.incident_id}/status`, {
        status: newStatus,
        notes: statusUpdateNotes || `Status updated to ${newStatus} by maintenance team.`
      });
      // Refresh current detail & table
      const res = await api.get(`/diagnosis/${selectedIncident.incident_id}`);
      setIncidentDetail(res.data);
      fetchIncidents();
    } catch (e) {
      alert('Failed to update incident status.');
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleDownloadPdf = (incId) => {
    window.open(`/api/reports/diagnosis/${incId}/pdf`, '_blank');
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="Fault Incident History & Remediation Portal" 
        subtitle="Searchable Database of AI Diagnostic Incidents, Root Cause Hypotheses & Resolution Status"
        onRefresh={fetchIncidents}
      />

      <div className="p-6 space-y-5">
        {/* Filter Controls Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* Search */}
            <div className="relative min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search incident ID, fault..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Elevator Filter */}
            <input
              type="text"
              placeholder="Elevator ID (e.g. ELV-101)"
              value={elevatorId}
              onChange={(e) => setElevatorId(e.target.value)}
              className="py-1.5 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-cyan-500"
            />

            {/* Severity Filter */}
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="py-1.5 px-3 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-1.5 px-3 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="Under Investigation">Under Investigation</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <div className="text-xs font-semibold text-slate-500">
            Showing {incidents.length} Records
          </div>
        </div>

        {/* Incidents Table */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Incident ID</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Elevator</th>
                  <th className="py-3 px-4">Detected Fault</th>
                  <th className="py-3 px-4">Suspected Subsystem</th>
                  <th className="py-3 px-4">Top Root Cause Hypothesis</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {incidents.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      No fault incidents found matching your query criteria.
                    </td>
                  </tr>
                ) : (
                  incidents.map((inc) => (
                    <tr key={inc.incident_id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-cyan-700">{inc.incident_id}</td>
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(inc.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">{inc.elevator_id}</td>
                      <td className="py-3 px-4 font-semibold">{inc.detected_fault}</td>
                      <td className="py-3 px-4 text-slate-500">{inc.suspected_subsystem}</td>
                      <td className="py-3 px-4 text-slate-600 truncate max-w-[180px]">
                        {inc.top_root_cause || 'Nominal Baseline'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={inc.severity} size="sm" />
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={inc.status} size="sm" />
                      </td>
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => handleOpenDetail(inc)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-700 hover:bg-slate-100 transition-colors"
                          title="View Details & Manage Status"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDownloadPdf(inc.incident_id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-slate-100 transition-colors"
                          title="Download PDF Diagnostic Report"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* INCIDENT DETAILS & STATUS MANAGEMENT MODAL */}
      <Modal
        isOpen={!!selectedIncident}
        onClose={() => setSelectedIncident(null)}
        title={`Incident Details & Workflow: ${selectedIncident?.incident_id}`}
        maxWidth="max-w-3xl"
      >
        {detailLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading incident dossier...</div>
        ) : (
          <div className="space-y-5">
            {/* Header Summary */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">ELEVATOR</span>
                <span className="font-bold text-slate-800">{incidentDetail?.elevator_id} ({incidentDetail?.building})</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">DETECTED FAULT</span>
                <span className="font-bold text-slate-800">{incidentDetail?.detected_fault}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">SEVERITY</span>
                <StatusBadge status={incidentDetail?.fault_severity} size="sm" />
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">CURRENT STATUS</span>
                <StatusBadge status={incidentDetail?.status} size="sm" />
              </div>
            </div>

            {/* Root Causes List */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                Ranked Root Cause Hypotheses
              </h4>
              <div className="space-y-2">
                {incidentDetail?.possible_root_causes?.map((c) => (
                  <div key={c.rank} className="p-3 rounded-lg border border-slate-200 bg-white">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-xs text-slate-800">#{c.rank}. {c.cause}</span>
                      <span className="text-xs font-extrabold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-100">
                        {c.probability_pct}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">{c.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommended Action Plan */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                Technician Remediation Actions
              </h4>
              <div className="space-y-1.5 text-xs text-slate-700">
                {incidentDetail?.recommended_actions?.map((act, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2">
                    <span className="font-bold text-cyan-700">{i + 1}.</span>
                    <span>{act}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Status Transition Control Deck */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <h4 className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wider">
                Update Incident Lifecycle Status
              </h4>
              <textarea
                rows={2}
                placeholder="Enter technician maintenance findings or resolution notes..."
                value={statusUpdateNotes}
                onChange={(e) => setStatusUpdateNotes(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200 text-xs bg-white mb-3 focus:outline-none focus:border-cyan-500"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleUpdateStatus('Open')}
                    disabled={statusUpdating}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold hover:bg-blue-100 transition-colors"
                  >
                    Set to Open
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('Under Investigation')}
                    disabled={statusUpdating}
                    className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold hover:bg-amber-100 transition-colors"
                  >
                    Set Under Investigation
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('Resolved')}
                    disabled={statusUpdating}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition-colors shadow-xs"
                  >
                    Mark Resolved
                  </button>
                </div>

                <button
                  onClick={() => handleDownloadPdf(selectedIncident.incident_id)}
                  className="px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
