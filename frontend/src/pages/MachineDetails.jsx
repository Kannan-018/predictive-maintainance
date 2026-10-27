import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  HardDrive,
  Activity,
  AlertTriangle,
  Clock,
  ArrowLeft,
  Thermometer,
  Gauge,
  Zap,
  RotateCw,
  Cpu,
  CheckCircle,
  Play,
  FileSpreadsheet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../api/axiosClient';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';

const MachineDetails = () => {
  const { machineId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagOutput, setDiagOutput] = useState(null);

  const fetchDetails = async () => {
    try {
      const res = await api.get(`/machines/${machineId}`);
      setData(res.data.data);
    } catch (err) {
      console.error('Failed to load machine details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [machineId]);

  const handleRunDiagnostic = async () => {
    setDiagnosing(true);
    setDiagOutput(null);
    try {
      const res = await api.post('/analytics/diagnose', { machineId });
      setDiagOutput(res.data.data.prediction);
      fetchDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Diagnostic failed.');
    } finally {
      setDiagnosing(false);
    }
  };

  const handleResolveAlert = async (alertId) => {
    try {
      await api.put(`/alerts/${alertId}/status`, {
        status: 'Resolved',
        resolutionNotes: 'Verified nominal parameters through machine details dashboard.',
      });
      fetchDetails();
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  if (loading) {
    return <LoadingSpinner text={`Interrogating Machine ${machineId}...`} />;
  }

  if (!data?.machine) {
    return (
      <div className="p-12 text-center glass-panel rounded-xl border border-slate-800">
        <h2 className="text-base font-bold text-white">Machine Not Found</h2>
        <p className="text-xs text-slate-400 mt-1">Unable to locate machine asset {machineId}.</p>
        <Link to="/machines" className="mt-4 inline-flex items-center gap-2 text-xs text-cyan-400 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Return to Machines
        </Link>
      </div>
    );
  }

  const { machine, latestSensorData, latestPrediction, activeAlerts = [], recentReadings = [] } = data;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            to="/machines"
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white tracking-tight">{machine.name}</h1>
              <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800">
                {machine.machineId}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {machine.type} &bull; {machine.location} &bull; Mfr: {machine.manufacturer}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleRunDiagnostic}
            disabled={diagnosing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs shadow-md transition-all disabled:opacity-50"
          >
            <Play className={`w-3.5 h-3.5 ${diagnosing ? 'animate-spin' : ''}`} />
            <span>{diagnosing ? 'Analyzing...' : 'Run ML Health Diagnostic'}</span>
          </button>
        </div>
      </div>

      {/* Diagnostic banner if recently computed */}
      {diagOutput && (
        <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/40 shadow-lg space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Real-Time ML Diagnostic Output
              </span>
            </div>
            <StatusBadge status={diagOutput.statusCategory} size="sm" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-1">
            <div>
              <span className="text-slate-400 block text-[10px]">Anomaly Score:</span>
              <span className="font-mono font-bold text-rose-400">
                {(diagOutput.anomalyScore * 100).toFixed(1)}% ({diagOutput.anomalyStatus})
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Remaining Useful Life:</span>
              <span className="font-mono font-bold text-cyan-400">
                {diagOutput.rulHours} hrs ({diagOutput.rulDays} days)
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Confidence:</span>
              <span className="font-mono font-bold text-slate-200">
                {(diagOutput.confidence * 100).toFixed(0)}%
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Action Recommended:</span>
              <span className="text-slate-300 font-medium truncate block">
                {diagOutput.recommendedAction}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Machine Key Health Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-xl border border-slate-800 space-y-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Health Status</span>
          <div className="flex items-center justify-between">
            <StatusBadge status={machine.status} size="lg" />
            <span className="font-mono text-xl font-extrabold text-white">
              {machine.healthIndex?.toFixed(1) || 100}%
            </span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full ${
                machine.status === 'critical' ? 'bg-rose-500' : machine.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${machine.healthIndex || 100}%` }}
            />
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Estimated RUL</span>
          <div className="text-2xl font-bold font-mono text-white flex items-center gap-1.5">
            <Clock className="w-5 h-5 text-cyan-400" />
            <span>{machine.currentRulHours || 0} hrs</span>
          </div>
          <p className="text-[11px] text-slate-400 font-mono">
            ≈ {((machine.currentRulHours || 0) / 24).toFixed(1)} operating days
          </p>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Anomaly State</span>
          <div className="text-xl font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-rose-400" />
            <span className="font-mono">
              {latestPrediction ? `${(latestPrediction.anomalyScore * 100).toFixed(1)}%` : 'Nominal'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {latestPrediction?.anomalyStatus === 'ANOMALY' ? 'Deviation Flagged' : 'Within Safety Envelope'}
          </p>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Active Alerts</span>
          <div className="text-2xl font-bold font-mono text-amber-400 flex items-center gap-1.5">
            <AlertTriangle className="w-5 h-5" />
            <span>{activeAlerts.length} Active</span>
          </div>
          <p className="text-[11px] text-slate-400">
            {activeAlerts.filter((a) => a.severity === 'Critical').length} Critical severity
          </p>
        </div>
      </div>

      {/* Latest Live Telemetry Cards */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          Latest Physical Telemetry Snapshot
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 text-xs">
          <div className="glass-panel p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Temperature</span>
            <span className="font-mono font-bold text-white text-base">
              {latestSensorData ? `${latestSensorData.temperature}°C` : '--'}
            </span>
          </div>
          <div className="glass-panel p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Vibration</span>
            <span className="font-mono font-bold text-white text-base">
              {latestSensorData ? `${latestSensorData.vibration} mm/s` : '--'}
            </span>
          </div>
          <div className="glass-panel p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Pressure</span>
            <span className="font-mono font-bold text-white text-base">
              {latestSensorData ? `${latestSensorData.pressure} bar` : '--'}
            </span>
          </div>
          <div className="glass-panel p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Voltage</span>
            <span className="font-mono font-bold text-white text-base">
              {latestSensorData ? `${latestSensorData.voltage} V` : '--'}
            </span>
          </div>
          <div className="glass-panel p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Current</span>
            <span className="font-mono font-bold text-white text-base">
              {latestSensorData ? `${latestSensorData.current} A` : '--'}
            </span>
          </div>
          <div className="glass-panel p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Rotational Speed</span>
            <span className="font-mono font-bold text-white text-base">
              {latestSensorData ? `${latestSensorData.rotational_speed} RPM` : '--'}
            </span>
          </div>
          <div className="glass-panel p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Operating Hours</span>
            <span className="font-mono font-bold text-white text-base">
              {latestSensorData ? `${latestSensorData.operating_hours} hrs` : '--'}
            </span>
          </div>
        </div>
      </div>

      {/* Historical Telemetry Waveform for this Machine */}
      <div className="glass-panel p-5 rounded-xl border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Telemetry Waveform Trend ({machine.machineId})
            </h2>
            <p className="text-xs text-slate-400">Historical trend across temperature, vibration & current</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-rose-400 font-medium">&bull; Temperature</span>
            <span className="text-amber-400 font-medium">&bull; Vibration</span>
            <span className="text-blue-400 font-medium">&bull; Current</span>
          </div>
        </div>

        <div className="h-64 w-full">
          {recentReadings.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={recentReadings} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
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
                />
                <Line type="monotone" dataKey="temperature" stroke="#f43f5e" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="vibration" stroke="#f59e0b" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="current" stroke="#3b82f6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              No historical sensor data recorded for this asset.
            </div>
          )}
        </div>
      </div>

      {/* Active Alerts for this Machine */}
      <div className="glass-panel p-5 rounded-xl border border-slate-800">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          Active Incident Alerts for {machine.machineId}
        </h2>

        {activeAlerts.length > 0 ? (
          <div className="space-y-3">
            {activeAlerts.map((alert) => (
              <div
                key={alert._id}
                className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={alert.severity} size="sm" />
                    <span className="font-bold text-white">{alert.title}</span>
                    <span className="text-slate-400 text-[11px]">
                      {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-300">{alert.reason}</p>
                </div>

                <button
                  onClick={() => handleResolveAlert(alert._id)}
                  className="px-3 py-1.5 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 font-semibold self-start sm:self-auto transition-colors"
                >
                  Resolve Alert
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 text-center text-xs text-slate-500">
            No active alerts currently recorded for this machine.
          </div>
        )}
      </div>
    </div>
  );
};

export default MachineDetails;
