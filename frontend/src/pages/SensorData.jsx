import React, { useState, useEffect } from 'react';
import {
  Activity,
  Upload,
  Download,
  Plus,
  Search,
  CheckCircle,
  AlertCircle,
  FileSpreadsheet,
  Zap,
} from 'lucide-react';
import api from '../api/axiosClient';
import LoadingSpinner from '../components/common/LoadingSpinner';

const SensorData = () => {
  const [machines, setMachines] = useState([]);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedMachine, setSelectedMachine] = useState('');
  const [activeTab, setActiveTab] = useState('history'); // 'history' | 'manual' | 'upload'

  // Manual Reading Form
  const [formData, setFormData] = useState({
    machineId: '',
    temperature: 58.0,
    vibration: 2.2,
    pressure: 5.2,
    voltage: 400.0,
    current: 18.0,
    rotational_speed: 1500,
    operating_hours: 1250,
  });
  const [submittingManual, setSubmittingManual] = useState(false);
  const [manualResult, setManualResult] = useState(null);

  // CSV Upload
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState(null);

  const fetchMachines = async () => {
    try {
      const res = await api.get('/machines');
      setMachines(res.data.data || []);
      if (res.data.data?.length > 0 && !formData.machineId) {
        setFormData((prev) => ({ ...prev, machineId: res.data.data[0].machineId }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchReadings = async () => {
    setLoading(true);
    try {
      let url = `/sensor-data?page=${page}&limit=25`;
      if (selectedMachine) url += `&machineId=${selectedMachine}`;
      const res = await api.get(url);
      setReadings(res.data.data || []);
      setTotalPages(res.data.pages || 1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMachines();
  }, []);

  useEffect(() => {
    fetchReadings();
  }, [page, selectedMachine]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setSubmittingManual(true);
    setManualResult(null);
    try {
      const res = await api.post('/sensor-data', formData);
      setManualResult(res.data.data);
      fetchReadings();
    } catch (err) {
      alert(err.response?.data?.message || 'Error recording sensor telemetry');
    } finally {
      setSubmittingManual(false);
    }
  };

  const handleCsvUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    const data = new FormData();
    data.append('file', file);

    setUploading(true);
    setUploadMessage(null);
    try {
      const res = await api.post('/sensor-data/upload-csv', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadMessage({ type: 'success', text: res.data.message });
      setFile(null);
      fetchReadings();
    } catch (err) {
      setUploadMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to upload CSV file.',
      });
    } finally {
      setUploading(false);
    }
  };

  const downloadSampleCsv = () => {
    const csvContent =
      'machine_id,temperature,vibration,pressure,voltage,current,rotational_speed,operating_hours\n' +
      'CNC-MILL-01,58.5,2.1,5.2,400.5,17.8,1500,1280\n' +
      'TURB-GEN-04,78.2,4.9,4.5,392.0,25.1,1445,4650\n' +
      'HYDR-PUMP-02,94.0,7.8,3.2,371.0,33.0,1315,5700\n' +
      'ROBOT-ARM-03,53.5,1.7,5.1,399.0,15.9,1490,1490\n' +
      'COMPR-IND-05,74.5,4.6,4.1,387.0,28.2,1430,4950\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'telemetry_sample_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-cyan-400" />
            Sensor Telemetry Ingestion & History
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manual data entry, batch CSV file upload & full chronological sensor log
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-900 border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-md font-medium transition-all ${
              activeTab === 'history' ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Telemetry History
          </button>
          <button
            onClick={() => setActiveTab('manual')}
            className={`px-3 py-1.5 rounded-md font-medium transition-all ${
              activeTab === 'manual' ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Manual Entry
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`px-3 py-1.5 rounded-md font-medium transition-all ${
              activeTab === 'upload' ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Upload CSV
          </button>
        </div>
      </div>

      {/* TAB 1: TELEMETRY HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {/* Machine Filter */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-400">Filter Machine:</label>
              <select
                value={selectedMachine}
                onChange={(e) => {
                  setSelectedMachine(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="">All Machines (Fleet)</option>
                {machines.map((m) => (
                  <option key={m.machineId} value={m.machineId}>
                    {m.type || 'Uncategorized'} - {m.machineId} - {m.name}
                  </option>
                ))}
              </select>
            </div>

            <span className="text-xs text-slate-400 font-mono">
              Page {page} of {totalPages}
            </span>
          </div>

          {/* Table */}
          <div className="glass-panel rounded-xl border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Machine ID</th>
                    <th className="py-3 px-4">Temp (°C)</th>
                    <th className="py-3 px-4">Vibration (mm/s)</th>
                    <th className="py-3 px-4">Pressure (bar)</th>
                    <th className="py-3 px-4">Voltage (V)</th>
                    <th className="py-3 px-4">Current (A)</th>
                    <th className="py-3 px-4">RPM</th>
                    <th className="py-3 px-4">Op Hours</th>
                    <th className="py-3 px-4">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 font-mono">
                  {loading ? (
                    <tr>
                      <td colSpan="10" className="py-8 text-center text-slate-500 font-sans">
                        <LoadingSpinner size="sm" text="Fetching sensor telemetry..." />
                      </td>
                    </tr>
                  ) : readings.length > 0 ? (
                    readings.map((r) => (
                      <tr key={r._id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-2.5 px-4 text-slate-400">
                          {new Date(r.timestamp).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 font-bold text-cyan-400">{r.machineId}</td>
                        <td className={`py-2.5 px-4 ${r.temperature > 85 ? 'text-rose-400 font-bold' : 'text-slate-200'}`}>
                          {r.temperature?.toFixed(1)}
                        </td>
                        <td className={`py-2.5 px-4 ${r.vibration > 4.5 ? 'text-rose-400 font-bold' : 'text-slate-200'}`}>
                          {r.vibration?.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-4 text-slate-200">{r.pressure?.toFixed(2)}</td>
                        <td className="py-2.5 px-4 text-slate-200">{r.voltage?.toFixed(1)}</td>
                        <td className={`py-2.5 px-4 ${r.current > 26 ? 'text-amber-400 font-bold' : 'text-slate-200'}`}>
                          {r.current?.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-4 text-slate-200">{r.rotational_speed}</td>
                        <td className="py-2.5 px-4 text-slate-400">{r.operating_hours}</td>
                        <td className="py-2.5 px-4 text-slate-500 text-[10px] font-sans uppercase">
                          {r.source}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="10" className="py-8 text-center text-slate-500 font-sans">
                        No sensor records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-3 bg-slate-900/60 border-t border-slate-800 flex items-center justify-between text-xs">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition-colors"
              >
                Previous
              </button>
              <span className="text-slate-400">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MANUAL SENSOR READING FORM */}
      {activeTab === 'manual' && (
        <div className="max-w-2xl mx-auto glass-panel p-6 rounded-2xl border border-slate-800 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-cyan-400" />
              Feed Manual Sensor Reading
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Submit sensor reading to trigger immediate ML anomaly detection & RUL calculation.
            </p>
          </div>

          <form onSubmit={handleManualSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Target Machine Asset</label>
              <select
                required
                value={formData.machineId}
                onChange={(e) => setFormData({ ...formData, machineId: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="">Select Machine...</option>
                {machines.map((m) => (
                  <option key={m.machineId} value={m.machineId}>
                    {m.type || 'Uncategorized'} - {m.machineId} - {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Temperature (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={formData.temperature}
                  onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                />
                <span className="text-[10px] text-slate-500">Nominal: 58°C | Critical: &gt;90°C</span>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Vibration Velocity (mm/s)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.vibration}
                  onChange={(e) => setFormData({ ...formData, vibration: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                />
                <span className="text-[10px] text-slate-500">Nominal: 2.2 mm/s | Critical: &gt;7.0 mm/s</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Discharge Pressure (bar)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={formData.pressure}
                  onChange={(e) => setFormData({ ...formData, pressure: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                />
                <span className="text-[10px] text-slate-500">Nominal: 5.2 bar</span>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Line Voltage (V)</label>
                <input
                  type="number"
                  step="1"
                  required
                  value={formData.voltage}
                  onChange={(e) => setFormData({ ...formData, voltage: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                />
                <span className="text-[10px] text-slate-500">Nominal: 400 V</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Current (A)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={formData.current}
                  onChange={(e) => setFormData({ ...formData, current: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Rotational Speed (RPM)</label>
                <input
                  type="number"
                  required
                  value={formData.rotational_speed}
                  onChange={(e) => setFormData({ ...formData, rotational_speed: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Operating Hours</label>
                <input
                  type="number"
                  required
                  value={formData.operating_hours}
                  onChange={(e) => setFormData({ ...formData, operating_hours: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingManual}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs rounded-lg shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submittingManual ? 'Processing & Evaluating Model...' : 'Submit & Compute Diagnostics'}
            </button>
          </form>

          {/* Result Card */}
          {manualResult && (
            <div className="p-4 rounded-xl bg-slate-900 border border-cyan-500/40 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Diagnostic Output:</span>
                <span
                  className={`px-2 py-0.5 rounded font-bold ${
                    manualResult.prediction.isAnomaly
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  }`}
                >
                  {manualResult.prediction.anomalyStatus}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-slate-300 font-mono">
                <div>Anomaly Score: {(manualResult.prediction.anomalyScore * 100).toFixed(1)}%</div>
                <div>Estimated RUL: {manualResult.prediction.rulHours} hrs</div>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                {manualResult.prediction.recommendedAction}
              </p>
              {manualResult.triggeredAlert && (
                <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px]">
                  ⚠️ Alert automatically generated: {manualResult.triggeredAlert.title}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CSV BATCH UPLOAD */}
      {activeTab === 'upload' && (
        <div className="max-w-2xl mx-auto glass-panel p-6 rounded-2xl border border-slate-800 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
                Batch CSV Telemetry Ingestion
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Bulk upload time-series readings for automatic database synchronization & analysis.
              </p>
            </div>

            <button
              onClick={downloadSampleCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-cyan-400 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sample CSV</span>
            </button>
          </div>

          {uploadMessage && (
            <div
              className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                uploadMessage.type === 'success'
                  ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
              }`}
            >
              {uploadMessage.type === 'success' ? (
                <CheckCircle className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{uploadMessage.text}</span>
            </div>
          )}

          <form onSubmit={handleCsvUpload} className="space-y-4">
            <div className="border-2 border-dashed border-slate-700 hover:border-cyan-500 rounded-xl p-8 text-center transition-colors cursor-pointer bg-slate-900/40">
              <input
                type="file"
                accept=".csv"
                id="csvInput"
                className="hidden"
                onChange={(e) => setFile(e.target.files[0] || null)}
              />
              <label htmlFor="csvInput" className="cursor-pointer space-y-2 block">
                <Upload className="w-10 h-10 text-slate-500 hover:text-cyan-400 mx-auto transition-colors" />
                <div className="text-xs font-semibold text-slate-200">
                  {file ? file.name : 'Click to select or drag CSV telemetry file'}
                </div>
                <p className="text-[11px] text-slate-500">
                  Required columns: machine_id, temperature, vibration, pressure, voltage, current, rotational_speed, operating_hours
                </p>
              </label>
            </div>

            <button
              type="submit"
              disabled={uploading || !file}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs rounded-lg shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {uploading ? 'Parsing & Ingesting Telemetry...' : 'Upload & Process Batch'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default SensorData;
