const API_BASE_URL = 'http://localhost:5000';

let authToken: string | null = null;

export function setToken(token: string | null) {
  authToken = token;
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let errMsg = `Request failed with status ${res.status}`;
    try {
      const body = await res.json();
      errMsg = body.msg || body.message || errMsg;
    } catch {
      // non-JSON error body — keep default message
    }
    throw new Error(errMsg);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return undefined as unknown as T;
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function signIn(payload: { email: string; password: string }): Promise<{ token: string }> {
  return apiFetch('/api/auth/signin', { method: 'POST', body: JSON.stringify(payload) });
}

export interface VerifyFacultyResponse {
  message: string;
  faculty: {
    id: string;
    name: string;
    email: string;
    mobileNumber: string;
  };
}

export async function verifyFaculty(name: string, phoneNumber: string): Promise<VerifyFacultyResponse> {
  return apiFetch('/api/auth/verify-faculty', {
    method: 'POST',
    body: JSON.stringify({ name, phoneNumber }),
  });
}

// ---------------------------------------------------------------------------
// OTP — now keyed on facultyId, not subjectCode
// ---------------------------------------------------------------------------

export interface RequestOTPResponse {
  msg: string;
  mobileHint: string;
  /** Only present in development mode */
  otp?: string;
}

export async function requestOTP(facultyId: string): Promise<RequestOTPResponse> {
  return apiFetch('/api/otp/request', {
    method: 'POST',
    body: JSON.stringify({ facultyId }),
  });
}

export interface VerifyOTPResponse {
  msg: string;
  token: string;
  faculty: {
    id: string;
    name: string;
    email: string;
  };
}

export async function verifyOTP(facultyId: string, otp: string): Promise<VerifyOTPResponse> {
  return apiFetch('/api/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ facultyId, otp }),
  });
}

// ---------------------------------------------------------------------------
// Faculty class-selection endpoints (all JWT-protected)
// ---------------------------------------------------------------------------

export interface FacultyYearsResponse {
  years: number[];
}

export async function getFacultyYears(): Promise<FacultyYearsResponse> {
  return apiFetch('/api/faculty/years', { method: 'GET' });
}

export interface SemesterInfo {
  semester: number;
  parity: 'odd' | 'even';
  isAmbiguous: boolean;
}

export async function getFacultySemester(
  year: number,
  parityOverride?: 'odd' | 'even',
): Promise<SemesterInfo> {
  const params = new URLSearchParams({ year: String(year) });
  if (parityOverride) params.set('parityOverride', parityOverride);
  return apiFetch(`/api/faculty/semester?${params.toString()}`, { method: 'GET' });
}

export interface FacultySection {
  _id: string;
  name: string;
  branch: string;
  year: number;
}

export interface FacultySectionsResponse {
  sections: FacultySection[];
}

export async function getFacultySections(year: number): Promise<FacultySectionsResponse> {
  return apiFetch(`/api/faculty/sections?year=${year}`, { method: 'GET' });
}

export interface FacultySubject {
  _id: string;
  subjectCode: string;
  subjectName: string;
  semester: number;
  sectionId: string;
}

export interface FacultySubjectsResponse {
  semester: number;
  parity: 'odd' | 'even';
  isAmbiguous: boolean;
  subjects: FacultySubject[];
}

export async function getFacultySubjects(
  year: number,
  sectionId: string,
  parityOverride?: 'odd' | 'even',
): Promise<FacultySubjectsResponse> {
  const params = new URLSearchParams({ year: String(year), sectionId });
  if (parityOverride) params.set('parityOverride', parityOverride);
  return apiFetch(`/api/faculty/subjects?${params.toString()}`, { method: 'GET' });
}

// ---------------------------------------------------------------------------
// Sections (legacy — still used by SectionsPage)
// ---------------------------------------------------------------------------

export interface ApiSection {
  _id: string;
  name: string;
  branch: string;
  year: number;
}

export async function getSections(): Promise<ApiSection[]> {
  return apiFetch('/api/sections', { method: 'GET' });
}

// ---------------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------------

export interface ApiStudent {
  _id: string;
  name: string;
  studentId: string;
}

export async function getStudentsBySection(sectionId: string): Promise<ApiStudent[]> {
  return apiFetch(`/api/sections/${sectionId}/students`, { method: 'GET' });
}

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------

export interface CreateAttendancePayload {
  sectionId: string;
  date: string;
  markedBy: string;
  records: Array<{ student: string; status: 'Present' | 'Absent' }>;
}

export async function markAttendance(payload: CreateAttendancePayload) {
  return apiFetch('/api/attendance/mark', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getAttendanceForReview(sectionId: string, dateISO: string) {
  return apiFetch(`/api/attendance/review/${sectionId}/${encodeURIComponent(dateISO)}`, { method: 'GET' });
}

export async function correctAttendance(recordId: string, body: { studentId: string; newStatus: 'Present' }) {
  return apiFetch(`/api/attendance/correct/${recordId}`, { method: 'PUT', body: JSON.stringify(body) });
}

export async function submitAttendance(recordId: string) {
  return apiFetch(`/api/attendance/submit/${recordId}`, { method: 'POST' });
}

export async function bulkUpdateAttendance(
  recordId: string,
  body: { studentIds: string[]; status: 'Present' | 'Absent' },
) {
  return apiFetch(`/api/attendance/bulk-update/${recordId}`, { method: 'PUT', body: JSON.stringify(body) });
}

// ---------------------------------------------------------------------------
// QR — generateQRToken no longer accepts facultyId (backend derives it from JWT)
// ---------------------------------------------------------------------------

export interface GenerateQRTokenResponse {
  token: string;
  expiresIn: number;
  sectionId: string;
  sectionName: string;
}

export async function generateQRToken(subjectCode: string): Promise<GenerateQRTokenResponse> {
  return apiFetch('/api/qr/generate', {
    method: 'POST',
    body: JSON.stringify({ subjectCode }),
  });
}

export interface ValidateQRTokenResponse {
  valid: boolean;
  subjectCode: string;
  sectionId: string;
  sectionName: string;
  facultyName: string;
  timeRemaining: number;
}

export async function validateQRToken(token: string): Promise<ValidateQRTokenResponse> {
  return apiFetch('/api/qr/validate', { method: 'POST', body: JSON.stringify({ token }) });
}

export async function markAttendanceViaQR(
  token: string,
  studentId: string,
): Promise<{ success: boolean; sectionId: string; subjectCode: string; timeRemaining: number }> {
  return apiFetch('/api/qr/mark-attendance', {
    method: 'POST',
    body: JSON.stringify({ token, studentId }),
  });
}
