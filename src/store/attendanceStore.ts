import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  signIn,
  setToken as apiSetToken,
  getSections,
  getStudentsBySection,
  markAttendance as apiMarkAttendance,
} from '../lib/api';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FacultyInfo {
  id: string;
  name: string;
  email: string;
}

export interface SubjectInfo {
  /** Subject ObjectId */
  id: string;
  code: string;
  name: string;
  sectionId: string;
  sectionName?: string;
  semester: number;
  year: number;
}

export interface Student {
  id: string;
  name: string;
  rollNumber: string;
}

export interface AttendanceRecord {
  studentId: string;
  date: string;
  time: string;
  status: 'present' | 'absent';
  section: string;
}

export interface AttendanceSession {
  id: string;
  date: string;
  time: string;
  section: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  records: AttendanceRecord[];
}

// ---------------------------------------------------------------------------
// State shape
// ---------------------------------------------------------------------------

interface AttendanceState {
  // Auth
  isAuthenticated: boolean;
  teacherName: string;
  token: string | null;
  facultyInfo: FacultyInfo | null;
  subjectInfo: SubjectInfo | null;

  // Current session
  selectedSection: string;
  currentSessionId: string;
  sectionNameToId: Record<string, string>;

  // Students data
  students: Record<string, Student[]>;

  // Attendance data
  attendanceSessions: AttendanceSession[];
  attendanceHistory: AttendanceRecord[];

  // Current attendance taking
  currentAttendance: Record<string, 'present' | 'absent'>;
  processedStudents: string[];

  // Actions
  login: (email: string, password: string) => Promise<boolean>;

  /**
   * Step 2 of the new flow: called right after OTP verification.
   * Sets authentication state with the faculty JWT but leaves subjectInfo null
   * — the faculty hasn't picked a class yet.
   */
  completeOtpLogin: (token: string, faculty: FacultyInfo) => void;

  /**
   * Step 3 of the new flow: called from ClassSelectionPage when the faculty
   * clicks "Next" after choosing year / section / subject.
   */
  selectClassContext: (subject: SubjectInfo) => void;

