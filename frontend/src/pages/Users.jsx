import { useEffect, useState } from 'react';
import { Users as UsersIcon, Crown, User } from 'lucide-react';
import { usersApi } from '../api/users';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    usersApi
      .list()
      .then((res) => setUsers(res.users || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleToggleTier = async (user) => {
    const nextTier = user.subscriptionTier === 'premium' ? 'free' : 'premium';
    setUpdating(user._id);
    setError('');
    try {
      const res = await usersApi.updateSubscription(user._id, nextTier);
      setUsers((prev) =>
        prev.map((u) => (u._id === user._id ? { ...u, subscriptionTier: res.user.subscriptionTier } : u))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(null);
    }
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
      <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2 flex items-center gap-2">
        <UsersIcon className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
        User Management
      </h1>
      <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm sm:text-base">
        Manage subscription tiers. Free users get 10 prompts per month; Premium users get unlimited.
      </p>

      {error && (
        <div className="mb-4 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Mobile card layout */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700">
          {users.map((user) => (
            <div key={user._id} className="p-4">
              <div className="flex justify-between items-start gap-2 mb-2">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{user.name}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                      user.role === 'admin' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {user.role === 'admin' ? <Crown className="w-3 h-3" /> : <User className="w-3 h-3" />}
                    {user.role}
                  </span>
                  <span
                    className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                      user.subscriptionTier === 'premium' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {user.subscriptionTier === 'premium' ? 'Premium' : 'Free'}
                  </span>
                </div>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  {user.promptsThisMonth ?? 0}
                  {user.subscriptionTier === 'free' && <span className="text-slate-400">/ 10</span>} prompts
                </span>
                <button
                  onClick={() => handleToggleTier(user)}
                  disabled={updating === user._id || user.role === 'admin'}
                  className="px-3 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
                >
                  {updating === user._id ? 'Updating...' : user.subscriptionTier === 'premium' ? 'Set Free' : 'Set Premium'}
                </button>
              </div>
            </div>
          ))}
        </div>
        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-600">
                <th className="text-left px-4 lg:px-6 py-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Name</th>
                <th className="text-left px-4 lg:px-6 py-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Email</th>
                <th className="text-left px-4 lg:px-6 py-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Role</th>
                <th className="text-left px-4 lg:px-6 py-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Tier</th>
                <th className="text-left px-4 lg:px-6 py-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Prompts</th>
                <th className="text-left px-4 lg:px-6 py-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-700/50">
                  <td className="px-4 lg:px-6 py-4">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{user.name}</span>
                  </td>
                  <td className="px-4 lg:px-6 py-4 text-slate-600 dark:text-slate-400 text-sm">{user.email}</td>
                  <td className="px-4 lg:px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                        user.role === 'admin' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {user.role === 'admin' ? <Crown className="w-3 h-3" /> : <User className="w-3 h-3" />}
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 lg:px-6 py-4">
                    <span
                      className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                        user.subscriptionTier === 'premium' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {user.subscriptionTier === 'premium' ? 'Premium' : 'Free'}
                    </span>
                  </td>
                  <td className="px-4 lg:px-6 py-4 text-slate-600 dark:text-slate-400 text-sm">
                    {user.promptsThisMonth ?? 0}
                    {user.subscriptionTier === 'free' && <span className="text-slate-400">/ 10</span>}
                  </td>
                  <td className="px-4 lg:px-6 py-4">
                    <button
                      onClick={() => handleToggleTier(user)}
                      disabled={updating === user._id || user.role === 'admin'}
                      className="px-3 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
                    >
                      {updating === user._id ? 'Updating...' : user.subscriptionTier === 'premium' ? 'Set Free' : 'Set Premium'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {users.length === 0 && (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400">No users found.</div>
        )}
      </div>
    </div>
  );
}
