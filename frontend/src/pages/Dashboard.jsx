import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HardDrive,
  CheckCircle,
  AlertTriangle,
  Flame,
  Clock,
  Activity,
  RefreshCw,
  ArrowRight,
  TrendingUp,
  Sliders,
  Check,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  AreaChart,
  Area,
} from 'recharts';
import api from '../api/axiosClient';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [diagMachineId, setDiagMachineId] = useState('');
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagResult, setDiagResult] = useState(null);

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setStats(res.data.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const handleQuickDiagnose = async (e) => {
    e.preventDefault();
    if (!diagMachineId) return;
    setDiagnosing(true);
    setDiagResult(null);
    try {
      const res = await api.post('/analytics/diagnose', { machineId: diagMachineId });
      setDiagResult(res.data.data.prediction);
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Diagnostic failed');
    } finally {
      setDiagnosing(false);
    }
  };

  const handleAcknowledgeAlert = async (alertId) => {
    try {
      await api.put(`/alerts/${alertId}/status`, { status: 'Acknowledged' });
      fetchDashboardData();
    } catch (err) {
      console.error('Failed to acknowledge alert:', err);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Connecting to Plant Telemetry Stream..." />;
  }

  const summary = stats?.summary || {};
  const distribution = stats?.distribution || [];
  const machines = stats?.machines || [];
  const recentAlerts = stats?.recentAlerts || [];
  const anomalyTrend = stats?.anomalyTrend || [];
  const sensorTrend = stats?.sensorTrend || [];

  return (
    <div className="space-y-6">
      {/* Header with Title & Quick Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            Plant Condition & Predictive Telemetry
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time multi-sensor condition monitoring, Isolation Forest anomaly scoring & RUL degradation models
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span>Sync</span>
          </button>

          <Link
            to="/sensor-data"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-600/20 transition-colors"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Feed Sensor Data</span>
          </Link>
        </div>
      </div>

      {/* Top 6 KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <StatCard
          title="Total Machines"
          value={summary.totalMachines || 0}
          subtitle="Monitored units"
          icon={HardDrive}
          color="cyan"
        />
        <StatCard
          title="Healthy Units"
          value={summary.healthyMachines || 0}
          subtitle="Nominal envelope"
          icon={CheckCircle}
          color="emerald"
          badge={<StatusBadge status="healthy" size="sm" />}
        />
        <StatCard
          title="Warning State"
          value={summary.warningMachines || 0}
          subtitle="Wear detected"
          icon={AlertTriangle}
          color="amber"
          badge={<StatusBadge status="warning" size="sm" />}
        />
        <StatCard
          title="Critical Units"
          value={summary.criticalMachines || 0}
          subtitle="Imminent failure"
          icon={Flame}
          color="rose"
          badge={<StatusBadge status="critical" size="sm" />}
        />
        <StatCard
          title="Active Alerts"
          value={summary.activeAlerts || 0}
          subtitle={`${summary.criticalAlerts || 0} critical priority`}
          icon={Activity}
          color={summary.criticalAlerts > 0 ? 'rose' : 'amber'}
        />
        <StatCard
          title="Average Fleet RUL"
          value={`${summary.avgRulHours || 0}h`}
          subtitle={`≈ ${summary.avgRulDays || 0} days remaining`}
          icon={Clock}
          color="indigo"
        />
      </div>

      {/* Primary Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sensor Waveform Multi-Line Chart */}
        <div className="lg:col-span-2 glass-panel p-5 rounded-xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                Multi-Sensor Operating Waveforms
              </h2>
              <p className="text-xs text-slate-400">Continuous telemetry (Temperature, Vibration, Pressure)</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="flex items-center gap-1 text-rose-400">
                <span className="w-2.5 h-0.5 bg-rose-400"></span> Temp (°C)
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2.5 h-0.5 bg-amber-400"></span> Vib (mm/s)
              </span>
              <span className="flex items-center gap-1 text-cyan-400">
                <span className="w-2.5 h-0.5 bg-cyan-400"></span> Press (bar)
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {sensorTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sensorTrend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="timestamp"
                    tickFormatter={(str) => new Date(str).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    stroke="#475569"
                    fontSize={11}
                  />
                  <YAxis stroke="#475569" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                    labelFormatter={(label) => new Date(label).toLocaleString()}
                  />
                  <Line type="monotone" dataKey="temperature" stroke="#f43f5e" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="vibration" stroke="#f59e0b" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="pressure" stroke="#06b6d4" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No telemetry points recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Machine Health Status Distribution Donut */}
        <div className="glass-panel p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
              Fleet Health Distribution
            </h2>
            <p className="text-xs text-slate-400 mb-4">Current operating envelope categorization</p>
          </div>

          <div className="h-48 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={5}
                >
                  {distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-white">{summary.totalMachines || 0}</span>
              <span className="text-[10px] uppercase text-slate-400 tracking-wider">Units</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800 text-center">
            {distribution.map((d) => (
              <div key={d.name} className="p-1.5 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-xs font-semibold block" style={{ color: d.color }}>{d.count}</span>
                <span className="text-[10px] text-slate-400">{d.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Charts Row: Anomaly Score Timeline & Machine RUL Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Anomaly Score Stream */}
        <div className="glass-panel p-5 rounded-xl border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Isolation Forest Anomaly Score Trend
              </h2>
              <p className="text-xs text-slate-400">Score &gt; 0.55 flags abnormal condition</p>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/30">
              Threshold 0.55
            </span>
          </div>

          <div className="h-56 w-full">
            {anomalyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={anomalyTrend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="anomalyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.6} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="machineId"
                    stroke="#475569"
                    fontSize={11}
                  />
                  <YAxis domain={[0, 1]} stroke="#475569" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="anomalyScore"
                    stroke="#ef4444"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#anomalyGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No recent anomaly predictions available.
              </div>
            )}
          </div>
        </div>

        {/* Machine RUL Remaining Hours Comparison */}
        <div className="glass-panel p-5 rounded-xl border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Machine Remaining Useful Life (RUL)
              </h2>
              <p className="text-xs text-slate-400">Estimated operating hours until required overhaul</p>
            </div>
            <Link to="/predictions" className="text-xs text-cyan-400 hover:underline font-medium flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="h-56 w-full">
            {machines.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={machines} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="machineId" stroke="#475569" fontSize={11} />
                  <YAxis stroke="#475569" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                    formatter={(value) => [`${value} hrs`, 'Remaining Useful Life']}
                  />
                  <Bar
                    dataKey="currentRulHours"
                    radius={[4, 4, 0, 0]}
                    fill="#3b82f6"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No machine RUL data recorded.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Two Column Layout: Quick Diagnostic & Active Explainable Alerts Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Diagnostic Card */}
        <div className="glass-panel p-5 rounded-xl border border-slate-800">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 mb-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            Instant ML Diagnostics Trigger
          </h2>
          <p className="text-xs text-slate-400 mb-4">
            Execute real-time Isolation Forest and RUL regression against latest telemetry.
          </p>

          <form onSubmit={handleQuickDiagnose} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Target Machine</label>
              <select
                value={diagMachineId}
                onChange={(e) => setDiagMachineId(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="">Select a Machine...</option>
                {machines.map((m) => (
                  <option key={m.machineId} value={m.machineId}>
                    {m.machineId} - {m.name} ({m.status.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={diagnosing || !diagMachineId}
              className="w-full py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs rounded-lg shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {diagnosing ? 'Analyzing Telemetry...' : 'Run Diagnostics'}
            </button>
          </form>

          {/* Diagnostic Result Preview */}
          {diagResult && (
            <div className="mt-4 p-3.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{diagResult.machineId}</span>
                <StatusBadge status={diagResult.statusCategory} size="sm" />
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Anomaly Score:</span>
                <span className="font-mono font-bold text-rose-400">
                  {(diagResult.anomalyScore * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Estimated RUL:</span>
                <span className="font-mono font-bold text-cyan-400">
                  {diagResult.rulHours} hrs ({diagResult.rulDays} days)
                </span>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                {diagResult.recommendedAction}
              </p>
            </div>
          )}
        </div>

        {/* Active Explainable Alerts Feed */}
        <div className="lg:col-span-2 glass-panel p-5 rounded-xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Active Explainable Alerts Feed
              </h2>
              <p className="text-xs text-slate-400">Prioritized incident triggers with root-cause sensor factors</p>
            </div>
            <Link to="/alerts" className="text-xs text-cyan-400 hover:underline font-semibold">
              View All Alerts &rarr;
            </Link>
          </div>

          <div className="space-y-3">
            {recentAlerts.length > 0 ? (
              recentAlerts.map((alert) => (
                <div
                  key={alert._id}
                  className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={alert.severity} size="sm" />
                      <span className="font-bold text-white text-xs">{alert.machineId}</span>
                      <span className="text-xs font-medium text-slate-200">{alert.title}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300">{alert.reason}</p>

                  {/* Contributing Factors Pills */}
                  {alert.contributingFactors && alert.contributingFactors.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {alert.contributingFactors.map((f, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded text-[10px] bg-slate-800 border border-slate-700 text-slate-300 font-mono"
                        >
                          {f.feature}: {f.value} ({f.severity})
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Quick Acknowledge Action */}
                  <div className="flex justify-end pt-1">
                    {alert.status === 'Open' && (
                      <button
                        onClick={() => handleAcknowledgeAlert(alert._id)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-colors"
                      >
                        <Check className="w-3 h-3 text-cyan-400" />
                        <span>Acknowledge</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                No active alerts in current operational shift. Fleet status nominal.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
