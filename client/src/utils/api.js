import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

// Attach token to every request
API.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem('smsUser') || 'null');
  if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
  return config;
});

// Auto-logout on 401 (token expired / invalid)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const msg = error.response?.data?.message || '';
      if (msg.includes('expired') || msg.includes('invalid') || msg.includes('not authorized')) {
        localStorage.removeItem('smsUser');
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const loginUser = (data) => API.post('/auth/login', data);
export const getMe = () => API.get('/auth/me');
export const changePassword = (data) => API.put('/auth/change-password', data);
export const changeEmail = (data) => API.put('/auth/change-email', data);

// Admin - Teachers
export const getTeachers = () => API.get('/admin/teachers');
export const createTeacher = (data) => API.post('/admin/teachers', data);
export const updateTeacher = (id, data) => API.put(`/admin/teachers/${id}`, data);
export const deleteTeacher = (id) => API.delete(`/admin/teachers/${id}`);

// Admin - Students
export const getAdminStudents = () => API.get('/admin/students');
export const createAdminStudent = (data) => API.post('/admin/students', data);
export const updateAdminStudent = (id, data) => API.put(`/admin/students/${id}`, data);
export const deleteAdminStudent = (id) => API.delete(`/admin/students/${id}`);
export const getAdminDashboard = () => API.get('/admin/dashboard');

// Teacher - Students
export const getTeacherStudents = (params) => API.get('/teacher/students', { params });
export const createTeacherStudent = (data) => API.post('/teacher/students', data);
export const updateTeacherStudent = (id, data) => API.put(`/teacher/students/${id}`, data);
export const deleteTeacherStudent = (id) => API.delete(`/teacher/students/${id}`);
export const getTeacherDashboard = () => API.get('/teacher/dashboard');

// Student
export const getStudentProfile = () => API.get('/student/profile');

// Internal Marks - Teacher/Admin
export const getTeacherMarks = (params) => API.get('/marks/teacher', { params: { ...params, grouped: true } });
export const addMark = (data) => API.post('/marks/teacher', data);
export const updateMark = (id, data) => API.put(`/marks/teacher/${id}`, data);
export const deleteMark = (id) => API.delete(`/marks/teacher/${id}`);

// Internal Marks - Student
export const getStudentMarks = () => API.get('/marks/student');

// Internal Marks - Admin
export const getAdminMarks = (params) => API.get('/marks/admin', { params: { ...params, grouped: true } });
export const getAdminMarksStats = () => API.get('/marks/admin/stats');

// Study Materials
export const getMaterials = (params) => API.get('/materials', { params });
export const uploadMaterial = (formData, onUploadProgress) =>
  API.post('/materials/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress
  });
export const deleteMaterial = (id) => API.delete(`/materials/${id}`);
export const downloadMaterialFile = (id) => API.get(`/materials/download/${id}`, { responseType: 'blob' });

export default API;
