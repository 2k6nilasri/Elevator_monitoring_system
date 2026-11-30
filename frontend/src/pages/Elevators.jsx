import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Plus, 
  Search, 
  Filter, 
  Edit3, 
  Trash2, 
  History, 
  ArrowUpDown, 
  AlertCircle,
  Activity,
  Layers,
  Calendar,
  MapPin
} from 'lucide-react';
import api from '../services/api';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/Modal';

export const Elevators = () => {
  const [elevators, setElevators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedElevator, setSelectedElevator] = useState(null);
  const [elevatorHistory, setElevatorHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    elevator_id: '',
    name: '',
    building: '',
    location: '',
    elevator_type: 'Traction Passenger',
    installation_date: '2023-01-15',
    operational_status: 'Operational',
    calculated_health_indicator: 98.5,
    last_inspection_date: '2026-09-01'
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchElevators = async () => {
    try {
      let url = '/elevators?';
      if (search) url += `search=${encodeURIComponent(search)}&`;
      if (buildingFilter) url += `building=${encodeURIComponent(buildingFilter)}&`;
      if (statusFilter) url += `status=${encodeURIComponent(statusFilter)}&`;
      const res = await api.get(url);
      setElevators(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchElevators();
  }, [search, buildingFilter, statusFilter]);

  const handleOpenAdd = () => {
    setFormData({
      elevator_id: `ELV-${100 + elevators.length + 1}`,
      name: '',
      building: 'Tower A (North)',
      location: 'Lobby to Floor 20',
      elevator_type: 'Gearless Traction',
      installation_date: '2023-01-15',
      operational_status: 'Operational',
      calculated_health_indicator: 98.5,
      last_inspection_date: '2026-09-01'
    });
    setFormError('');
    setIsAddOpen(true);
  };

  const handleOpenEdit = (elv) => {
    setSelectedElevator(elv);
    setFormData({
      elevator_id: elv.elevator_id,
      name: elv.name,
      building: elv.building,
      location: elv.location,
      elevator_type: elv.elevator_type,
      installation_date: elv.installation_date,
      operational_status: elv.operational_status,
      calculated_health_indicator: elv.calculated_health_indicator,
      last_inspection_date: elv.last_inspection_date || ''
    });
    setFormError('');
    setIsEditOpen(true);
  };

  const handleSaveAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      await api.post('/elevators', formData);
      setIsAddOpen(false);
      fetchElevators();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to register elevator.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      await api.put(`/elevators/${selectedElevator.elevator_id}`, formData);
      setIsEditOpen(false);
      fetchElevators();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to update elevator.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (elvId) => {
    if (!window.confirm(`Are you sure you want to delete Elevator ${elvId}? This action cannot be undone.`)) return;
    try {
      await api.delete(`/elevators/${elvId}`);
      fetchElevators();
    } catch (err) {
      alert('Failed to delete elevator');
    }
  };

  const handleViewHistory = async (elv) => {
    setSelectedElevator(elv);
    setIsHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const res = await api.get(`/elevators/${elv.elevator_id}/history`);
      setElevatorHistory(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setHistoryLoading(false);
    }
  };

  const uniqueBuildings = Array.from(new Set(elevators.map(e => e.building))).filter(Boolean);

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="Elevator System Fleet Management" 
        subtitle="Registered Shaft Registry, Subsystem Specifications & Health Metrics"
        onRefresh={fetchElevators}
      />

      <div className="p-6 space-y-5">
        {/* Actions Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search ID, name, building..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            {/* Building Filter */}
            <select
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
              className="py-1.5 px-3 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Buildings</option>
              {uniqueBuildings.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-1.5 px-3 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Operational Statuses</option>
              <option value="Operational">Operational</option>
              <option value="Warning">Warning</option>
              <option value="Faulted">Faulted</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>

          <button
            onClick={handleOpenAdd}
            className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg text-xs font-semibold shadow-sm flex items-center justify-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Register Elevator</span>
          </button>
        </div>

        {/* Elevators Table */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Elevator ID</th>
                  <th className="py-3 px-4">Car Name / Type</th>
                  <th className="py-3 px-4">Building & Location</th>
                  <th className="py-3 px-4">Commissioned</th>
                  <th className="py-3 px-4">Calculated Health *</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {elevators.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No elevators found matching query filters.
                    </td>
                  </tr>
                ) : (
                  elevators.map((elv) => {
                    const health = Math.round(elv.calculated_health_indicator || 98);
                    const healthColor = health > 90 ? 'text-emerald-600' : health > 75 ? 'text-amber-600' : 'text-rose-600';

                    return (
                      <tr key={elv.elevator_id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 font-bold font-mono text-cyan-700">{elv.elevator_id}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{elv.name}</div>
                          <div className="text-[10px] text-slate-400">{elv.elevator_type}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-700">{elv.building}</div>
                          <div className="text-[10px] text-slate-400">{elv.location}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-500">{elv.installation_date}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className={`font-bold ${healthColor}`}>{health}%</span>
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className={`h-full ${health > 90 ? 'bg-emerald-500' : health > 75 ? 'bg-amber-500' : 'bg-rose-500'}`} 
                                style={{ width: `${health}%` }} 
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={elv.operational_status} size="sm" />
                        </td>
                        <td className="py-3 px-4 text-right space-x-1">
                          <button
                            onClick={() => handleViewHistory(elv)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-700 hover:bg-slate-100 transition-colors"
                            title="View Telemetry & History"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(elv)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-slate-100 transition-colors"
                            title="Edit Record"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(elv.elevator_id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Legal & Engineering Disclaimer Bar */}
        <div className="p-3.5 rounded-xl bg-slate-100/80 border border-slate-200 text-[11px] text-slate-500 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span>
            <b>Engineering Disclaimer:</b> Calculated health indicators are software-generated statistical estimates computed 
            from synthesized telemetry variances and anomaly frequencies. They DO NOT replace physical mandatory inspection 
            certifications mandated by EN 81-20/ASME A17.1 elevator safety codes.
          </span>
        </div>
      </div>

      {/* ADD ELEVATOR MODAL */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Register New Elevator Shaft">
        <form onSubmit={handleSaveAdd} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 text-xs rounded-lg">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Elevator ID</label>
              <input
                type="text"
                required
                value={formData.elevator_id}
                onChange={(e) => setFormData({ ...formData, elevator_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                placeholder="e.g. ELV-111"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Elevator Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                placeholder="e.g. South Tower Express 2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Building / Block</label>
              <input
                type="text"
                required
                value={formData.building}
                onChange={(e) => setFormData({ ...formData, building: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                placeholder="e.g. South Tower"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Location Details</label>
              <input
                type="text"
                required
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                placeholder="e.g. Shaft B, Floors 1-30"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Elevator Type</label>
              <select
                value={formData.elevator_type}
                onChange={(e) => setFormData({ ...formData, elevator_type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                <option value="High-Speed Traction">High-Speed Traction</option>
                <option value="Gearless Traction">Gearless Traction</option>
                <option value="Geared Freight">Geared Freight</option>
                <option value="Hydraulic Passenger">Hydraulic Passenger</option>
                <option value="Machine-Room-Less (MRL)">Machine-Room-Less (MRL)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Installation Date</label>
              <input
                type="date"
                required
                value={formData.installation_date}
                onChange={(e) => setFormData({ ...formData, installation_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold"
            >
              {submitting ? 'Registering...' : 'Save Elevator'}
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT ELEVATOR MODAL */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title={`Edit Elevator: ${selectedElevator?.elevator_id}`}>
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 text-xs rounded-lg">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Elevator Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Operational Status</label>
              <select
                value={formData.operational_status}
                onChange={(e) => setFormData({ ...formData, operational_status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                <option value="Operational">Operational</option>
                <option value="Warning">Warning</option>
                <option value="Faulted">Faulted</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Building</label>
              <input
                type="text"
                required
                value={formData.building}
                onChange={(e) => setFormData({ ...formData, building: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
              <input
                type="text"
                required
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold"
            >
              {submitting ? 'Updating...' : 'Update Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* VIEW HISTORY MODAL */}
      <Modal 
        isOpen={isHistoryOpen} 
        onClose={() => setIsHistoryOpen(false)} 
        title={`Elevator History & Telemetry: ${selectedElevator?.elevator_id}`}
        maxWidth="max-w-4xl"
      >
        {historyLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading historical records...</div>
        ) : (
          <div className="space-y-6">
            {/* Quick Specs */}
            <div className="grid grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">NAME</span>
                <span className="font-semibold text-slate-800">{selectedElevator?.name}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">BUILDING</span>
                <span className="font-semibold text-slate-800">{selectedElevator?.building}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">STATUS</span>
                <StatusBadge status={selectedElevator?.operational_status} size="sm" />
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">CALCULATED HEALTH</span>
                <span className="font-bold text-emerald-600">{selectedElevator?.calculated_health_indicator}%</span>
              </div>
            </div>

            {/* Recent Telemetry Readings */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wider">
                Recent Telemetry Telemetry Log (Last 10 Records)
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="py-2 px-3">Time</th>
                      <th className="py-2 px-3">Floor</th>
                      <th className="py-2 px-3">Motor Temp</th>
                      <th className="py-2 px-3">Vibration</th>
                      <th className="py-2 px-3">Door Close Time</th>
                      <th className="py-2 px-3">Line Voltage</th>
                      <th className="py-2 px-3">Brake State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {elevatorHistory?.recent_readings?.slice(0, 10).map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-1.5 px-3">{new Date(r.timestamp).toLocaleTimeString()}</td>
                        <td className="py-1.5 px-3">L-{r.floor_position}</td>
                        <td className="py-1.5 px-3">{r.motor_temperature}°C</td>
                        <td className="py-1.5 px-3">{r.vibration_level} mm/s</td>
                        <td className="py-1.5 px-3">{r.door_closing_time}s</td>
                        <td className="py-1.5 px-3">{r.power_supply_voltage}V</td>
                        <td className="py-1.5 px-3">
                          <span className={r.brake_status === 1 ? 'text-emerald-600' : 'text-rose-600 font-bold'}>
                            {r.brake_status === 1 ? 'Normal' : 'Abnormal'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Past Diagnostic Faults */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wider">
                Past Diagnostic Fault Incidents
              </h4>
              {elevatorHistory?.fault_history?.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-slate-200">
                  No previous fault incidents recorded for this elevator.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase font-semibold">
                      <tr>
                        <th className="py-2 px-3">Incident ID</th>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Detected Fault</th>
                        <th className="py-2 px-3">Subsystem</th>
                        <th className="py-2 px-3">Severity</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {elevatorHistory?.fault_history?.map((f, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-mono font-bold text-cyan-700">{f.incident_id}</td>
                          <td className="py-2 px-3">{new Date(f.timestamp).toLocaleDateString()}</td>
                          <td className="py-2 px-3 font-medium">{f.detected_fault}</td>
                          <td className="py-2 px-3 text-slate-500">{f.suspected_subsystem}</td>
                          <td className="py-2 px-3"><StatusBadge status={f.severity} size="sm" /></td>
                          <td className="py-2 px-3"><StatusBadge status={f.status} size="sm" /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
