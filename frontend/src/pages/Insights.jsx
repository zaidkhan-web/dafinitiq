import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { insightsApi } from '../api/insights';

const TYPE_STYLES = {
  anomaly: {
    bg: 'bg-red-50 dark:bg-red-900/30',
    border: 'border-red-200 dark:border-red-800/60',
    text: 'text-red-800 dark:text-red-300',
    label: 'Anomaly',
  },
  trend: {
    bg: 'bg-blue-50 dark:bg-blue-900/30',
    border: 'border-blue-200 dark:border-blue-800/60',
    text: 'text-blue-800 dark:text-blue-300',
    label: 'Trend',
  },
  opportunity: {
    bg: 'bg-emerald-50 dark:bg-emerald-900/30',
    border: 'border-emerald-200 dark:border-emerald-800/60',
    text: 'text-emerald-800 dark:text-emerald-300',
    label: 'Opportunity',
  },
  warning: {
    bg: 'bg-amber-50 dark:bg-amber-900/30',
    border: 'border-amber-200 dark:border-amber-800/60',
    text: 'text-amber-800 dark:text-amber-300',
    label: 'Warning',
  },
};

export default function Insights() {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadInsights = () => {
    setLoading(true);
    insightsApi
      .getAll()
      .then((res) => setInsights(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInsights();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const res = await insightsApi.generate();
      setInsights((prev) => [...(res.data || []), ...prev]);
    } catch (err) {
      setError(err.message || 'Failed to generate insights');
    } finally {
      setGenerating(false);
    }
  };

  const markRead = async (id) => {
    try {
      await insightsApi.markAsRead(id);
      setInsights((prev) => prev.map((i) => (i._id === id ? { ...i, isRead: true } : i)));
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Automated Insights</h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            AI-powered analysis of your business data. Anomalies, trends, and opportunities—explained in
            plain language.
          </p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50 transition-colors touch-manipulation"
        >
          <Sparkles className="w-4 h-4" />
          {generating ? 'Generating...' : 'Generate Insights'}
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {insights.length === 0 ? (
        <div className="bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-12 text-center text-slate-600 dark:text-slate-400">
          <p className="text-lg">No insights yet.</p>
          <p className="mt-2 text-sm mb-4">Click &quot;Generate Insights&quot; to analyze your business data with AI.</p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Generating...' : 'Generate Insights'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {insights.map((insight) => {
            const style = TYPE_STYLES[insight.type] || TYPE_STYLES.trend;
            return (
              <div
                key={insight._id}
                className={`rounded-xl border p-6 ${style.bg} ${style.border} ${
                  !insight.isRead ? 'ring-1 ring-emerald-200 dark:ring-emerald-700' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${style.text} ${style.bg}`}
                      >
                        {style.label}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">{insight.category}</span>
                      {!insight.isRead && (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">New</span>
                      )}
                    </div>
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">{insight.title}</h3>
                    <p className="text-slate-600 dark:text-slate-300 mt-2">{insight.description}</p>
                  </div>
                  {!insight.isRead && (
                    <button
                      onClick={() => markRead(insight._id)}
                      className="shrink-0 text-sm text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 py-2 touch-manipulation"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
