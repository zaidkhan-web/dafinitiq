import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { stripeApi } from '../api/stripe';

export default function Upgrade() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUpgrade = async () => {
    setLoading(true);
    setError('');
    try {
      const { url } = await stripeApi.createCheckoutSession();
      if (url) window.location.href = url;
    } catch (err) {
      setError(err.message || 'Failed to start checkout');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-w-0 w-full flex flex-col items-center justify-center py-8 sm:py-12 px-4">
      <div className="w-full max-w-lg mx-auto text-center">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Upgrade to Premium</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm sm:text-base">
          Upgrade to Premium to access Insights and Recommendations. Get AI-powered analysis, actionable
          recommendations, and unlimited prompts.
        </p>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm text-left">
            {error}
          </div>
        )}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6 shadow-sm mb-6 text-left">
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 text-center">Premium includes:</h2>
          <ul className="space-y-2 text-slate-600 dark:text-slate-300 text-sm sm:text-base">
            <li className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
              Unlimited AI prompts
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
              Automated insights from your business data
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
              Actionable recommendations
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
              Full access to all features
            </li>
          </ul>
          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700 text-center">
            <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">
              $9.99 <span className="text-sm sm:text-base font-normal text-slate-500 dark:text-slate-400">one-time</span>
            </p>
            <button
              onClick={handleUpgrade}
              disabled={loading}
              className="w-full sm:w-auto px-6 sm:px-8 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50 transition-colors touch-manipulation"
            >
              {loading ? 'Redirecting to checkout...' : 'Upgrade to Premium'}
            </button>
          </div>
        </div>

        <Link to="/" className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 inline-block">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