  logout: () => void;
  loadSections: () => Promise<void>;
  setSelectedSection: (sectionName: string) => Promise<void>;
  startAttendanceSession: () => void;
  markAttendance: (studentId: string, status: 'present' | 'absent') => void;
  submitAttendanceSession: () => Promise<void>;
  updateAttendanceStatus: (sessionId: string, studentId: string, newStatus: 'present' | 'absent') => void;
  getStudentHistory: (studentId: string, section: string) => AttendanceRecord[];
  getAttendancePercentage: (studentId: string, section: string, month?: number, year?: number) => number;
  getSectionNames: () => string[];
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useAttendanceStore = create<AttendanceState>()(
  persist(
    (set, get) => ({
      // ---- initial state ----
      isAuthenticated: false,
      teacherName: '',
      token: null,
      facultyInfo: null,
      subjectInfo: null,
      selectedSection: '',
      currentSessionId: '',
      sectionNameToId: {},
      students: {},
      attendanceSessions: [],
      attendanceHistory: [],
      currentAttendance: {},
      processedStudents: [],

      // ---- actions ----

      login: async (email, password) => {
        try {
          const result = await signIn({ email, password });
          apiSetToken(result.token);
          set({ isAuthenticated: true, teacherName: email.split('@')[0], token: result.token });
          return true;
        } catch {
          return false;
        }
      },

      completeOtpLogin: (token, faculty) => {
        apiSetToken(token);
        set({
          isAuthenticated: true,
          teacherName: faculty.name,
          token,
          facultyInfo: faculty,
          subjectInfo: null, // not known yet — set by selectClassContext
        });
      },

      selectClassContext: (subject) => {
        set({ subjectInfo: subject });
      },

      logout: () => {
        apiSetToken(null);
        set({
          isAuthenticated: false,
          teacherName: '',
          token: null,
          facultyInfo: null,
          subjectInfo: null,
          selectedSection: '',
          currentSessionId: '',
          currentAttendance: {},
          processedStudents: [],
        });
      },

      loadSections: async () => {
        const sections = await getSections();
        const mapping: Record<string, string> = {};
        sections.forEach(s => {
          const display = `${s.name} (${s.branch} ${s.year})`;
          mapping[display] = s._id;
        });
        set({ sectionNameToId: mapping });
      },

      setSelectedSection: async (sectionName) => {
        const state = get();
        set({ selectedSection: sectionName });
        if (!state.students[sectionName]) {
          const sectionId = state.sectionNameToId[sectionName];
          if (sectionId) {
            const apiStudents = await getStudentsBySection(sectionId);
            const mapped: Student[] = apiStudents.map(s => ({
              id: s._id,
              name: s.name,
              rollNumber: s.studentId,
            }));
            set({ students: { ...get().students, [sectionName]: mapped } });
          }
        }
      },

      startAttendanceSession: () => {
        set({
          currentSessionId: `session_${Date.now()}`,
          currentAttendance: {},
          processedStudents: [],
        });
      },

      markAttendance: (studentId, status) => {
        const state = get();
        const newCurrentAttendance = { ...state.currentAttendance, [studentId]: status };
        const newProcessedStudents = state.processedStudents.includes(studentId)
          ? state.processedStudents
          : [...state.processedStudents, studentId];
        set({ currentAttendance: newCurrentAttendance, processedStudents: newProcessedStudents });
      },

      submitAttendanceSession: async () => {
        const state = get();
        const now = new Date();
        const date = now.toLocaleDateString();
        const time = now.toLocaleTimeString();

        const sectionStudents = state.students[state.selectedSection] || [];
        const records: AttendanceRecord[] = [];
        let presentCount = 0;
        let absentCount = 0;

        sectionStudents.forEach(student => {
          const status = state.currentAttendance[student.id] || 'absent';
          records.push({ studentId: student.id, date, time, status, section: state.selectedSection });
          if (status === 'present') presentCount++;
          else absentCount++;
        });

        const session: AttendanceSession = {
          id: state.currentSessionId,
          date,
          time,
          section: state.selectedSection,
          totalStudents: sectionStudents.length,
          presentCount,
          absentCount,
          records,
        };

        try {
          const sectionId = state.sectionNameToId[state.selectedSection];
          if (sectionId) {
            await apiMarkAttendance({
              sectionId,
              date: now.toISOString(),
              markedBy: state.teacherName || 'teacher',
              records: records.map(r => ({
                student: r.studentId,
                status: r.status === 'present' ? 'Present' : 'Absent',
              })),
            });
          }
        } catch {
          // Best-effort; don't block UI on network failure
        }

        set({
          attendanceSessions: [...state.attendanceSessions, session],
          attendanceHistory: [...state.attendanceHistory, ...records],
          currentAttendance: {},
          processedStudents: [],
        });
      },

      updateAttendanceStatus: (sessionId, studentId, newStatus) => {
        const state = get();

        const updatedSessions = state.attendanceSessions.map(session => {
          if (session.id !== sessionId) return session;
          const updatedRecords = session.records.map(r =>
            r.studentId === studentId ? { ...r, status: newStatus } : r
          );
          return {
            ...session,
            records: updatedRecords,
            presentCount: updatedRecords.filter(r => r.status === 'present').length,
            absentCount:  updatedRecords.filter(r => r.status === 'absent').length,
          };
        });

        const targetDate = state.attendanceSessions.find(s => s.id === sessionId)?.date;
        const updatedHistory = state.attendanceHistory.map(r =>
          r.studentId === studentId && r.date === targetDate ? { ...r, status: newStatus } : r
        );

        set({ attendanceSessions: updatedSessions, attendanceHistory: updatedHistory });
      },

      getStudentHistory: (studentId, section) =>
        get().attendanceHistory.filter(r => r.studentId === studentId && r.section === section),

      getAttendancePercentage: (studentId, section, month, year) => {
        let records = get().attendanceHistory.filter(
          r => r.studentId === studentId && r.section === section
        );
        if (month !== undefined && year !== undefined) {
          records = records.filter(r => {
            const d = new Date(r.date);
            return d.getMonth() === month && d.getFullYear() === year;
          });
        } else if (year !== undefined) {
          records = records.filter(r => new Date(r.date).getFullYear() === year);
        }
        if (records.length === 0) return 0;
        return Math.round((records.filter(r => r.status === 'present').length / records.length) * 100);
      },

      getSectionNames: () => Object.keys(get().sectionNameToId),
    }),
    {
      name: 'attendance-storage',
      // Version bump — forces Zustand to discard any previously-persisted auth
      // state from the old store shape (which included isAuthenticated/token).
      version: 1,
      // Only persist non-auth data (history, sessions).
      // Auth state is intentionally excluded so every page load starts at the
      // login screen — this ensures one teacher can't accidentally inherit
      // another teacher's session after a page reload or shared-device use.
      partialize: (state) => ({
        attendanceSessions: state.attendanceSessions,
        attendanceHistory:  state.attendanceHistory,
        sectionNameToId:    state.sectionNameToId,
        students:           state.students,
      }),
    }
  )
);
