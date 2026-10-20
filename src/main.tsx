import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { useAttendanceStore } from './store/attendanceStore';

// Auto-logout when the tab/window is closed so the next teacher always starts
// at the login screen on a shared device.
window.addEventListener('beforeunload', () => {
  useAttendanceStore.getState().logout();
});

createRoot(document.getElementById('root')!).render(<App />);
