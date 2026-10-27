import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Check,
  Filter,
  Search,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import api from '../api/axiosClient';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ openCount: 0, criticalCount: 0, highCount: 0 });
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchMachine, setSearchMachine] = useState('');
  const [resolvingId, setResolvingId] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const fetchAlerts = async () => {
    try {
      let url = '/alerts?limit=50';
      if (severityFilter !== 'ALL') url += `&severity=${severityFilter}`;
      if (statusFilter !== 'ALL') url += `&status=${statusFilter}`;
      if (searchMachine) url += `&machineId=${encodeURIComponent(searchMachine)}`;

      const res = await api.get(url);
      setAlerts(res.data.data || []);
      if (res.data.stats) setStats(res.data.stats);
    } catch (e) {
      console.error('Failed to load alerts:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [severityFilter, statusFilter, searchMachine]);

  const handleUpdateStatus = async (alertId, newStatus, notes = '') => {
    try {
      await api.put(`/alerts/${alertId}/status`, {
        status: newStatus,
        resolutionNotes: notes,
      });
      setResolvingId(null);
      setResolutionNotes('');
      fetchAlerts();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update alert status.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <AlertTriangle className="w-6 h-6 text-amber-400" />
            Explainable Maintenance Alerts
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Machine condition alarms with root-cause sensor telemetry and resolution workflows
          </p>
        </div>

        {/* Quick Severity Counters */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{stats.criticalCount} Critical</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold">
            <span>{stats.openCount} Open Total</span>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
            {['ALL', 'Open', 'Acknowledged', 'Resolved'].map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                  statusFilter === tab ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Severity Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
            {['ALL', 'Critical', 'High', 'Medium', 'Low'].map((sev) => (
              <button
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1.5 rounded-md font-medium transition-all ${
                  severityFilter === sev ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        {/* Machine ID Filter */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={searchMachine}
            onChange={(e) => setSearchMachine(e.target.value)}
            placeholder="Filter by Machine ID..."
            className="bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
          />
        </div>
      </div>

      {/* Alerts Feed */}
      {loading ? (
        <LoadingSpinner text="Scanning plant alert registry..." />
      ) : alerts.length > 0 ? (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <div
              key={alert._id}
              className={`glass-panel p-5 rounded-xl border transition-all ${
                alert.status === 'Resolved'
                  ? 'border-slate-800/60 opacity-80'
                  : alert.severity === 'Critical'
                  ? 'border-rose-500/40 bg-rose-950/10'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={alert.severity} size="sm" />
                    <StatusBadge status={alert.status} size="sm" />
                    <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
                      {alert.machineId}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="font-bold text-white text-sm">{alert.title}</h3>
                </div>

                {/* Status Action Buttons */}
                <div className="flex items-center gap-2 self-start">
                  {alert.status === 'Open' && (
                    <button
                      onClick={() => handleUpdateStatus(alert._id, 'Acknowledged')}
                      className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 font-semibold text-xs transition-colors flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Acknowledge</span>
                    </button>
                  )}

                  {alert.status !== 'Resolved' && (
                    <button
                      onClick={() => setResolvingId(resolvingId === alert._id ? null : alert._id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 font-semibold text-xs transition-colors flex items-center gap-1"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Resolve</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Root Cause Reason */}
              <p className="text-xs text-slate-300 mb-3">{alert.reason}</p>

              {/* Contributing Factors & Metrics Snapshot */}
              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                {alert.contributingFactors && alert.contributingFactors.length > 0 && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                      Contributing Sensor Factors:
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {alert.contributingFactors.map((f, i) => (
                        <div
                          key={i}
                          className="p-2 rounded bg-slate-900/80 border border-slate-800 text-[11px] space-y-0.5"
                        >
                          <div className="flex justify-between font-mono">
                            <span className="font-bold text-cyan-400 capitalize">{f.feature}</span>
                            <span className="text-slate-300">{f.value}</span>
                          </div>
                          <p className="text-slate-400">{f.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Resolution Notes If Resolved */}
                {alert.status === 'Resolved' && alert.resolvedAt && (
                  <div className="p-2.5 rounded bg-emerald-950/20 border border-emerald-800/30 text-xs text-emerald-300 flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">
                        Resolved on {new Date(alert.resolvedAt).toLocaleString()}
                        {alert.resolvedBy?.name ? ` by ${alert.resolvedBy.name}` : ''}
                      </span>
                      {alert.resolutionNotes && (
                        <p className="text-[11px] text-emerald-400/80 mt-0.5">Notes: {alert.resolutionNotes}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Inline Resolve Notes Input */}
                {resolvingId === alert._id && (
                  <div className="p-3 rounded-lg bg-slate-900 border border-emerald-500/40 space-y-2 mt-2">
                    <label className="block text-[11px] font-medium text-slate-300">
                      Maintenance Resolution Notes (Required):
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Replaced worn bearing assembly, calibrated oil pressure, verified nominal vibration."
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setResolvingId(null)}
                        className="px-3 py-1 rounded bg-slate-800 text-slate-400 hover:text-white text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(alert._id, 'Resolved', resolutionNotes)}
                        className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                      >
                        Confirm Resolution
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-12 text-center glass-panel rounded-xl border border-slate-800">
          <CheckCircle className="w-12 h-12 text-emerald-500/50 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No alerts found</h3>
          <p className="text-xs text-slate-400 mt-1">There are no alerts matching the selected filters.</p>
        </div>
      )}
    </div>
  );
};

export default Alerts;
