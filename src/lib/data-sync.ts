// ============================================================
// AuraLab — Data Sync Layer
// ------------------------------------------------------------
// Bridges the client Zustand store with the SQLite database
// exposed through /api routes. Two responsibilities:
//
//   1. Hydration  — pull authoritative data from the DB on app
//      start so every section (students, teachers, classes,
//      exams, announcements) shows consistent server data
//      instead of diverging local mock seeds.
//
//   2. CRUD sync  — thin helpers used by section components so
//      create/update/delete operations persist to the DB and
//      then update the local store with the returned record.
//
// All helpers fail soft: when the API is unreachable they
// return { ok: false } and the caller keeps its previous
// local-only behaviour, so the dashboard remains usable.
// ============================================================

import type {
  Student,
  Teacher,
  ClassRoom,
  Exam,
  Announcement,
} from './types';

const JSON_HEADERS: Record<string, string> = { 'Content-Type': 'application/json' };

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  message?: string;
}

/** Generic JSON request wrapper with soft-failure semantics. */
async function api<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, init);
    let json: { success?: boolean; data?: T; message?: string } | null = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    if (!res.ok || json?.success !== true) {
      return { ok: false, message: json?.message ?? `الطلب فشل (${res.status})` };
    }
    return { ok: true, data: json.data };
  } catch {
    return { ok: false, message: 'تعذر الاتصال بالخادم' };
  }
}

// ------------------------------------------------------------
// Mappers: Prisma API payloads → Store types
// ------------------------------------------------------------

const VALID_STUDENT_STATUS = ['active', 'inactive', 'graduated'] as const;
const VALID_TEACHER_STATUS = ['active', 'inactive'] as const;

interface RawStudent {
  id: string;
  name?: string;
  studentId?: string;
  classId?: string | null;
  status?: string;
  notes?: string;
  psychBackground?: string;
  avatar?: string;
  createdAt?: string;
  updatedAt?: string;
  class?: { name?: string } | null;
}

export function mapStudent(raw: RawStudent): Student {
  const status = (VALID_STUDENT_STATUS as readonly string[]).includes(raw.status ?? '')
    ? (raw.status as Student['status'])
    : 'active';
  return {
    id: String(raw.id),
    name: String(raw.name ?? ''),
    studentId: String(raw.studentId ?? ''),
    classId: raw.classId ?? null,
    status,
    notes: String(raw.notes ?? ''),
    psychBackground: String(raw.psychBackground ?? ''),
    avatar: String(raw.avatar ?? ''),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    className: raw.class?.name,
  };
}

interface RawTeacher {
  id: string;
  name?: string;
  subject?: string;
  status?: string;
  permissions?: string;
  avatar?: string;
  email?: string;
  phone?: string;
  createdAt?: string;
  updatedAt?: string;
  classes?: Array<{ class?: { name?: string } | null }>;
}

export function mapTeacher(raw: RawTeacher): Teacher {
  const status = (VALID_TEACHER_STATUS as readonly string[]).includes(raw.status ?? '')
    ? (raw.status as Teacher['status'])
    : 'active';
  const perms = ['admin', 'teacher', 'supervisor'].includes(raw.permissions ?? '')
    ? (raw.permissions as Teacher['permissions'])
    : 'teacher';
  return {
    id: String(raw.id),
    name: String(raw.name ?? ''),
    subject: String(raw.subject ?? ''),
    status,
    permissions: perms,
    avatar: String(raw.avatar ?? ''),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    classNames: Array.isArray(raw.classes)
      ? raw.classes.map((tc) => tc.class?.name).filter((n): n is string => Boolean(n))
      : [],
  };
}

interface RawClass {
  id: string;
  name?: string;
  grade?: string;
  room?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  teachers?: Array<{ teacher?: { name?: string } | null }>;
  _count?: { students?: number };
}

export function mapClass(raw: RawClass): ClassRoom {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ''),
    grade: String(raw.grade ?? ''),
    room: String(raw.room ?? ''),
    notes: String(raw.notes ?? ''),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    studentCount: raw._count?.students ?? 0,
    teacherNames: Array.isArray(raw.teachers)
      ? raw.teachers.map((tc) => tc.teacher?.name).filter((n): n is string => Boolean(n))
      : [],
  };
}

