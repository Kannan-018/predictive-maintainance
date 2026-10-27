import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Clock,
  CheckCircle,
  HelpCircle,
  Activity,
  Layers,
  Sparkles,
} from 'lucide-react';
import api from '../api/axiosClient';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';

const Predictions = () => {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterAnomaly, setFilterAnomaly] = useState('ALL');
  const [expandedId, setExpandedId] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);

  const fetchPredictions = async () => {
    try {
      let url = '/analytics/predictions?limit=50';
      if (filterAnomaly === 'ANOMALY') url += '&isAnomaly=true';
      if (filterAnomaly === 'NORMAL') url += '&isAnomaly=false';

      const res = await api.get(url);
      setPredictions(res.data.data || []);

      const infoRes = await api.get('/analytics/model-info');
      setModelInfo(infoRes.data.modelInfo);
    } catch (e) {
      console.error('Failed to fetch predictions:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPredictions();
  }, [filterAnomaly]);

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BrainCircuit className="w-6 h-6 text-cyan-400" />
            Machine Learning Predictions & Explainability
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Isolation Forest anomaly detection, Degradation RUL forecasting & multi-sensor root cause attribution
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-900 border border-slate-800 text-xs">
          {['ALL', 'ANOMALY', 'NORMAL'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterAnomaly(tab)}
              className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                filterAnomaly === tab ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab === 'ANOMALY' ? 'Anomalies Only' : tab === 'NORMAL' ? 'Nominal Only' : 'All Predictions'}
            </button>
          ))}
        </div>
      </div>

      {/* Model Transparency Banner */}
      <div className="glass-panel p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-white">Academic Baseline Model Architecture</div>
            <p className="text-slate-400 text-[11px]">
              Trained on calibrated synthetic industrial operations simulating rotating physical plant machinery.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-300">
          <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
            Anomaly: Isolation Forest
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
            RUL: Random Forest Regressor
          </span>
        </div>
      </div>

      {/* Predictions List */}
      {loading ? (
        <LoadingSpinner text="Computing predictive condition inferences..." />
      ) : predictions.length > 0 ? (
        <div className="space-y-3">
          {predictions.map((p) => {
            const isExpanded = expandedId === p._id;
            return (
              <div
                key={p._id}
                className="glass-panel rounded-xl border border-slate-800/90 hover:border-slate-700 transition-all overflow-hidden"
              >
                {/* Main Row */}
                <div
                  onClick={() => toggleExpand(p._id)}
                  className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950/80 px-2 py-1 rounded border border-cyan-800">
                      {p.machineId}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={p.isAnomaly ? 'Anomaly' : 'Normal'} size="sm" />
                        <StatusBadge status={p.statusCategory} size="sm" />
                        <span className="text-xs text-slate-400 font-mono hidden sm:inline">
                          {new Date(p.timestamp).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 text-xs font-mono self-stretch md:self-auto justify-between md:justify-end">
                    {/* Anomaly Score Bar */}
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-sans">Anomaly Score</span>
                      <span className={`font-bold ${p.anomalyScore >= 0.55 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {(p.anomalyScore * 100).toFixed(1)}%
                      </span>
                    </div>

                    {/* RUL */}
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-sans">Estimated RUL</span>
                      <span className="font-bold text-white">
                        {p.rulHours}h ({p.rulDays}d)
                      </span>
                    </div>

                    {/* Confidence */}
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-sans">Confidence</span>
                      <span className="font-bold text-slate-300">
                        {((p.confidence || 0.9) * 100).toFixed(0)}%
                      </span>
                    </div>

                    <div className="p-1 rounded bg-slate-800 text-slate-400">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {/* Expandable Explainability Drawer */}
                {isExpanded && (
                  <div className="p-5 bg-slate-950/70 border-t border-slate-800/80 space-y-4 text-xs">
                    <div>
                      <h4 className="font-bold uppercase tracking-wider text-slate-300 text-[11px] mb-2 flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-cyan-400" />
                        Explainable Contributing Sensor Factors
                      </h4>
                      {p.contributingFactors && p.contributingFactors.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {p.contributingFactors.map((factor, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-white capitalize font-mono">{factor.feature}</span>
                                <StatusBadge status={factor.severity} size="sm" />
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                                <span>Observed: {factor.value}</span>
                                <span>Baseline Mean: {factor.baseline_mean}</span>
                                <span>Z-Score: +{factor.deviation_score}σ</span>
                              </div>
                              <p className="text-[11px] text-slate-300 pt-1 border-t border-slate-800">
                                {factor.explanation}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-slate-500 text-xs">
                          All sensor parameters remain within the nominal 2-sigma operating envelope.
                        </p>
                      )}
                    </div>

                    {/* Recommended Maintenance Action */}
                    <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-800/40 text-xs">
                      <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block mb-1">
                        Recommended Maintenance Action:
                      </span>
                      <p className="text-slate-200">{p.recommendedAction}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-12 text-center glass-panel rounded-xl border border-slate-800">
          <BrainCircuit className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No predictions recorded</h3>
          <p className="text-xs text-slate-400 mt-1">Submit sensor readings to trigger model inferences.</p>
        </div>
      )}
    </div>
  );
};

export default Predictions;
