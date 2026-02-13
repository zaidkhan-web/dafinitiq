import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PremiumRoute({ children }) {
  const { user, loading } = useAuth();
  const isPremium = (user?.subscriptionTier || user?.tier) === 'premium';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600" />
      </div>
    );
  }

  if (!isPremium) {
    return <Navigate to="/upgrade" replace />;
  }

  return children;
}
