import { Link } from 'react-router-dom';

export default function SubscriptionCancel() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8 max-w-md text-center">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">Payment cancelled</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6">No charges were made. You can upgrade to Premium anytime.</p>
        <Link
          to="/ask"
          className="inline-block px-6 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
        >
          Back to Ask Question
        </Link>
      </div>
    </div>
  );
}