interface RawExam {
  id: string;
  title?: string;
  subject?: string;
  studentId?: string | null;
  classId?: string | null;
  teacherId?: string | null;
  score?: number | null;
  maxScore?: number;
  date?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  student?: { name?: string } | null;
  teacher?: { name?: string } | null;
  class?: { name?: string } | null;
}

export function mapExam(raw: RawExam): Exam {
  return {
    id: String(raw.id),
    title: String(raw.title ?? ''),
    subject: String(raw.subject ?? ''),
    studentId: raw.studentId ?? null,
    classId: raw.classId ?? null,
    teacherId: raw.teacherId ?? null,
    score: raw.score ?? null,
    maxScore: raw.maxScore ?? 100,
    date: String(raw.date ?? new Date().toISOString()),
    notes: String(raw.notes ?? ''),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    studentName: raw.student?.name,
    teacherName: raw.teacher?.name,
    className: raw.class?.name,
  };
}

interface RawAnnouncement {
  id: string;
  title?: string;
  content?: string;
  category?: string;
  priority?: string;
  author?: string;
  pinned?: boolean;
  expiresAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export function mapAnnouncement(raw: RawAnnouncement): Announcement {
  return {
    id: String(raw.id),
    title: String(raw.title ?? ''),
    content: String(raw.content ?? ''),
    category: String(raw.category ?? 'general') as Announcement['category'],
    priority: String(raw.priority ?? 'normal') as Announcement['priority'],
    author: String(raw.author ?? ''),
    pinned: Boolean(raw.pinned),
    expiresAt: raw.expiresAt ?? null,
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
  };
}

// ------------------------------------------------------------
// Hydration: pull DB data → patch objects for the store
// ------------------------------------------------------------

export interface HydratedData {
  students: Student[];
  teachers: Teacher[];
  classes: ClassRoom[];
  exams: Exam[];
  announcements: Announcement[];
}

export interface HydratedSnapshot extends HydratedData {
  fetchedStudents: boolean;
  fetchedTeachers: boolean;
  fetchedClasses: boolean;
  fetchedExams: boolean;
  fetchedAnnouncements: boolean;
}

/**
 * Fetch every server-backed entity in parallel. Reports which
 * entities succeeded so callers can patch only what was fetched.
 */
export async function hydrateSnapshot(): Promise<HydratedSnapshot> {
  const [sRes, tRes, cRes, eRes, aRes] = await Promise.all([
    api<RawStudent[]>('/api/students?limit=500'),
    api<RawTeacher[]>('/api/teachers?limit=500'),
    api<RawClass[]>('/api/classes?limit=500'),
    api<RawExam[]>('/api/exams?limit=500'),
    api<RawAnnouncement[]>('/api/announcements'),
  ]);

  return {
    students: sRes.ok ? (sRes.data ?? []).map(mapStudent) : [],
    teachers: tRes.ok ? (tRes.data ?? []).map(mapTeacher) : [],
    classes: cRes.ok ? (cRes.data ?? []).map(mapClass) : [],
    exams: eRes.ok ? (eRes.data ?? []).map(mapExam) : [],
    announcements: aRes.ok ? (aRes.data ?? []).map(mapAnnouncement) : [],
    fetchedStudents: sRes.ok,
    fetchedTeachers: tRes.ok,
    fetchedClasses: cRes.ok,
    fetchedExams: eRes.ok,
    fetchedAnnouncements: aRes.ok,
  };
}

// ------------------------------------------------------------
// CRUD helpers — Students
// ------------------------------------------------------------

export type StudentInput = Pick<
  Student,
  'name' | 'studentId' | 'classId' | 'status' | 'notes' | 'psychBackground' | 'avatar'
>;

export async function apiCreateStudent(input: StudentInput): Promise<ApiResult<Student>> {
  const res = await api<RawStudent>('/api/students', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return res.ok ? { ok: true, data: mapStudent(res.data!) } : { ok: false, message: res.message };
}

export async function apiUpdateStudent(
  id: string,
  input: Partial<StudentInput>
): Promise<ApiResult<Student>> {
  const res = await api<RawStudent>(`/api/students/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return res.ok ? { ok: true, data: mapStudent(res.data!) } : { ok: false, message: res.message };
}

export async function apiDeleteStudent(id: string): Promise<ApiResult<void>> {
  return api<void>(`/api/students/${id}`, { method: 'DELETE' });
}

// ------------------------------------------------------------
// CRUD helpers — Teachers
// ------------------------------------------------------------

export type TeacherInput = Pick<
  Teacher,
  'name' | 'subject' | 'status' | 'permissions' | 'avatar' | 'email' | 'phone'
>;

export async function apiCreateTeacher(input: TeacherInput): Promise<ApiResult<Teacher>> {
  const res = await api<RawTeacher>('/api/teachers', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return res.ok ? { ok: true, data: mapTeacher(res.data!) } : { ok: false, message: res.message };
}

export async function apiUpdateTeacher(
  id: string,
  input: Partial<TeacherInput>
): Promise<ApiResult<Teacher>> {
  const res = await api<RawTeacher>(`/api/teachers/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return res.ok ? { ok: true, data: mapTeacher(res.data!) } : { ok: false, message: res.message };
}

export async function apiDeleteTeacher(id: string): Promise<ApiResult<void>> {
  return api<void>(`/api/teachers/${id}`, { method: 'DELETE' });
}

// ------------------------------------------------------------
// CRUD helpers — Classes
// ------------------------------------------------------------

export type ClassInput = Pick<ClassRoom, 'name' | 'grade' | 'room' | 'notes'>;

export async function apiCreateClass(input: ClassInput): Promise<ApiResult<ClassRoom>> {
  const res = await api<RawClass>('/api/classes', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return res.ok ? { ok: true, data: mapClass(res.data!) } : { ok: false, message: res.message };
}

export async function apiUpdateClass(
  id: string,
  input: Partial<ClassInput>
): Promise<ApiResult<ClassRoom>> {
  const res = await api<RawClass>(`/api/classes/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return res.ok ? { ok: true, data: mapClass(res.data!) } : { ok: false, message: res.message };
}

export async function apiDeleteClass(id: string): Promise<ApiResult<void>> {
  return api<void>(`/api/classes/${id}`, { method: 'DELETE' });
}

// ------------------------------------------------------------
// CRUD helpers — Exams
// ------------------------------------------------------------

export type ExamInput = Pick<
  Exam,
  'title' | 'subject' | 'studentId' | 'classId' | 'teacherId' | 'score' | 'maxScore' | 'date' | 'notes'
>;

export async function apiCreateExam(input: ExamInput): Promise<ApiResult<Exam>> {
  const res = await api<RawExam>('/api/exams', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return res.ok ? { ok: true, data: mapExam(res.data!) } : { ok: false, message: res.message };
}

export async function apiUpdateExam(
  id: string,
  input: Partial<ExamInput>
): Promise<ApiResult<Exam>> {
  const res = await api<RawExam>(`/api/exams/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return res.ok ? { ok: true, data: mapExam(res.data!) } : { ok: false, message: res.message };
}

export async function apiDeleteExam(id: string): Promise<ApiResult<void>> {
  return api<void>(`/api/exams/${id}`, { method: 'DELETE' });
}

// ------------------------------------------------------------
// CRUD helpers — Announcements
// ------------------------------------------------------------

export type AnnouncementInput = Pick<
  Announcement,
  'title' | 'content' | 'category' | 'priority' | 'author' | 'pinned'
>;

export async function apiCreateAnnouncement(
  input: AnnouncementInput
): Promise<ApiResult<Announcement>> {
  const res = await api<RawAnnouncement>('/api/announcements', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return res.ok
    ? { ok: true, data: mapAnnouncement(res.data!) }
    : { ok: false, message: res.message };
}
