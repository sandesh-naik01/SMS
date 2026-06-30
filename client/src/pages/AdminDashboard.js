import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import Sidebar from '../components/Sidebar';
import StudentModal from '../components/StudentModal';
import TeacherModal from '../components/TeacherModal';
import ConfirmDialog from '../components/ConfirmDialog';
import ChangePasswordModal from '../components/ChangePasswordModal';
import ChangeEmailModal from '../components/ChangeEmailModal';
import { useAuth } from '../context/AuthContext';
import {
  getAdminDashboard, getAdminStudents, createAdminStudent, updateAdminStudent, deleteAdminStudent,
  getTeachers, createTeacher, updateTeacher, deleteTeacher,
  getAdminMarks, getMaterials, deleteMaterial, downloadMaterialFile
} from '../utils/api';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'students', icon: '👨‍🎓', label: 'Students' },
  { id: 'teachers', icon: '👩‍🏫', label: 'Teachers' },
  { id: 'marks', icon: '📝', label: 'Internal Marks' },
  { id: 'materials', icon: '📚', label: 'Study Materials' },
  { id: 'change-password', icon: '🔒', label: 'Change Password' },
  { id: 'change-email', icon: '✉️', label: 'Change Email' },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [studentModal, setStudentModal] = useState({ open: false, data: null });
  const [teacherModal, setTeacherModal] = useState({ open: false, data: null });
  const [confirm, setConfirm] = useState({ open: false, type: '', id: '' });
  const [changePwdOpen, setChangePwdOpen] = useState(false);
  const [changeEmailOpen, setChangeEmailOpen] = useState(false);

  // Study Materials State
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsFilter, setMaterialsFilter] = useState({ category: '', semester: '', subject: '', search: '' });
  const [materialToDelete, setMaterialToDelete] = useState(null);

  // Internal Marks state
  const [adminMarks, setAdminMarks] = useState([]);
  const [adminMarksLoading, setAdminMarksLoading] = useState(false);
  const [marksFilter, setMarksFilter] = useState({ studentName: '', semester: '', subject: '' });
  const [selectedMark, setSelectedMark] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      const { data } = await getAdminDashboard();
      setStats(data);
    } catch {
      toast.error('Failed to load dashboard statistics');
    }
  }, []);

  const loadStudents = useCallback(async () => {
    try {
      const { data } = await getAdminStudents();
      setStudents(data);
    } catch {
      toast.error('Failed to load student records');
    }
  }, []);

  const loadTeachers = useCallback(async () => {
    try {
      const { data } = await getTeachers();
      setTeachers(data);
    } catch {
      toast.error('Failed to load teacher list');
    }
  }, []);

  const loadAdminMarks = useCallback(async () => {
    setAdminMarksLoading(true);
    try {
      const params = {};
      if (marksFilter.semester) params.semester = marksFilter.semester;
      if (marksFilter.subject) params.subject = marksFilter.subject;
      const { data } = await getAdminMarks(params);
      setAdminMarks(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to load mark lists');
    } finally {
      setAdminMarksLoading(false);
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
      toast.error('Failed to load study materials');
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
    if (activeTab === 'dashboard') {
      loadDashboard();
      loadStudents(); // used for recent activities
    }
    if (activeTab === 'students') loadStudents();
    if (activeTab === 'teachers') loadTeachers();
    if (activeTab === 'marks') loadAdminMarks();
    if (activeTab === 'materials') loadMaterials();
  }, [activeTab, loadDashboard, loadStudents, loadTeachers, loadAdminMarks, loadMaterials]);

  // Student CRUD
  const handleStudentSubmit = async (form) => {
    try {
      if (studentModal.data) {
        await updateAdminStudent(studentModal.data._id, form);
        toast.success('Student record updated successfully!');
      } else {
        await createAdminStudent(form);
        toast.success('New student added successfully!');
      }
      setStudentModal({ open: false, data: null });
      loadStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving student');
    }
  };

  const handleDeleteStudent = async (id) => {
    try {
      await deleteAdminStudent(id);
      toast.success('Student record deleted');
      loadStudents();
    } catch {
      toast.error('Error deleting student');
    }
  };

  // Teacher CRUD
  const handleTeacherSubmit = async (form) => {
    try {
      if (teacherModal.data) {
        await updateTeacher(teacherModal.data._id, form);
        toast.success('Teacher account updated!');
      } else {
        await createTeacher(form);
        toast.success('New teacher account created!');
      }
      setTeacherModal({ open: false, data: null });
      loadTeachers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving teacher');
    }
  };

  const handleDeleteTeacher = async (id) => {
    try {
      await deleteTeacher(id);
      toast.success('Teacher account deleted');
      loadTeachers();
    } catch {
      toast.error('Error deleting teacher');
    }
  };

  // Delete Study Material
  const handleDeleteMaterial = async () => {
    if (!materialToDelete) return;
    try {
      await deleteMaterial(materialToDelete);
      toast.success('Study material deleted from portal');
      setMaterialToDelete(null);
      loadMaterials();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error deleting file');
    }
  };

  const filteredStudents = students.filter(s =>
    s.studentName?.toLowerCase().includes(search.toLowerCase()) ||
    s.rollNumber?.toLowerCase().includes(search.toLowerCase()) ||
    s.email?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredTeachers = teachers.filter(t =>
    t.name?.toLowerCase().includes(search.toLowerCase()) ||
    t.email?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredAdminMarks = marksFilter.studentName
    ? adminMarks.filter(m =>
        m.student?.studentName?.toLowerCase().includes(marksFilter.studentName.toLowerCase()) ||
        m.student?.rollNumber?.toLowerCase().includes(marksFilter.studentName.toLowerCase())
      )
    : adminMarks;

  const pctColor = (pct) => Number(pct) >= 70 ? 'var(--accent-teal)' : Number(pct) >= 40 ? 'var(--warn)' : 'var(--danger)';

  // Format File Size
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // File Type Icon Helper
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
              <h2>Overview Control</h2>
              <p>Academic Department Administrative Desk</p>
            </div>
            
            <div className="page-body">
              {/* Animated Welcome Banner */}
              <div className="welcome-banner">
                <div className="welcome-text">
                  <h1>Welcome back, {user?.name}!</h1>
                  <p>
                    Manage records, verify student internals, assign teaching staff credentials, 
                    and clean deprecated study files in real-time.
                  </p>
                </div>
                <div className="welcome-meta">
                  <div className="welcome-date">
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                  <span className="welcome-badge">Department Head</span>
                </div>
              </div>

              {/* Modern KPI Metrics Row */}
              {!stats ? <div className="loading"><div className="loading-spinner"></div>Loading statistics…</div> : (
                <div className="kpi-grid">
                  <div className="kpi-card">
                    <div className="kpi-icon">👨‍🎓</div>
                    <div className="kpi-info">
                      <div className="kpi-label">Students</div>
                      <div className="kpi-value">{stats.totalStudents}</div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-icon">👩‍🏫</div>
                    <div className="kpi-info">
                      <div className="kpi-label">Faculty</div>
                      <div className="kpi-value">{stats.totalTeachers}</div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-icon">✅</div>
                    <div className="kpi-info">
                      <div className="kpi-label">Passed</div>
                      <div className="kpi-value">{stats.passCount}</div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-icon">⭐</div>
                    <div className="kpi-info">
                      <div className="kpi-label">Distinctions</div>
                      <div className="kpi-value">{stats.distinctionCount}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Control Desk Actions Grid */}
              <div className="panel-container">
                <div className="panel-header">
                  <span className="panel-title"><span className="panel-icon">⚙️</span> Control Desk Operations</span>
                </div>
                
                <div className="quick-actions-grid" style={{ marginBottom: 0 }}>
                  <div className="quick-action-card" onClick={() => { setActiveTab('students'); setStudentModal({ open: true, data: null }); }}>
                    <div className="action-icon">👨‍🎓</div>
                    <div className="action-title">Enroll Student</div>
                    <div className="action-desc">Add a new student profile and trigger instant login account generation.</div>
                  </div>

                  <div className="quick-action-card purple" onClick={() => { setActiveTab('teachers'); setTeacherModal({ open: true, data: null }); }}>
                    <div className="action-icon">👩‍🏫</div>
                    <div className="action-title">Register Teacher</div>
                    <div className="action-desc">Add a new faculty account to enable sessional scores entry.</div>
                  </div>

                  <div className="quick-action-card teal" onClick={() => setActiveTab('materials')}>
                    <div className="action-icon">📚</div>
                    <div className="action-title">Study Resources</div>
                    <div className="action-desc">Review and manage PDF syllabus files, class notes, and resources.</div>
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
              <h2>Student Directory</h2>
              <p>Verify details, modify semesters, and search logs</p>
            </div>
            
            <div className="page-body">
              <div className="table-container">
                <div className="table-header">
                  <span className="table-title">All Students ({filteredStudents.length})</span>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <input className="search-input" placeholder="🔍 Search name, roll, email…" value={search} onChange={e => setSearch(e.target.value)} />
                    <button className="btn btn-primary" onClick={() => setStudentModal({ open: true, data: null })}>+ Add Student</button>
                  </div>
                </div>
                {filteredStudents.length === 0 ? (
                  <div className="empty-state"><div className="icon">👨‍🎓</div><p>No students found</p></div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Roll Number</th>
                          <th>Semester</th>
                          <th>Email</th>
                          <th>Attendance</th>
                          <th>Result</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStudents.map(s => (
                          <tr key={s._id}>
                            <td><strong>{s.studentName}</strong></td>
                            <td style={{ color: 'var(--text-secondary)' }}>{s.rollNumber}</td>
                            <td>Semester {s.semester}</td>
                            <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{s.email}</td>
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
                                <button className="btn-icon" onClick={() => setStudentModal({ open: true, data: s })} title="Edit">✏️</button>
                                <button className="btn-icon danger" onClick={() => setConfirm({ open: true, type: 'student', id: s._id })} title="Delete">🗑️</button>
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

        {/* TEACHERS TAB */}
        {activeTab === 'teachers' && (
          <>
            <div className="page-header">
              <h2>Faculty Directory</h2>
              <p>Configure teacher login credentials and access levels</p>
            </div>
            
            <div className="page-body">
              <div className="table-container">
                <div className="table-header">
                  <span className="table-title">Teachers ({filteredTeachers.length})</span>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <input className="search-input" placeholder="🔍 Search name, email…" value={search} onChange={e => setSearch(e.target.value)} />
                    <button className="btn btn-primary" onClick={() => setTeacherModal({ open: true, data: null })}>+ Add Teacher</button>
                  </div>
                </div>
                {filteredTeachers.length === 0 ? (
                  <div className="empty-state"><div className="icon">👩‍🏫</div><p>No teachers registered yet</p></div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email Address</th>
                          <th>Contact Phone</th>
                          <th>Status</th>
                          <th>Registered</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTeachers.map(t => (
                          <tr key={t._id}>
                            <td><strong>{t.name}</strong></td>
                            <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{t.email}</td>
                            <td style={{ color: 'var(--text-secondary)' }}>{t.phone || '—'}</td>
                            <td><span className={`badge badge-${t.isActive ? 'active' : 'inactive'}`}>{t.isActive ? 'Active' : 'Inactive'}</span></td>
                            <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{new Date(t.createdAt).toLocaleDateString()}</td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button className="btn-icon" onClick={() => setTeacherModal({ open: true, data: t })}>✏️</button>
                                <button className="btn-icon danger" onClick={() => setConfirm({ open: true, type: 'teacher', id: t._id })}>🗑️</button>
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

        {/* STUDY MATERIALS TAB (NEW ADMIN ACCESS) */}
        {activeTab === 'materials' && (
          <>
            <div className="page-header">
              <h2>Study Materials</h2>
              <p>Manage all files, notes, documents, and syllabus documents uploaded by faculty</p>
            </div>
            
            <div className="page-body">
              <div className="materials-filter-bar">
                <input
                  className="search-input"
                  placeholder="🔍 Search files..."
                  value={materialsFilter.search}
                  onChange={e => setMaterialsFilter(f => ({ ...f, search: e.target.value }))}
                />
                
                <input
                  className="search-input"
                  placeholder="🔍 Filter subject..."
                  value={materialsFilter.subject}
                  onChange={e => setMaterialsFilter(f => ({ ...f, subject: e.target.value }))}
                  style={{ width: 160 }}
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
                
                <button className="btn btn-secondary btn-sm" onClick={loadMaterials}>Apply Filters</button>
              </div>

              <div style={{ marginTop: 24 }}>
                {materialsLoading ? (
                  <div className="loading"><div className="loading-spinner"></div>Querying resources…</div>
                ) : materials.length === 0 ? (
                  <div className="empty-state">
                    <div className="icon">📚</div>
                    <p>No study materials match your search parameters.</p>
                  </div>
                ) : (
                  <div className="materials-grid">
                    {materials.map((file) => (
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
                            <span>Uploaded By:</span> <strong>{file.uploadedByName}</strong>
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
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => setMaterialToDelete(file._id)}
                            style={{ padding: '8px 12px' }}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* INTERNAL MARKS TAB */}
        {activeTab === 'marks' && (
          <>
            <div className="page-header">
              <h2>Internal Marks Desk</h2>
              <p>View and analyze subject-wise internal mark list entries</p>
            </div>
            
            <div className="page-body">
              <div className="table-container">
                <div className="table-header" style={{ flexWrap: 'wrap', gap: 12 }}>
                  <span className="table-title">Grouped Marks ({filteredAdminMarks.length})</span>
                  <input
                    className="search-input"
                    style={{ width: 180 }}
                    placeholder="🔍 Student name/roll..."
                    value={marksFilter.studentName}
                    onChange={e => setMarksFilter(f => ({ ...f, studentName: e.target.value }))}
                  />
                  <input
                    className="search-input"
                    style={{ width: 140 }}
                    placeholder="🔍 Subject name..."
                    value={marksFilter.subject}
                    onChange={e => setMarksFilter(f => ({ ...f, subject: e.target.value }))}
                  />
                  <select
                    className="filter-select"
                    value={marksFilter.semester}
                    onChange={e => setMarksFilter(f => ({ ...f, semester: e.target.value }))}
                  >
                    <option value="">All Semesters</option>
                    {[1,2,3,4,5,6].map(sem => <option key={sem} value={sem}>Semester {sem}</option>)}
                  </select>
                  <button className="btn btn-primary btn-sm" onClick={loadAdminMarks}>Search</button>
                </div>

                {adminMarksLoading ? (
                  <div className="loading"><div className="loading-spinner"></div>Querying database…</div>
                ) : filteredAdminMarks.length === 0 ? (
                  <div className="empty-state">
                    <div className="icon">📝</div>
                    <p>No marks matching filters found.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Roll No.</th>
                          <th>Semester</th>
                          <th>Subjects</th>
                          <th>Marks Sum</th>
                          <th>Overall Percent</th>
                          <th>Entered By</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAdminMarks.map(m => {
                          const pct = m.percentage ?? 0;
                          const pc = pctColor(pct);
                          return (
                            <tr key={m._id}>
                              <td><strong>{m.student?.studentName || '—'}</strong></td>
                              <td style={{ color: 'var(--text-secondary)' }}>{m.student?.rollNumber || '—'}</td>
                              <td>Semester {m.semester ?? '—'}</td>
                              <td>
                                <strong style={{ color: 'var(--accent)' }}>{m.totalSubjects ?? 0}</strong>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}> courses</span>
                              </td>
                              <td>
                                <strong>{m.obtainedMarks ?? 0}</strong>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}> / {m.totalMarks ?? 0}</span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <strong style={{ color: pc }}>{pct}%</strong>
                                  <div className="progress-bar" style={{ width: 50 }}>
                                    <div className="progress-fill" style={{ width: `${Math.min(pct, 100)}%`, background: pc }} />
                                  </div>
                                </div>
                              </td>
                              <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{m.enteredBy || '—'}</td>
                              <td>
                                <button className="btn btn-secondary btn-sm" onClick={() => setSelectedMark(m)}>
                                  👁️ Details
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

      </div>

      {/* Modals */}
      <StudentModal
        isOpen={studentModal.open}
        onClose={() => setStudentModal({ open: false, data: null })}
        onSubmit={handleStudentSubmit}
        student={studentModal.data}
        showLoginOption={true}
      />
      
      <TeacherModal
        isOpen={teacherModal.open}
        onClose={() => setTeacherModal({ open: false, data: null })}
        onSubmit={handleTeacherSubmit}
        teacher={teacherModal.data}
      />

      <ConfirmDialog
        isOpen={confirm.open}
        onClose={() => setConfirm({ open: false, type: '', id: '' })}
        onConfirm={() => confirm.type === 'student' ? handleDeleteStudent(confirm.id) : handleDeleteTeacher(confirm.id)}
        title={`Delete ${confirm.type === 'student' ? 'Student Profile' : 'Teacher Account'}`}
        message={`This action cannot be undone. All linked login accounts and metrics for this record will be permanently deleted.`}
      />

      <ConfirmDialog
        isOpen={!!materialToDelete}
        onClose={() => setMaterialToDelete(null)}
        onConfirm={handleDeleteMaterial}
        title="Delete Study Material"
        message="Are you sure you want to permanently delete this study material file? This will remove it from the server."
      />

      <ChangePasswordModal isOpen={changePwdOpen} onClose={() => setChangePwdOpen(false)} />
      <ChangeEmailModal isOpen={changeEmailOpen} onClose={() => setChangeEmailOpen(false)} />

      {/* Subject Marks View Modal */}
      {selectedMark && (
        <div className="modal-overlay" onClick={() => setSelectedMark(null)}>
          <div className="modal" style={{ maxWidth: 700 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{selectedMark.student?.studentName}</h2>
                <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                  Roll: {selectedMark.student?.rollNumber} &nbsp;•&nbsp; Semester {selectedMark.semester}
                </p>
              </div>
              <button className="btn-icon" onClick={() => setSelectedMark(null)}>✕</button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, padding: '24px 32px 0' }}>
              <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, padding: 14, textAlign: 'center' }}>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--accent-purple)', fontFamily: 'Space Grotesk' }}>
                  {selectedMark.totalSubjects}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>Subjects</div>
              </div>
              
              <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, padding: 14, textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent)', fontFamily: 'Space Grotesk', paddingTop: 4 }}>
                  {selectedMark.obtainedMarks} / {selectedMark.totalMarks}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>Total Marks</div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, padding: 14, textAlign: 'center' }}>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: pctColor(selectedMark.percentage), fontFamily: 'Space Grotesk' }}>
                  {selectedMark.percentage}%
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>Percentage</div>
              </div>
            </div>

            <div className="modal-body">
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)', marginBottom: 12, letterSpacing: 1, textTransform: 'uppercase' }}>
                Subject Details
              </div>
              <table style={{ width: '100%' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                    <th style={{ padding: '8px 12px' }}>Subject</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center' }}>Type</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center' }}>Score</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center' }}>%</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedMark.subjects || []).map((sub, i) => {
                    const subPct = sub.totalMarks ? ((sub.marksObtained / sub.totalMarks) * 100).toFixed(1) : '0';
                    return (
                      <tr key={sub._id || i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '12px 12px' }}><strong>{sub.subjectName}</strong></td>
                        <td style={{ padding: '12px 12px', textAlign: 'center' }}>
                          <span className={`badge ${sub.subjectType === 'Lab' ? 'badge-pass' : 'badge-distinction'}`} style={{ fontSize: '0.7rem' }}>
                            {sub.subjectType || 'Theory'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 12px', textAlign: 'center' }}>
                          <strong>{sub.marksObtained}</strong>
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}> / {sub.totalMarks || (sub.subjectType === 'Lab' ? 25 : 40)}</span>
                        </td>
                        <td style={{ padding: '12px 12px', textAlign: 'center', color: pctColor(subPct), fontWeight: 700 }}>
                          {subPct}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              {selectedMark.enteredBy && (
                <div style={{ marginTop: 16, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Marks entry created by: <strong style={{ color: 'var(--text-secondary)' }}>{selectedMark.enteredBy}</strong>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary btn-sm" onClick={() => setSelectedMark(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
