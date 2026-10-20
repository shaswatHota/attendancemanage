import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAttendanceStore } from '../store/attendanceStore';
import { LogOut } from 'lucide-react';

const Layout: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, teacherName, logout } = useAttendanceStore();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #E8E8EE 0%, #F4F4F7 60%, #DCDCE4 100%)' }}>
      {isAuthenticated && (
        <button
          onClick={handleLogout}
          title={`Logout (${teacherName})`}
          aria-label="Logout"
          className="fixed top-5 right-6 z-50 flex items-center gap-1.5 text-xs tracking-widest uppercase text-[#9999A5] hover:text-[#3D3D45] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A1F] focus-visible:ring-offset-2"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      )}
      <Outlet />
    </div>
  );
};

export default Layout;
