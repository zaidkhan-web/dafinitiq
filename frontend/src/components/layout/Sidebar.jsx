import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Upload, MessageCircle, Lightbulb, ClipboardList, Users, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/data', label: 'Add Data', Icon: Upload },
  { to: '/ask', label: 'Ask Question', Icon: MessageCircle },
  { to: '/insights', label: 'Insights', Icon: Lightbulb },
  { to: '/recommendations', label: 'Recommendations', Icon: ClipboardList },
];

export default function Sidebar({ isOpen, onClose, onNavigate }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const items = [
    ...navItems,
    ...(isAdmin ? [{ to: '/users', label: 'Users', Icon: Users }] : []),
  ];

  return (
    <>
      {/* Overlay for mobile */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Close menu"
        onClick={onClose}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        className={`fixed inset-0 bg-black/50 z-20 lg:hidden transition-opacity duration-200 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />
      <aside
        className={`fixed left-0 top-0 w-64 max-w-[85vw] h-screen bg-slate-900 text-slate-200 flex flex-col z-30 transform transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-700 lg:border-0 lg:p-6">
          <div>
            <h1 className="text-xl font-bold text-white">AI Co-Pilot</h1>
            <p className="text-xs text-slate-400 mt-1">Business Intelligence</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden p-2 rounded-lg hover:bg-slate-800 text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {items.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors touch-manipulation ${
                  isActive ? 'bg-emerald-600/20 text-emerald-400' : 'hover:bg-slate-800 text-slate-300'
                }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
