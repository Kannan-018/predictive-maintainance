import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  Filter,
  Calendar,
  Activity,
  HardDrive,
  AlertTriangle,
  BrainCircuit,
} from 'lucide-react';
import api from '../api/axiosClient';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';

const Reports = () => {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [machines, setMachines] = useState([]);
  const [selectedMachine, setSelectedMachine] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [exporting, setExporting] = useState(false);

  const fetchMachines = async () => {
    try {
      const res = await api.get('/machines');
      setMachines(res.data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      let url = '/reports/summary?';
      const params = [];
      if (selectedMachine) params.push(`machineId=${selectedMachine}`);
      if (startDate) params.push(`startDate=${startDate}`);
      if (endDate) params.push(`endDate=${endDate}`);
      url += params.join('&');

      const res = await api.get(url);
      setReportData(res.data.data);
    } catch (e) {
      console.error('Failed to generate report:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMachines();
    fetchReport();
  }, []);

  const handleExportCSV = async (type) => {
    setExporting(true);
    try {
      let url = `/reports/export-csv?type=${type}`;
      if (selectedMachine) url += `&machineId=${selectedMachine}`;
      if (startDate) url += `&startDate=${startDate}`;
      if (endDate) url += `&endDate=${endDate}`;

      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `${type}_report_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Failed to export CSV: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const summary = reportData?.summary || {};
  const machineList = reportData?.machines || [];
  const recentAlerts = reportData?.recentAlerts || [];
  const recentPredictions = reportData?.recentPredictions || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <FileSpreadsheet className="w-6 h-6 text-cyan-400" />
            Maintenance & Telemetry Reports
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Aggregated health evaluations, incident logs, and CSV report export
          </p>
        </div>

        {/* CSV Export Action Group */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleExportCSV('sensor-data')}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Sensor CSV</span>
          </button>
          <button
            onClick={() => handleExportCSV('alerts')}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Alerts CSV</span>
          </button>
          <button
            onClick={() => handleExportCSV('predictions')}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Predictions CSV</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-panel p-4 rounded-xl border border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block text-slate-400 font-medium mb-1">Target Machine</label>
          <select
            value={selectedMachine}
            onChange={(e) => setSelectedMachine(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="">All Fleet Machines</option>
            {machines.map((m) => (
              <option key={m.machineId} value={m.machineId}>
                {m.machineId} - {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-slate-400 font-medium mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div>
          <label className="block text-slate-400 font-medium mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-end">
          <button
            onClick={fetchReport}
            className="w-full py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Apply Filters</span>
          </button>
        </div>
      </div>

      {/* KPI Overview in Selected Window */}
      {loading ? (
        <LoadingSpinner text="Compiling aggregated report metrics..." />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Total Sensor Readings</span>
              <span className="text-2xl font-extrabold text-white font-mono mt-1 block">
                {summary.totalReadings || 0}
              </span>
            </div>
            <div className="glass-panel p-4 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Predictions Evaluated</span>
              <span className="text-2xl font-extrabold text-white font-mono mt-1 block">
                {summary.totalPredictions || 0}
              </span>
            </div>
            <div className="glass-panel p-4 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Anomalous Inferences</span>
              <span className="text-2xl font-extrabold text-rose-400 font-mono mt-1 block">
                {summary.anomalyPredictions || 0} ({summary.anomalyRate || 0}%)
              </span>
            </div>
            <div className="glass-panel p-4 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Incident Alerts Generated</span>
              <span className="text-2xl font-extrabold text-amber-400 font-mono mt-1 block">
                {summary.totalAlerts || 0}
              </span>
            </div>
          </div>

          {/* Machine Inventory Condition Summary */}
          <div className="glass-panel rounded-xl border border-slate-800 p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-cyan-400" />
              Machine Asset Operational Health Summary
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Machine ID</th>
                    <th className="py-2.5 px-3">Name</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Location</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Health Index</th>
                    <th className="py-2.5 px-3">RUL (Hours)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 font-mono">
                  {machineList.map((m) => (
                    <tr key={m.machineId} className="hover:bg-slate-800/40">
                      <td className="py-2 px-3 font-bold text-cyan-400">{m.machineId}</td>
                      <td className="py-2 px-3 text-slate-200 font-sans">{m.name}</td>
                      <td className="py-2 px-3 text-slate-400 font-sans">{m.type}</td>
                      <td className="py-2 px-3 text-slate-400 font-sans">{m.location}</td>
                      <td className="py-2 px-3 font-sans">
                        <StatusBadge status={m.status} size="sm" />
                      </td>
                      <td className="py-2 px-3 text-white font-bold">{m.healthIndex?.toFixed(1) || 100}%</td>
                      <td className="py-2 px-3 text-cyan-400 font-bold">{m.currentRulHours || 0}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
