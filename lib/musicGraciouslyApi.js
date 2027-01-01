import axios from 'axios';
import { readAuthState } from './authClient';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL
  || process.env.NEXT_PUBLIC_BACKEND_URL
  || process.env.NEXT_PUBLIC_AUTH_API_BASE_URL
  || (process.env.NODE_ENV === 'production' ? 'https://fastapi-graciously.fly.dev' : 'http://localhost:8000');

export const musicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

musicApi.interceptors.request.use((config) => {
  const token = readAuthState()?.accessToken;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function websocketUrl(path) {
  const base = API_BASE_URL.replace(/^http/, 'ws').replace(/\/$/, '');
  return `${base}${path}`;
}

export async function fetchTeacherDashboard(teacherId) {
  const { data } = await musicApi.get(`/api/dashboard/teacher/${teacherId}`);
  return data;
}

export async function fetchStudentDashboard(studentId) {
  const { data } = await musicApi.get(`/api/dashboard/student/${studentId}`);
  return data;
}

export async function fetchClassroomWorkspace(classroomId) {
  const { data } = await musicApi.get(`/api/dashboard/classrooms/${classroomId}/workspace`);
  return data;
}

export async function fetchWallet(userId) {
  const { data } = await musicApi.get(`/api/platform/wallet/${userId}`);
  return data;
}

export async function createClassroom(payload) {
  const { data } = await musicApi.post('/api/platform/classrooms', payload);
  return data;
}

export async function createAssignment(payload) {
  const { data } = await musicApi.post('/api/platform/assignments', payload);
  return data;
}

export async function createPracticeSession(payload) {
  const { data } = await musicApi.post('/api/platform/practice-sessions', payload);
  return data;
}

export async function submitAssignment(assignmentId, payload) {
  const { data } = await musicApi.post(`/api/platform/assignments/${assignmentId}/submissions`, payload);
  return data;
}

export async function reviewAssignmentSubmission(assignmentId, submissionId, payload) {
  const { data } = await musicApi.put(
    `/api/platform/assignments/${assignmentId}/submissions/${submissionId}`,
    payload,
  );
  return data;
}

export async function createClassroomThread(payload) {
  const { data } = await musicApi.post('/api/dashboard/threads', payload);
  return data;
}

export async function createClassroomMessage(payload) {
  const { data } = await musicApi.post('/api/platform/messages', payload);
  return data;
}

export async function createTranscriptionFromUrl(payload) {
  const { data } = await musicApi.post('/api/transcriptions/from-url', payload);
  return data;
}

export async function fetchTranscriptionJob(jobId) {
  const { data } = await musicApi.get(`/api/transcriptions/${jobId}`);
  return data;
}

export async function createMusicGeneration(payload) {
  const { data } = await musicApi.post('/api/music-generation/generate', payload);
  return data;
}

export async function fetchMusicGenerationJob(jobId) {
  const { data } = await musicApi.get(`/api/music-generation/jobs/${jobId}`);
  return data;
}
