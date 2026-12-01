import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export const Sidebar = ({ isOpen = false, onClose }) => {
  const { logout, admin } = useAuth();

  const navItems = [
    { name: 'Overview', path: '/', icon: '📊' },
    { name: 'Manage Batches', path: '/batches', icon: '📅' },
    { name: 'All Students', path: '/students', icon: '👥' },
    { name: 'Fee Tracking', path: '/fees', icon: '💰' },
    { name: 'All Payments', path: '/payments', icon: '🧾' },
    { name: 'Revenue Dashboard', path: '/revenue', icon: '📈' },
    { name: 'Attendance', path: '/attendance', icon: '✅' },
    { name: 'Waitlist', path: '/waitlist', icon: '⏳' },
    { name: 'Compensations', path: '/compensations', icon: '🔄' },
    { name: 'Compensation Requests', path: '/compensation-requests', icon: '📝' },
    { name: 'Birthdays', path: '/birthdays', icon: '🎂' },
    { name: 'Flexi-Batches', path: '/flexi-batches', icon: '🔀' },
    { name: 'Manage Gallery', path: '/gallery', icon: '🖼️' },
    { name: 'Shop Products', path: '/shop', icon: '🛒' },
    { name: 'Shop Orders', path: '/shop/orders', icon: '📦' },
    { name: 'Shop Categories', path: '/shop/categories', icon: '🏷️' },
    { name: 'Delivery Charges', path: '/shop/delivery', icon: '🚚' },
    { name: 'Manage Blogs', path: '/blogs', icon: '📰' },
    { name: 'Workshops', path: '/workshops', icon: '🎪' },
    { name: 'Workshop Mgr', path: '/workshop-manager', icon: '⚙️' },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-white border-r border-border flex flex-col h-full transform transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="shrink-0 p-6 border-b border-border flex items-center justify-between">
          <div>
            <h1 className="font-nunito text-2xl font-extrabold text-primary">Lil Sculpr</h1>
            <p className="text-sm text-gray-500 font-medium">Admin Panel</p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="md:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
              aria-label="Close navigation menu"
            >
              ✕
            </button>
          )}
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/' || item.path === '/shop'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-gray-600 hover:bg-indigo-50 hover:text-primary'
                }`
              }
            >
              <span className="text-lg">{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 p-4 border-t border-border">
          <div className="mb-4 px-2">
            <p className="text-sm font-bold text-gray-800 truncate">{admin?.name || 'Admin'}</p>
            <p className="text-xs text-gray-500 truncate">{admin?.email || 'admin@lilsculpr.com'}</p>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
          >
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>
    </>
  );
};
