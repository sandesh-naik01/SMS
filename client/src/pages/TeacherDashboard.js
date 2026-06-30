import React, { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';
import Sidebar from '../components/Sidebar';
import StudentModal from '../components/StudentModal';
import MarksModal from '../components/MarksModal';
import ConfirmDialog from '../components/ConfirmDialog';
import ChangePasswordModal from '../components/ChangePasswordModal';
import ChangeEmailModal from '../components/ChangeEmailModal';
import { useAuth } from '../context/AuthContext';
import {
  getTeacherDashboard, getTeacherStudents,
  createTeacherStudent, updateTeacherStudent, deleteTeacherStudent,
  getTeacherMarks, addMark, updateMark, deleteMark,
  getMaterials, uploadMaterial, deleteMaterial, downloadMaterialFile
} from '../utils/api';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'students', icon: '👨‍🎓', label: 'Students' },
  { id: 'marks', icon: '📝', label: 'Internal Marks' },
  { id: 'materials', icon: '📚', label: 'Study Materials' },
  { id: 'change-password', icon: '🔒', label: 'Change Password' },
  { id: 'change-email', icon: '✉️', label: 'Change Email' },
];

export default function TeacherDashboard() {
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [semFilter, setSemFilter] = useState('');
  const [modal, setModal] = useState({ open: false, data: null });
  const [confirm, setConfirm] = useState({ open: false, id: '' });
  const [changePwdOpen, setChangePwdOpen] = useState(false);
  const [changeEmailOpen, setChangeEmailOpen] = useState(false);
  const [selectedStudentMarks, setSelectedStudentMarks] = useState(null);

  // Marks management state
  const [marks, setMarks] = useState([]);
  const [marksLoading, setMarksLoading] = useState(false);
  const [marksModal, setMarksModal] = useState({ open: false, data: null });
  const [marksConfirm, setMarksConfirm] = useState({ open: false, id: '' });
  const [marksFilter, setMarksFilter] = useState({ studentId: '', semester: '', subject: '' });
  const [allStudents, setAllStudents] = useState([]);

  // Study Materials State
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsFilter, setMaterialsFilter] = useState({ category: '', semester: '', subject: '', search: '' });
  const [materialToDelete, setMaterialToDelete] = useState(null);

  // Upload Form State
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadSubject, setUploadSubject] = useState('');
  const [uploadSemester, setUploadSemester] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Notes');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const { data } = await getTeacherDashboard();
      setStats(data);
    } catch {
      toast.error('Failed to load dashboard sessional counts');
    }
  }, []);

  const loadStudents = useCallback(async () => {
    try {
      const params = {};
      if (semFilter) params.semester = semFilter;
      if (search) params.search = search;
      const { data } = await getTeacherStudents(params);
      setStudents(data);
    } catch {
      toast.error('Failed to query student roster');
    }
  }, [semFilter, search]);

  const loadAllStudents = useCallback(async () => {
    try {
      const { data } = await getTeacherStudents({});
      setAllStudents(data);
    } catch {}
  }, []);

  const loadMarks = useCallback(async () => {
    setMarksLoading(true);
    try {
      const params = {};
      if (marksFilter.studentId) params.studentId = marksFilter.studentId;
      if (marksFilter.semester) params.semester = marksFilter.semester;
      if (marksFilter.subject) params.subject = marksFilter.subject;
      const { data } = await getTeacherMarks(params);
      setMarks(data);
    } catch {
      toast.error('Failed to query sessional marks');
    } finally {
      setMarksLoading(false);
    }
  }, [marksFilter]);

  const loadMaterials = useCallback(async () => {
    setMaterialsLoading(true);
    try {
      const params = {};
      if (materialsFilter.category) params.category = materialsFilter.category;
      if (materialsFilter.semester) params.semester = materialsFilter.semester;
      if (materialsFilter.subject) params.subject = materialsFilter.subject;
      if (materialsFilter.search) params.search = materialsFilter.search;
      const { data } = await getMaterials(params);
      setMaterials(data);
    } catch {
      toast.error('Failed to load portal materials');
    } finally {
      setMaterialsLoading(false);
    }
  }, [materialsFilter]);

  const handleDownload = async (file) => {
    try {
      const response = await downloadMaterialFile(file._id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', file.fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download study resource');
    }
  };

  useEffect(() => {
    if (activeTab === 'dashboard') loadDashboard();
    if (activeTab === 'students') loadStudents();
    if (activeTab === 'marks') {
      loadMarks();
      loadAllStudents();
    }
    if (activeTab === 'materials') {
      loadMaterials();
    }
  }, [activeTab, loadDashboard, loadStudents, loadMarks, loadAllStudents, loadMaterials]);

  // Student CRUD submit
  const handleSubmit = async (form) => {
    try {
      if (modal.data) {
        await updateTeacherStudent(modal.data._id, form);
        toast.success('Student record updated!');
      } else {
        await createTeacherStudent(form);
        toast.success('Student added successfully!');
      }
      setModal({ open: false, data: null });
      loadStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving student');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteTeacherStudent(id);
      toast.success('Student record deleted');
      loadStudents();
    } catch {
      toast.error('Error deleting student');
    }
  };

  // Marks CRUD submit
  const handleMarkSubmit = async (form) => {
    try {
      if (marksModal.data) {
        await updateMark(marksModal.data._id, {
          subjectName: form.subjectName,
          subjectType: form.subjectType,
          marksObtained: form.marksObtained,
          remarks: form.remarks
        });
        toast.success('Grades entry updated successfully!');
      } else {
        await addMark(form);
        toast.success('Subject marks entry added!');
      }
      setMarksModal({ open: false, data: null });
      await loadMarks();
      
      // Update details overlay if open
      if (selectedStudentMarks?.student?._id) {
        const refreshed = marks.find((m) => m.student?._id === selectedStudentMarks.student?._id);
        if (refreshed) setSelectedStudentMarks(refreshed);
      }
      return {};
    } catch (err) {
      const msg = err.response?.data?.message || 'Error saving marks';
      toast.error(msg);
      return { error: msg };
    }
  };

  const handleMarkDelete = async (id) => {
    try {
      await deleteMark(id);
      toast.success('Mark entry deleted');
      loadMarks();
      setSelectedStudentMarks(null);
    } catch {
      toast.error('Error deleting sessional score');
    }
  };

  // Drag and Drop File Handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setUploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  // Upload Study Material Submission
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      toast.warning('Please select or drag a file to upload');
      return;
    }
    if (!uploadTitle || !uploadSubject || !uploadSemester || !uploadCategory) {
      toast.warning('Please fill in all required file fields');
      return;
    }

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('title', uploadTitle);
    formData.append('description', uploadDesc);
    formData.append('subject', uploadSubject);
    formData.append('semester', Number(uploadSemester));
    formData.append('category', uploadCategory);

    setUploading(true);
    setUploadProgress(0);

    try {
      await uploadMaterial(formData, (progressEvent) => {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(percent);
      });
      toast.success('Study material uploaded successfully!');
      setUploadFile(null);
      setUploadTitle('');
      setUploadDesc('');
      setUploadSubject('');
      setUploadSemester('');
      setUploadCategory('Notes');
      loadMaterials();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  // Delete Study Material
  const handleDeleteMaterial = async () => {
    if (!materialToDelete) return;
    try {
      await deleteMaterial(materialToDelete);
      toast.success('Study resource deleted');
      setMaterialToDelete(null);
      loadMaterials();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Deletion failed');
    }
  };

  // Human Readable File Size
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // File Icon Helper
  const getFileIcon = (type) => {
    const ext = type?.toLowerCase();
    if (ext === 'pdf') return '📕';
    if (['doc', 'docx'].includes(ext)) return '📘';
    if (['ppt', 'pptx'].includes(ext)) return '📙';
    if (['png', 'jpg', 'jpeg', 'gif', 'svg'].includes(ext)) return '🖼️';
    if (['xls', 'xlsx'].includes(ext)) return '📗';
    return '📄';
  };

  return (
    <div className="dashboard-layout">
      <Sidebar items={SIDEBAR_ITEMS} activeTab={activeTab} setActiveTab={(tab) => {
        if (tab === 'change-password') { setChangePwdOpen(true); return; }
        if (tab === 'change-email') { setChangeEmailOpen(true); return; }
        setActiveTab(tab);
        setSearch('');
      }} />
      
      <div className="main-content">

        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <>
            <div className="page-header">
              <h2>Faculty Desk</h2>
              <p>Manage courses, sessional grades, and class records</p>
            </div>
            
            <div className="page-body">
              {/* Animated Welcome Banner */}
              <div className="welcome-banner">
                <div className="welcome-text">
                  <h1>Welcome, Prof. {user?.name}!</h1>
                  <p>
                    Track student classroom attendance, assign internal session scores, 
                    and upload lecture notes or assignments for students to access.
                  </p>
                </div>
                <div className="welcome-meta">
                  <div className="welcome-date">
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                  <span className="welcome-badge">Department Faculty</span>
                </div>
              </div>

              {/* Modern KPI Metrics Row */}
              {!stats ? <div className="loading"><div className="loading-spinner"></div>Loading statistics…</div> : (
                <div className="kpi-grid">
                  <div className="kpi-card">
                    <div className="kpi-icon">👥</div>
                    <div className="kpi-info">
                      <div className="kpi-label">Active Students</div>
                      <div className="kpi-value">{stats.totalStudents}</div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-icon">📊</div>
                    <div className="kpi-info">
                      <div className="kpi-label">Avg Attendance</div>
                      <div className="kpi-value">{stats.avgAttendance}%</div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-icon">📚</div>
                    <div className="kpi-info">
                      <div className="kpi-label">Active Batches</div>
                      <div className="kpi-value">{stats.semesterBreakdown?.length || 0} Sems</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Control Desk Operations Grid */}
              <div className="panel-container">
                <div className="panel-header">
                  <span className="panel-title"><span className="panel-icon">⚙️</span> Control Desk</span>
                </div>
                
                <div className="quick-actions-grid" style={{ marginBottom: 0 }}>
                  <div className="quick-action-card" onClick={() => { setActiveTab('students'); setModal({ open: true, data: null }); }}>
                    <div className="action-icon">👨‍🎓</div>
                    <div className="action-title">Enrol Student</div>
                    <div className="action-desc">Link a student profile to student rosters and active batches.</div>
                  </div>

                  <div className="quick-action-card purple" onClick={() => { setActiveTab('marks'); loadAllStudents(); setMarksModal({ open: true, data: null }); }}>
                    <div className="action-icon">📝</div>
                    <div className="action-title">Register Grades</div>
                    <div className="action-desc">Add marks for sessional internal exams, class tests, and labs.</div>
                  </div>

                  <div className="quick-action-card teal" onClick={() => setActiveTab('materials')}>
                    <div className="action-icon">📤</div>
                    <div className="action-title">Upload Lecture File</div>
                    <div className="action-desc">Instantly publish notes, PPT, or syllabus resources for batches.</div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* STUDENTS TAB */}
        {activeTab === 'students' && (
          <>
            <div className="page-header">
              <h2>Class Roster</h2>
              <p>Verify attendance rates, contact details, and semester streams</p>
            </div>
            
            <div className="page-body">
              <div className="table-container">
                <div className="table-header">
                  <span className="table-title">Registered Students ({students.length})</span>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <input className="search-input" placeholder="🔍 Search name, roll…" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && loadStudents()} />
                    <select className="filter-select" style={{ width: 140 }} value={semFilter} onChange={e => setSemFilter(e.target.value)}>
                      <option value="">All Semesters</option>
                      {[1,2,3,4,5,6].map(s => <option key={s} value={s}>Semester {s}</option>)}
                    </select>
                    <button className="btn btn-secondary btn-sm" onClick={loadStudents}>Search</button>
                    <button className="btn btn-primary" onClick={() => setModal({ open: true, data: null })}>+ Add Student</button>
                  </div>
                </div>
                {students.length === 0 ? (
                  <div className="empty-state"><div className="icon">👨‍🎓</div><p>No student accounts found</p></div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Roll Number</th>
                          <th>Semester</th>
                          <th>Contact Phone</th>
                          <th>Attendance Status</th>
                          <th>Result</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map(s => (
                          <tr key={s._id}>
                            <td>
                              <strong>{s.studentName}</strong>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>{s.email}</div>
                            </td>
                            <td style={{ color: 'var(--text-secondary)' }}>{s.rollNumber}</td>
                            <td>Semester {s.semester}</td>
                            <td style={{ color: 'var(--text-secondary)' }}>{s.phone}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <strong>{s.attendance}%</strong>
                                <div className="progress-bar" style={{ width: 60 }}>
                                  <div className="progress-fill" style={{ width: `${s.attendance}%`, background: s.attendance >= 75 ? 'var(--accent-teal)' : 'var(--danger)' }} />
                                </div>
                              </div>
                            </td>
                            <td><span className={`badge badge-${(s.result || 'pending').toLowerCase()}`}>{s.result}</span></td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button className="btn-icon" onClick={() => setModal({ open: true, data: s })}>✏️</button>
                                <button className="btn-icon danger" onClick={() => setConfirm({ open: true, id: s._id })}>🗑️</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* STUDY MATERIALS TAB (NEW TEACHER INTERFACE) */}
        {activeTab === 'materials' && (
          <>
            <div className="page-header">
              <h2>Study Materials</h2>
              <p>Manage assignments, notes, and resources for student batches</p>
            </div>
            
            <div className="page-body">
              <div className="study-materials-layout">
                {/* Drag & Drop Upload Zone + Form */}
                <div className="panel-container">
                  <div className="panel-header">
                    <span className="panel-title">📤 Upload New Resource</span>
                    <span className="badge badge-distinction">Faculty Storage</span>
                  </div>
                  
                  <form onSubmit={handleUploadSubmit}>
                    <div
                      className={`upload-zone ${dragActive ? 'active' : ''}`}
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current.click()}
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleFileChange}
                        required={!uploadFile}
                      />
                      <div className="upload-zone-icon">📥</div>
                      {uploadFile ? (
                        <div>
                          <h3>Selected File: {uploadFile.name}</h3>
                          <p>Size: {formatBytes(uploadFile.size)} • Type: {uploadFile.type || 'Unknown'}</p>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ marginTop: 12 }}
                            onClick={(e) => { e.stopPropagation(); setUploadFile(null); }}
                          >
                            Remove File
                          </button>
                        </div>
                      ) : (
                        <div>
                          <h3>Drag & Drop your study material here</h3>
                          <p>Supports PDFs, Notes, Word Docs, Presentations PPT, and Images (Max 50MB)</p>
                          <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 12 }}>
                            Browse Files
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="form-grid" style={{ marginTop: 24 }}>
                      <div className="form-group">
                        <label>Document Title *</label>
                        <input
                          type="text"
                          placeholder="e.g. Database Systems Lecture 1"
                          value={uploadTitle}
                          onChange={e => setUploadTitle(e.target.value)}
                          required
                        />
                      </div>
                      
                      <div className="form-group">
                        <label>Subject Code / Name *</label>
                        <input
                          type="text"
                          placeholder="e.g. CS-301 DBMS"
                          value={uploadSubject}
                          onChange={e => setUploadSubject(e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Target Semester *</label>
                        <select
                          value={uploadSemester}
                          onChange={e => setUploadSemester(e.target.value)}
                          required
                        >
                          <option value="">Select Semester</option>
                          {[1,2,3,4,5,6].map(sem => <option key={sem} value={sem}>Semester {sem}</option>)}
                        </select>
                      </div>

                      <div className="form-group">
                        <label>Material Category *</label>
                        <select
                          value={uploadCategory}
                          onChange={e => setUploadCategory(e.target.value)}
                          required
                        >
                          {['Notes', 'Assignment', 'Syllabus', 'Question Paper', 'Book', 'Other'].map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group full">
                        <label>Description / Instructions</label>
                        <textarea
                          placeholder="Provide files outline or homework instructions..."
                          value={uploadDesc}
                          onChange={e => setUploadDesc(e.target.value)}
                        />
                      </div>
                    </div>

                    {uploading && (
                      <div className="progress-container">
                        <div className="progress-info">
                          <span>Uploading File...</span>
                          <strong>{uploadProgress}%</strong>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${uploadProgress}%` }}></div>
                        </div>
                      </div>
                    )}

                    <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-primary" disabled={uploading}>
                        {uploading ? 'Uploading Resources…' : 'Publish Study Material'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Filter and Study Resource cards */}
                <div>
                  <div className="materials-filter-bar">
                    <input
                      className="search-input"
                      placeholder="🔍 Search materials..."
                      value={materialsFilter.search}
                      onChange={e => setMaterialsFilter(f => ({ ...f, search: e.target.value }))}
                    />

                    <input
                      className="search-input"
                      placeholder="🔍 Filter subject..."
                      value={materialsFilter.subject}
                      onChange={e => setMaterialsFilter(f => ({ ...f, subject: e.target.value }))}
                      style={{ width: 150 }}
                    />

                    <select
                      className="filter-select"
                      value={materialsFilter.semester}
                      onChange={e => setMaterialsFilter(f => ({ ...f, semester: e.target.value }))}
                    >
                      <option value="">All Semesters</option>
                      {[1,2,3,4,5,6].map(sem => <option key={sem} value={sem}>Semester {sem}</option>)}
                    </select>

                    <select
                      className="filter-select"
                      value={materialsFilter.category}
                      onChange={e => setMaterialsFilter(f => ({ ...f, category: e.target.value }))}
                    >
                      <option value="">All Categories</option>
                      {['Notes', 'Assignment', 'Syllabus', 'Question Paper', 'Book', 'Other'].map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>

                    <button className="btn btn-secondary btn-sm" onClick={loadMaterials}>Search</button>
                  </div>

                  <div style={{ marginTop: 24 }}>
                    {materialsLoading ? (
                      <div className="loading"><div className="loading-spinner"></div>Querying resources…</div>
                    ) : materials.length === 0 ? (
                      <div className="empty-state">
                        <div className="icon">📚</div>
                        <p>No study resources matching filters found.</p>
                      </div>
                    ) : (
                      <div className="materials-grid">
                        {materials.map((file) => {
                          const isCreator = file.uploadedBy === user?._id;
                          return (
                            <div className="material-card" key={file._id}>
                              <div className="material-card-header">
                                <div className="material-icon-wrap">
                                  {getFileIcon(file.fileType)}
                                </div>
                                <span className="material-category-tag">{file.category}</span>
                              </div>

                              <div className="material-card-body">
                                <div className="material-title">{file.title}</div>
                                <div className="material-description">{file.description || 'No description provided.'}</div>
                              </div>

                              <div className="material-meta-list">
                                <div className="material-meta-item">
                                  <span>Subject:</span> <strong>{file.subject}</strong>
                                </div>
                                <div className="material-meta-item">
                                  <span>Semester:</span> <strong>Sem {file.semester}</strong>
                                </div>
                                <div className="material-meta-item">
                                  <span>Size:</span> <strong>{formatBytes(file.fileSize)}</strong>
                                </div>
                                <div className="material-meta-item">
                                  <span>Publisher:</span> <strong>{file.uploadedByName}</strong>
                                </div>
                                <div className="material-meta-item">
                                  <span>Date:</span> <strong>{new Date(file.uploadDate).toLocaleDateString()}</strong>
                                </div>
                              </div>

                              <div className="material-actions">
                                <button
                                  onClick={() => handleDownload(file)}
                                  className="btn btn-secondary btn-sm"
                                  style={{ flex: 1 }}
                                >
                                  👁️ Preview
                                </button>
                                {isCreator && (
                                  <button
                                    className="btn btn-danger btn-sm"
                                    onClick={() => setMaterialToDelete(file._id)}
                                    style={{ padding: '8px 12px' }}
                                  >
                                    🗑️ Delete
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* INTERNAL MARKS TAB */}
        {activeTab === 'marks' && (
          <>
            <div className="page-header">
              <h2>Subject Internals</h2>
              <p>Add, edit, and review student sessional scores</p>
            </div>
            
            <div className="page-body">
              <div className="table-container">
                <div className="table-header" style={{ flexWrap: 'wrap', gap: 12 }}>
                  <span className="table-title">Scores Log ({marks.length})</span>
                  
                  <select className="filter-select" style={{ width: 180 }} value={marksFilter.studentId} onChange={e => setMarksFilter(f => ({ ...f, studentId: e.target.value }))}>
                    <option value="">All Students</option>
                    {allStudents.map(s => <option key={s._id} value={s._id}>{s.studentName} ({s.rollNumber})</option>)}
                  </select>

                  <select className="filter-select" style={{ width: 140 }} value={marksFilter.semester} onChange={e => setMarksFilter(f => ({ ...f, semester: e.target.value }))}>
                    <option value="">All Semesters</option>
                    {[1,2,3,4,5,6].map(s => <option key={s} value={s}>Semester {s}</option>)}
                  </select>

                  <input className="search-input" style={{ width: 150 }} placeholder="🔍 Subject Code…" value={marksFilter.subject} onChange={e => setMarksFilter(f => ({ ...f, subject: e.target.value }))} />
                  
                  <button className="btn btn-secondary btn-sm" onClick={loadMarks}>Search</button>
                  <button className="btn btn-primary" onClick={() => { loadAllStudents(); setMarksModal({ open: true, data: null }); }}>+ Add Marks</button>
                </div>

                {marksLoading ? (
                  <div className="loading"><div className="loading-spinner"></div>Querying registry…</div>
                ) : marks.length === 0 ? (
                  <div className="empty-state">
                    <div className="icon">📝</div>
                    <p>No marks entered. Click "Add Marks" to log a student's internal score.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Student Name</th>
                          <th>Roll Number</th>
                          <th>Semester</th>
                          <th>Total Courses</th>
                          <th>Overall Percent</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {marks.map((m) => (
                          <tr key={m._id}>
                            <td><strong>{m.student?.studentName || '—'}</strong></td>
                            <td style={{ color: 'var(--text-secondary)' }}>{m.student?.rollNumber || '—'}</td>
                            <td>Semester {m.semester ?? '—'}</td>
                            <td>
                              <strong style={{ color: 'var(--accent)' }}>{m.totalSubjects ?? 0}</strong>
                              <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}> subjects</span>
                            </td>
                            <td>
                              <strong style={{ color: 'var(--accent-teal)' }}>{m.percentage ?? 0}%</strong>
                            </td>
                            <td>
                              <button className="btn btn-secondary btn-sm" onClick={() => setSelectedStudentMarks(m)}>
                                👁️ View details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

      </div>

      <StudentModal
        isOpen={modal.open}
        onClose={() => setModal({ open: false, data: null })}
        onSubmit={handleSubmit}
        student={modal.data}
        showLoginOption={true}
      />

      <ConfirmDialog
        isOpen={confirm.open}
        onClose={() => setConfirm({ open: false, id: '' })}
        onConfirm={() => handleDelete(confirm.id)}
        title="Delete Student record"
        message="Are you sure you want to permanently delete this student record? This cannot be undone."
      />

      <MarksModal
        isOpen={marksModal.open}
        onClose={() => setMarksModal({ open: false, data: null })}
        onSubmit={handleMarkSubmit}
        mark={marksModal.data}
        students={allStudents}
      />

      <ConfirmDialog
        isOpen={marksConfirm.open}
        onClose={() => setMarksConfirm({ open: false, id: '' })}
        onConfirm={() => handleMarkDelete(marksConfirm.id)}
        title="Delete Mark Entry"
        message="Are you sure you want to permanently delete this subject grade? This will recalculate the student's sessional GPA."
      />

      <ConfirmDialog
        isOpen={!!materialToDelete}
        onClose={() => setMaterialToDelete(null)}
        onConfirm={handleDeleteMaterial}
        title="Delete Study Resource"
        message="Are you sure you want to delete this file? Students will no longer be able to download it."
      />

      <ChangePasswordModal isOpen={changePwdOpen} onClose={() => setChangePwdOpen(false)} />
      <ChangeEmailModal isOpen={changeEmailOpen} onClose={() => setChangeEmailOpen(false)} />

      {/* Sessional Score Breakdown Modal Overlay */}
      {selectedStudentMarks && (
        <div className="modal-overlay" onClick={() => setSelectedStudentMarks(null)}>
          <div className="modal" style={{ maxWidth: 800 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{selectedStudentMarks.student?.studentName || 'Student Details'}</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Roll No: {selectedStudentMarks.student?.rollNumber} • Semester {selectedStudentMarks.semester}</p>
              </div>
              <button className="btn-icon" onClick={() => setSelectedStudentMarks(null)}>✕</button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(140px, 1fr))', gap: 16, padding: '24px 32px 0' }}>
              <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, padding: 14, textAlign: 'center' }}>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--accent-purple)', fontFamily: 'Space Grotesk' }}>
                  {selectedStudentMarks.totalSubjects}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>Subjects Entered</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, padding: 14, textAlign: 'center' }}>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--accent-teal)', fontFamily: 'Space Grotesk' }}>
                  {selectedStudentMarks.percentage}%
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>Cumulative Percentage</div>
              </div>
            </div>

            <div className="modal-body" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                    <th style={{ padding: '8px 12px' }}>Subject</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center' }}>Type</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center' }}>Score</th>
                    <th style={{ padding: '8px 12px' }}>Remarks</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedStudentMarks.subjects || []).map((subject) => (
                    <tr key={subject._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '12px 12px' }}><strong>{subject.subjectName}</strong></td>
                      <td style={{ padding: '12px 12px', textAlign: 'center' }}>
                        <span className={`badge ${subject.subjectType === 'Lab' ? 'badge-pass' : 'badge-distinction'}`} style={{ fontSize: '0.7rem' }}>
                          {subject.subjectType || 'Theory'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 12px', textAlign: 'center' }}>
                        <strong>{subject.marksObtained}</strong>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}> / {subject.totalMarks || (subject.subjectType === 'Lab' ? 25 : 40)}</span>
                      </td>
                      <td style={{ padding: '12px 12px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{subject.remarks || '—'}</td>
                      <td style={{ padding: '12px 12px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button
                            className="btn-icon btn-sm"
                            title="Edit Score"
                            onClick={() => {
                              setMarksModal({
                                open: true,
                                data: {
                                  _id: subject._id,
                                  subjectName: subject.subjectName,
                                  subjectType: subject.subjectType,
                                  marksObtained: subject.marksObtained,
                                  totalMarks: subject.totalMarks,
                                  semester: subject.semester ?? selectedStudentMarks.semester,
                                  remarks: subject.remarks,
                                  student: selectedStudentMarks.student,
                                  studentName: selectedStudentMarks.student?.studentName,
                                  rollNumber: selectedStudentMarks.student?.rollNumber
                                }
                              });
                            }}
                          >✏️</button>
                          <button
                            className="btn-icon danger btn-sm"
                            title="Delete Score"
                            onClick={() => setMarksConfirm({ open: true, id: String(subject._id) })}
                          >🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary btn-sm" onClick={() => setSelectedStudentMarks(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
