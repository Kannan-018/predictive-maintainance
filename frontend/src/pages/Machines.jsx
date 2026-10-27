import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HardDrive,
  Plus,
  Search,
  SlidersHorizontal,
  ExternalLink,
  Trash2,
  AlertTriangle,
  Clock,
  Layers,
  MapPin,
  Check,
} from 'lucide-react';
import api from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';

const Machines = () => {
  const { isAdmin } = useAuth();
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // New Machine Form State
  const [newMachine, setNewMachine] = useState({
    machineId: '',
    name: '',
    type: 'CNC Milling',
    location: '',
    manufacturer: 'Industrial Dynamics Inc.',
    modelNumber: '',
    ratedRPM: 1500,
    ratedVoltage: 400,
    maxSafeTemp: 90,
    maxVibration: 7.0,
  });

  const fetchMachines = async () => {
    try {
      let url = '/machines';
      const params = [];
      if (statusFilter !== 'ALL') params.push(`status=${statusFilter.toLowerCase()}`);
      if (search) params.push(`search=${encodeURIComponent(search)}`);
      if (params.length > 0) url += `?${params.join('&')}`;

      const res = await api.get(url);
      setMachines(res.data.data || []);
    } catch (err) {
      console.error('Failed to load machines:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMachines();
  }, [statusFilter, search]);

  const handleCreateMachine = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/machines', {
        ...newMachine,
        specifications: {
          ratedRPM: Number(newMachine.ratedRPM),
          ratedVoltage: Number(newMachine.ratedVoltage),
          maxSafeTemp: Number(newMachine.maxSafeTemp),
          maxVibration: Number(newMachine.maxVibration),
        },
      });
      setShowAddModal(false);
      setNewMachine({
        machineId: '',
        name: '',
        type: 'CNC Milling',
        location: '',
        manufacturer: 'Industrial Dynamics Inc.',
        modelNumber: '',
        ratedRPM: 1500,
        ratedVoltage: 400,
        maxSafeTemp: 90,
        maxVibration: 7.0,
      });
      fetchMachines();
    } catch (err) {
      alert(err.response?.data?.message || 'Error registering machine.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMachine = async (machineId) => {
    if (!window.confirm(`Are you sure you want to delete ${machineId} and all its sensor telemetry?`)) return;
    try {
      await api.delete(`/machines/${machineId}`);
      fetchMachines();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete machine.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <HardDrive className="w-6 h-6 text-cyan-400" />
            Machine Asset Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Registered industrial equipment fleet, condition health index & telemetry links
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs rounded-lg shadow-md transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Machine</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Machine ID, Name, or Bay location..."
            className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 placeholder-slate-500"
          />
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-900 border border-slate-800 text-xs">
          {['ALL', 'HEALTHY', 'WARNING', 'CRITICAL'].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                statusFilter === tab
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Machine Cards Grid */}
      {loading ? (
        <LoadingSpinner text="Querying plant machine register..." />
      ) : machines.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {machines.map((machine) => (
            <div
              key={machine.machineId}
              className="glass-panel glass-panel-hover p-5 rounded-xl border border-slate-800/90 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/50">
                      {machine.machineId}
                    </span>
                    <h3 className="font-bold text-white text-base mt-2 line-clamp-1">{machine.name}</h3>
                  </div>
                  <StatusBadge status={machine.status} size="sm" />
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-4">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>{machine.location}</span>
                </div>

                {/* Health Index Bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Health Index</span>
                    <span className="font-mono font-bold text-white">{machine.healthIndex?.toFixed(1) || 100}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        machine.status === 'critical'
                          ? 'bg-rose-500'
                          : machine.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${machine.healthIndex || 100}%` }}
                    />
                  </div>
                </div>

                {/* Key Metrics Snapshot */}
                <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-800/80 text-xs">
                  <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Estimated RUL</span>
                    <span className="font-mono font-bold text-white flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-cyan-400" />
                      {machine.currentRulHours || 0} hrs
                    </span>
                  </div>
                  <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Active Alerts</span>
                    <span
                      className={`font-mono font-bold flex items-center gap-1 mt-0.5 ${
                        machine.activeAlertCount > 0 ? 'text-amber-400' : 'text-slate-400'
                      }`}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {machine.activeAlertCount || 0} open
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
                <Link
                  to={`/machines/${machine.machineId}`}
                  className="flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  <span>Diagnostics & Sensors</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>

                {isAdmin && (
                  <button
                    onClick={() => handleDeleteMachine(machine.machineId)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
                    title="Delete Machine"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-12 text-center glass-panel rounded-xl border border-slate-800">
          <HardDrive className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No machines match filter</h3>
          <p className="text-xs text-slate-400 mt-1">Try modifying your search criteria or register a new asset.</p>
        </div>
      )}

      {/* Modal: Register New Machine */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="max-w-lg w-full glass-panel p-6 rounded-2xl border border-slate-700 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-cyan-400" />
              Register New Machine Asset
            </h2>

            <form onSubmit={handleCreateMachine} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Machine ID</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MILL-BAY-03"
                    value={newMachine.machineId}
                    onChange={(e) => setNewMachine({ ...newMachine, machineId: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Machine Type</label>
                  <select
                    value={newMachine.type}
                    onChange={(e) => setNewMachine({ ...newMachine, type: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="CNC Milling">CNC Milling</option>
                    <option value="Turbine Generator">Turbine Generator</option>
                    <option value="Hydraulic Pump">Hydraulic Pump</option>
                    <option value="Robotic Arm">Robotic Arm</option>
                    <option value="Air Compressor">Air Compressor</option>
                    <option value="Centrifugal Fan">Centrifugal Fan</option>
                    <option value="Conveyor Drive">Conveyor Drive</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Machine Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Heavy Duty 5-Axis Milling Machine"
                  value={newMachine.name}
                  onChange={(e) => setNewMachine({ ...newMachine, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Plant Location / Bay</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bay 4 - Machining Cell"
                    value={newMachine.location}
                    onChange={(e) => setNewMachine({ ...newMachine, location: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Manufacturer</label>
                  <input
                    type="text"
                    placeholder="e.g. Haas Automation"
                    value={newMachine.manufacturer}
                    onChange={(e) => setNewMachine({ ...newMachine, manufacturer: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-800">
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Rated RPM</label>
                  <input
                    type="number"
                    value={newMachine.ratedRPM}
                    onChange={(e) => setNewMachine({ ...newMachine, ratedRPM: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Max Safe Temp (°C)</label>
                  <input
                    type="number"
                    value={newMachine.maxSafeTemp}
                    onChange={(e) => setNewMachine({ ...newMachine, maxSafeTemp: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Registering...' : 'Save Machine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Machines;
