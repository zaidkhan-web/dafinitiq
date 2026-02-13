import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { Sparkles, CreditCard } from 'lucide-react';
import { qaApi } from '../api/qa';
import { stripeApi } from '../api/stripe';

const EXAMPLE_QUESTIONS = [
  'Why are sales down this month?',
  'Which marketing channel performs best?',
  'What are my biggest expenses?',
];

export default function AskQuestion() {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [usage, setUsage] = useState(null);
  const resultRef = useRef(null);

  useEffect(() => {
    qaApi
      .getHistory()
      .then((res) => setHistory(res.data || []))
      .catch(() => setHistory([]));
  }, [result]);

  useEffect(() => {
    qaApi
      .getUsage()
      .then((res) => setUsage(res.usage))
      .catch(() => setUsage(null));
  }, [result]);

  const limitReached = usage?.subscriptionTier === 'free' && usage?.remaining === 0;
  const [upgradeLoading, setUpgradeLoading] = useState(false);

  const handleUpgrade = async () => {
    setUpgradeLoading(true);
    try {
      const { url } = await stripeApi.createCheckoutSession();
      if (url) window.location.href = url;
    } catch (err) {
      setError(err.message || 'Failed to start checkout');
    } finally {
      setUpgradeLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setError('');
    setResult(null);
    setLoading(true);
    const q = question.trim();
    setResult({ question: q, answer: '', streaming: true });
    setQuestion('');
    resultRef.current?.scrollIntoView({ behavior: 'smooth' });
    try {
      await qaApi.askStream(q, (chunk) => {
        setResult((prev) => ({ ...prev, answer: (prev?.answer || '') + chunk, streaming: true }));
      });
      setResult((prev) => prev && { ...prev, streaming: false });
    } catch (err) {
      const msg = err?.message || 'Failed to get answer';
      setError(msg);
      setResult(null);
      console.error('QA error:', msg, err);
    } finally {
      setLoading(false);
      setResult((prev) => prev && { ...prev, streaming: false });
    }
  };

  return (
    <div className="min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">Ask Your Business Co-Pilot</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1 text-sm sm:text-base">
            Ask questions in plain language. Our AI analyzes your business data and provides clear
            answers.
          </p>
        </div>
        {usage && (
          <div
            className={`shrink-0 px-4 py-2 rounded-lg text-sm font-medium ${
              usage.subscriptionTier === 'premium'
                ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {usage.subscriptionTier === 'premium' ? (
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Premium · Unlimited
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span>{usage.usedThisMonth}/{usage.limit} prompts</span>
                <button
                  onClick={handleUpgrade}
                  disabled={upgradeLoading}
                  className="px-2 py-1 rounded bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-500 disabled:opacity-50"
                >
                  {upgradeLoading ? '...' : 'Upgrade'}
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {limitReached && (
        <div className="mb-6 p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span>
            <strong>Free plan limit reached.</strong> You have used {usage?.limit ?? 10} prompts this month. Upgrade to
            Premium for unlimited questions.
          </span>
          <button
            onClick={handleUpgrade}
            disabled={upgradeLoading}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-500 disabled:opacity-50"
          >
            <CreditCard className="w-4 h-4" />
            {upgradeLoading ? 'Redirecting...' : 'Upgrade to Premium — $9.99'}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mb-8">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Why are sales down this month?"
            disabled={loading || limitReached}
            className="flex-1 min-w-0 px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:bg-slate-50 dark:disabled:bg-slate-800 disabled:cursor-not-allowed text-base"
          />
          <button
            type="submit"
            disabled={loading || limitReached}
            className="shrink-0 px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
          >
            {loading ? 'Generating...' : 'Ask'}
          </button>
        </div>
        {error && (
          <div className="mt-4 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
            {error}
          </div>
        )}
      </form>

      <div className="mb-6">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Example questions:</p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuestion(q)}
              className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 text-sm transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {result && (
        <div ref={resultRef} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6 shadow-sm mb-8 overflow-x-auto">
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Your question:</p>
          <p className="font-medium text-slate-900 dark:text-slate-100 mb-4">{result.question}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Answer{result.streaming ? ' (generating...)' : ''}:
          </p>
          <div className="prose prose-slate dark:prose-invert max-w-none prose-headings:text-slate-900 dark:prose-headings:text-slate-100 prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-strong:text-slate-900 dark:prose-strong:text-slate-100 prose-ul:text-slate-700 dark:prose-ul:text-slate-300 prose-li:marker:text-slate-500 dark:prose-li:marker:text-slate-400">
            <ReactMarkdown
              components={{
                h1: ({ children }) => <h1 className="text-xl font-bold mt-4 mb-2 text-slate-900 dark:text-slate-100">{children}</h1>,
                h2: ({ children }) => <h2 className="text-lg font-semibold mt-6 mb-2 text-slate-900 dark:text-slate-100">{children}</h2>,
                h3: ({ children }) => <h3 className="text-base font-medium mt-4 mb-2 text-slate-900 dark:text-slate-100">{children}</h3>,
                p: ({ children }) => <p className="mb-3 leading-relaxed text-slate-700 dark:text-slate-300">{children}</p>,
                ul: ({ children }) => <ul className="list-disc pl-6 mb-3 space-y-1">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal pl-6 mb-3 space-y-1">{children}</ol>,
                li: ({ children }) => <li className="leading-relaxed text-slate-700 dark:text-slate-300">{children}</li>,
                strong: ({ children }) => <strong className="font-semibold text-slate-900 dark:text-slate-100">{children}</strong>,
                code: ({ children }) => <code className="bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-sm text-slate-900 dark:text-slate-100">{children}</code>,
                blockquote: ({ children }) => <blockquote className="border-l-4 border-slate-300 dark:border-slate-600 pl-4 italic text-slate-600 dark:text-slate-400">{children}</blockquote>,
              }}
            >
              {result.answer || (result.streaming ? '▌' : '')}
            </ReactMarkdown>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Recent Questions</h2>
          <div className="space-y-3">
            {history.slice(0, 10).map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => {
                  setResult({ question: item.question, answer: item.answer || '' });
                  setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
                }}
                className="w-full text-left bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-4 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/20 transition-colors cursor-pointer"
              >
                <p className="font-medium text-slate-900 dark:text-slate-100">{item.question}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                  {(item.answer || '').replace(/\*\*|###|`/g, '').trim().slice(0, 120)}
                  {(item.answer || '').length > 120 ? '...' : ''}
                </p>
                <span className="text-xs text-emerald-600 mt-2 block">Click to view full answer</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
