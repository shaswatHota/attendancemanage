import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAttendanceStore } from './store/attendanceStore';
import Layout from './components/Layout';
import MainLoginPage from './pages/MainLoginPage';
import ClassSelectionPage from './pages/ClassSelectionPage';
import AttendancePage from './pages/AttendancePage';
import AttendanceDashboard from './pages/AttendanceDashboard';
import ReportsPage from './pages/ReportsPage';
import HistoryPage from './pages/HistoryPage';
import SectionsPage from './pages/SectionsPage';

function App() {
  const { isAuthenticated, subjectInfo } = useAttendanceStore();

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>

          {/* ── Public: login flow ── */}
          <Route
            index
            element={
              isAuthenticated
                ? <Navigate to={subjectInfo ? '/attendance' : '/select-class'} replace />
                : <MainLoginPage />
            }
          />

          {/* ── Semi-protected: class selection (needs auth, not yet a subject) ── */}
          <Route
            path="/select-class"
            element={isAuthenticated ? <ClassSelectionPage /> : <Navigate to="/" replace />}
          />

          {/* ── Protected: QR attendance screen ── */}
          <Route
            path="/attendance"
            element={
              !isAuthenticated
                ? <Navigate to="/" replace />
                : !subjectInfo
                  ? <Navigate to="/select-class" replace />
                  : <AttendancePage />
            }
          />

          {/* ── Protected: other screens ── */}
          <Route
            path="/attendance-dashboard"
            element={isAuthenticated ? <AttendanceDashboard /> : <Navigate to="/" replace />}
          />
          <Route
            path="/sections"
            element={isAuthenticated ? <SectionsPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/reports"
            element={isAuthenticated ? <ReportsPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/history"
            element={isAuthenticated ? <HistoryPage /> : <Navigate to="/" replace />}
          />

          {/* ── Fallback ── */}
          <Route path="*" element={<Navigate to="/" replace />} />

        </Route>
      </Routes>
    </Router>
  );
}

export default App;
