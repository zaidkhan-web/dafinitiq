import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, TrendingDown, Lightbulb, ClipboardList, Sparkles } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const BAR_COLORS = ['#ec4899', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#f97316'];
import { dashboardApi } from '../api/dashboard';
import { stripeApi } from '../api/stripe';
import { useAuth } from '../context/AuthContext';

function StatCard({ title, value, subtext, Icon, href }) {
  const Wrapper = href ? Link : 'div';
  const props = href ? { to: href } : {};
  return (
    <Wrapper
      {...props}
      className={`bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6 hover:shadow-md transition-shadow ${
        href ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{value}</p>
          {subtext && <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{subtext}</p>}
        </div>
        {Icon && (
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
    </Wrapper>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const isFree = (user?.subscriptionTier || user?.tier) !== 'premium';

  const handleUpgrade = async () => {
    setUpgradeLoading(true);
    try {
      const { url } = await stripeApi.createCheckoutSession();
      if (url) window.location.href = url;
    } catch {
      setUpgradeLoading(false);
    }
  };

  useEffect(() => {
    dashboardApi
      .getOverview()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">{error}</div>
    );
  }

  const { summary, counts, chartData } = data;
  const totalRevenue = summary?.sales?.revenue || summary?.finance?.revenue || 0;
  const totalExpenses = summary?.finance?.expenses || 0;
  const monthlyEarnings = chartData?.monthlyEarnings || [];
  const sourceBreakdown = chartData?.sourceBreakdown || [];

  return (
    <div className="min-w-0">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4 sm:mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <StatCard
          title="Total Revenue"
          value={`$${(totalRevenue / 1000).toFixed(1)}k`}
          subtext="From sales & finance"
          Icon={DollarSign}
        />
        <StatCard
          title="Total Expenses"
          value={`$${(totalExpenses / 1000).toFixed(1)}k`}
          subtext="Finance data"
          Icon={TrendingDown}
        />
        <StatCard
          title="Unread Insights"
          value={counts?.unreadInsights ?? 0}
          subtext={`${counts?.insights ?? 0} total insights`}
          Icon={Lightbulb}
          href="/insights"
        />
        <StatCard
          title="Recommendations"
          value={counts?.unadoptedRecommendations ?? 0}
          subtext="Awaiting action"
          Icon={ClipboardList}
          href="/recommendations"
        />
      </div>
      {(monthlyEarnings.length > 0 || sourceBreakdown.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          {sourceBreakdown.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Revenue by Source</h2>
              <div className="h-64 sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sourceBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                      nameKey="name"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {sourceBreakdown.map((entry, index) => (
                        <Cell key={entry.name} fill={entry.color || ['#ec4899', '#3b82f6', '#f59e0b'][index % 3]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => [`$${v.toLocaleString()}`, 'Value']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          {monthlyEarnings.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Earnings</h2>
              <div className="h-64 sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyEarnings} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 12 }}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      formatter={(v) => [`$${v.toLocaleString()}`, 'Earning']}
                      labelFormatter={(l) => `Month: ${l}`}
                    />
                    <Bar dataKey="earning" radius={[4, 4, 0, 0]}>
                      {monthlyEarnings.map((_, i) => (
                        <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            {isFree && (
              <button
                onClick={handleUpgrade}
                disabled={upgradeLoading}
                className="w-full text-left block p-4 rounded-lg bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 hover:from-emerald-100 hover:to-teal-100 dark:hover:from-emerald-900/40 dark:hover:to-teal-900/40 transition-colors disabled:opacity-50"
              >
                <span className="font-medium flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Upgrade to Premium — $9.99
                </span>
                <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">Unlimited AI prompts & full access</p>
              </button>
            )}
            <Link
              to="/ask"
              className="block p-4 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-colors"
            >
              <span className="font-medium">Ask a question</span>
              <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                Get AI-powered answers about your business
              </p>
            </Link>
            <Link
              to="/insights"
              className="block p-4 rounded-lg bg-slate-50 dark:bg-slate-700/50 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <span className="font-medium">View insights</span>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Automated analysis and diagnostics</p>
            </Link>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Data Summary</h2>
          <dl className="space-y-3">
            <div className="flex justify-between">
              <dt className="text-slate-600 dark:text-slate-400">Sales revenue</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">${(summary?.sales?.revenue || 0).toLocaleString()}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600 dark:text-slate-400">Transactions</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">{(summary?.sales?.transactions || 0).toLocaleString()}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600 dark:text-slate-400">Customers</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">{(summary?.sales?.customers || 0).toLocaleString()}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600 dark:text-slate-400">Ad spend</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">${(summary?.marketing?.adSpend || 0).toLocaleString()}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
