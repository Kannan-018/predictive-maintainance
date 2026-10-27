import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Bell,
  Activity,
  LogOut,
  User,
  Cpu,
  Server,
  ShieldCheck,
  Menu,
  X
} from 'lucide-react';
import api from '../../api/axiosClient';

const Navbar = ({ toggleSidebar, isSidebarOpen }) => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [activeAlertCount, setActiveAlertCount] = useState(0);
  const [mlServiceOnline, setMlServiceOnline] = useState(true);

  useEffect(() => {
    const fetchQuickStatus = async () => {
      try {
        const res = await api.get('/alerts?status=Open&limit=1');
        setActiveAlertCount(res.data.stats?.openCount || 0);

        const mlRes = await api.get('/analytics/model-info');
        setMlServiceOnline(mlRes.data.serviceHealth?.online !== false);
      } catch (e) {
        // Fallback or quiet failure
      }
    };

    fetchQuickStatus();
    const interval = setInterval(fetchQuickStatus, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#0f172a]/90 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden transition-colors"
        >
          {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white">Predix<span className="text-cyan-400">IQ</span></span>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] uppercase font-bold tracking-widest bg-cyan-950 text-cyan-400 border border-cyan-800 rounded">
                Industrial Edge
              </span>
            </div>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        {/* Service Connectivity Pills */}
        <div className="hidden md:flex items-center gap-2 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Server className="w-3.5 h-3.5 text-emerald-400" />
            <span>API</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          </div>
          <span className="text-slate-600">|</span>
          <div className="flex items-center gap-1.5 text-slate-300">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>ML Engine</span>
            <span className={`w-2 h-2 rounded-full ${mlServiceOnline ? 'bg-cyan-400' : 'bg-amber-400'}`}></span>
          </div>
        </div>

        {/* Live Alerts Notification Link */}
        <Link
          to="/alerts"
          className="relative p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          title="Active Alerts"
        >
          <Bell className="w-5 h-5" />
          {activeAlertCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-lg shadow-rose-500/50 animate-pulse">
              {activeAlertCount > 9 ? '9+' : activeAlertCount}
            </span>
          )}
        </Link>

        {/* User Profile Info */}
        <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
          <Link
            to="/profile"
            className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-slate-800/60 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400 font-semibold text-sm">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="hidden sm:block text-left text-xs">
              <div className="font-semibold text-white leading-tight">{user?.name || 'Operator'}</div>
              <div className="flex items-center gap-1 text-[11px] text-slate-400">
                {isAdmin ? (
                  <span className="text-cyan-400 flex items-center gap-0.5 font-medium">
                    <ShieldCheck className="w-3 h-3" /> Admin
                  </span>
                ) : (
                  <span>Maintenance Tech</span>
                )}
              </div>
            </div>
          </Link>

          <button
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
