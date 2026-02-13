import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { recommendationsApi } from '../api/recommendations';

const PRIORITY_STYLES = {
  high: { bg: 'bg-red-50', text: 'text-red-800' },
  medium: { bg: 'bg-amber-50', text: 'text-amber-800' },
  low: { bg: 'bg-slate-50', text: 'text-slate-700' },
};

export default function Recommendations() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadRecommendations = () => {
    setLoading(true);
    recommendationsApi
      .getAll()
      .then((res) => setRecommendations(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRecommendations();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const res = await recommendationsApi.generate();
      setRecommendations((prev) => [...(res.data || []), ...prev]);
    } catch (err) {
      setError(err.message || 'Failed to generate recommendations');
    } finally {
      setGenerating(false);
    }
  };

  const adopt = async (id) => {
    try {
      await recommendationsApi.adopt(id);
      setRecommendations((prev) => prev.map((r) => (r._id === id ? { ...r, isAdopted: true } : r)));
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600" />
      </div>
    );
  }

  const unadopted = recommendations.filter((r) => !r.isAdopted);
  const adopted = recommendations.filter((r) => r.isAdopted);

  return (
    <div className="min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Actionable Recommendations</h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            Concrete next steps based on your business data. Each recommendation includes a short
            explanation of why it&apos;s suggested.
          </p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50 transition-colors touch-manipulation"
        >
          <Sparkles className="w-4 h-4" />
          {generating ? 'Generating...' : 'Generate Recommendations'}
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {recommendations.length === 0 ? (
        <div className="bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-12 text-center text-slate-600 dark:text-slate-400">
          <p className="text-lg">No recommendations yet.</p>
          <p className="mt-2 text-sm mb-4">Click &quot;Generate Recommendations&quot; to get AI-powered next steps from your data.</p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Generating...' : 'Generate Recommendations'}
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {unadopted.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Pending</h2>
              <div className="space-y-4">
                {unadopted.map((rec) => {
                  const style = PRIORITY_STYLES[rec.priority] || PRIORITY_STYLES.medium;
                  return (
                    <div
                      key={rec._id}
                      className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div className="min-w-0">
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${style.bg} ${style.text}`}
                          >
                            {rec.priority}
                          </span>
                          <span className="ml-2 text-xs text-slate-500 dark:text-slate-400 capitalize">
                            {rec.actionType}
                          </span>
                          <h3 className="font-semibold text-slate-900 dark:text-slate-100 mt-2">{rec.title}</h3>
                          <p className="text-slate-600 dark:text-slate-300 mt-1">{rec.description}</p>
                          {rec.reason && (
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 italic">&quot;{rec.reason}&quot;</p>
                          )}
                        </div>
                        <button
                          onClick={() => adopt(rec._id)}
                          className="shrink-0 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium touch-manipulation"
                        >
                          I&apos;ll do this
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {adopted.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Completed</h2>
              <div className="space-y-4">
                {adopted.map((rec) => (
                  <div
                    key={rec._id}
                    className="bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 opacity-80"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-emerald-600 text-sm font-medium">✓ Adopted</span>
                    </div>
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">{rec.title}</h3>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{rec.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
