import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import Sidebar from '../components/Sidebar';
import ChangePasswordModal from '../components/ChangePasswordModal';
import ChangeEmailModal from '../components/ChangeEmailModal';
import SubjectDetailModal from '../components/SubjectDetailModal';
import { getStudentProfile, getStudentMarks, getMaterials, downloadMaterialFile } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const SIDEBAR_ITEMS = [
  { id: 'profile', icon: '👤', label: 'My Profile' },
  { id: 'academics', icon: '📚', label: 'Academics' },
  { id: 'marks', icon: '📝', label: 'Internal Marks' },
  { id: 'materials', icon: '📚', label: 'Study Materials' },
  { id: 'change-password', icon: '🔒', label: 'Change Password' },
  { id: 'change-email', icon: '✉️', label: 'Change Email' },
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [changePwdOpen, setChangePwdOpen] = useState(false);
  const [changeEmailOpen, setChangeEmailOpen] = useState(false);

  // Internal marks state
  const [marks, setMarks] = useState([]);
  const [marksLoading, setMarksLoading] = useState(false);
  const [selectedMark, setSelectedMark] = useState(null);
  const [semFilter, setSemFilter] = useState('');

  // Study Materials State
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsFilter, setMaterialsFilter] = useState({ category: '', semester: '', subject: '', search: '' });

  const loadProfile = useCallback(async () => {
    try {
      const { data } = await getStudentProfile();
      setProfile(data);
      // Pre-set materials semester filter to student's semester by default
      if (data && data.semester) {
        setMaterialsFilter(f => ({ ...f, semester: String(data.semester) }));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMarks = useCallback(async () => {
    setMarksLoading(true);
    try {
      const { data } = await getStudentMarks();
      setMarks(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load marks');
    } finally {
      setMarksLoading(false);
    }
  }, []);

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
      toast.error('Failed to download study material');
    }
  };

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (activeTab === 'marks' || activeTab === 'academics') loadMarks();
    if (activeTab === 'materials') loadMaterials();
  }, [activeTab, loadMarks, loadMaterials]);

  const initial = user?.name?.[0]?.toUpperCase() || 'S';

  const resultColor = {
    Pass: 'var(--accent-teal)', Fail: 'var(--danger)',
    Distinction: 'var(--accent-purple)', Pending: 'var(--warn)'
  };

  // Compute marks summary
  const filteredMarks = semFilter
    ? marks.filter(m => String(m.semester) === semFilter)
    : marks;

  const totalObtained = filteredMarks.reduce((sum, m) => sum + m.marksObtained, 0);
  const totalMax = filteredMarks.reduce((sum, m) => {
    if (m.subjectType === 'Lab') return sum + 25;
    return sum + 40;
  }, 0);
  const overallPct = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(1) : 0;

  const gradeLabel = (pct) =>
    pct >= 90 ? 'A+' : pct >= 75 ? 'A' : pct >= 60 ? 'B' : pct >= 45 ? 'C' : 'D';

  const gradeColor = (pct) =>
    pct >= 75 ? 'var(--accent-teal)' : pct >= 45 ? 'var(--warn)' : 'var(--danger)';

  const pctColor = (pct) =>
    pct >= 70 ? 'var(--accent-teal)' : pct >= 40 ? 'var(--warn)' : 'var(--danger)';

  // Get unique semesters from marks
  const semesters = [...new Set(marks.map(m => m.semester))].sort();

  // Format File Size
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
      }} />
      
      <div className="main-content">

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <>
            <div className="page-header">
              <h2>My Profile</h2>
              <p>Your academic identity information</p>
            </div>
            
            <div className="page-body">
              {loading ? (
                <div className="loading"><div className="loading-spinner"></div>Loading profile…</div>
              ) : !profile ? (
                <div className="empty-state">
                  <div className="icon">⚠️</div>
                  <p>Profile not linked. Please contact your Department Admin.</p>
                </div>
              ) : (
                <>
                  {/* Welcome Banner */}
                  <div className="welcome-banner">
                    <div className="welcome-text">
                      <h1>Welcome back, {profile.studentName}!</h1>
                      <p>
                        Review your internal sessional scores, check attendance progress, 
                        and access study materials uploaded by your course faculty.
                      </p>
                    </div>
                    <div className="welcome-meta">
                      <div className="welcome-date">
                        Semester {profile.semester}
                      </div>
                      <span className="welcome-badge">Roll Number: {profile.rollNumber}</span>
                    </div>
                  </div>

                  <div className="dashboard-split">
                    {/* Left Column: Profile Card */}
                    <div className="profile-card">
                      <div className="profile-header">
                        <div className="profile-avatar">{initial}</div>
                        <div className="profile-info">
                          <h2>{profile.studentName}</h2>
                          <p>
                            Section: <strong>{profile.section || 'A'}</strong> &nbsp;|&nbsp; 
                            Enrolled: <strong>{new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong>
                          </p>
                        </div>
                      </div>
                      
                      <div className="profile-body">
                        <div className="detail-grid">
                          <div className="detail-item">
                            <label>Email Address</label>
                            <div className="value">{profile.email}</div>
                          </div>
                          <div className="detail-item">
                            <label>Phone Number</label>
                            <div className="value">{profile.phone}</div>
                          </div>
                          <div className="detail-item">
                            <label>Gender</label>
                            <div className="value">{profile.gender || '—'}</div>
                          </div>
                          <div className="detail-item">
                            <label>Date of Birth</label>
                            <div className="value">
                              {profile.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'}
                            </div>
                          </div>
                          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                            <label>Home Address</label>
                            <div className="value">{profile.address || '—'}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Academic Standings */}
                    <div>
                      {/* Attendance Card */}
                      <div className="panel-container">
                        <div className="panel-header">
                          <span className="panel-title"><span className="panel-icon">📊</span> Attendance Standing</span>
                        </div>
                        <div className="circular-progress-wrap">
                          <div className="circular-gauge" style={{ '--percentage': `${profile.attendance}%` }}>
                            <span>{profile.attendance}%</span>
                          </div>
                          <div style={{ flex: 1 }}>
                            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Lecture Attendance</h4>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', lineHeight: 1.4, marginTop: 4 }}>
                              {profile.attendance >= 75 
                                ? 'Minimum 75% attendance quota met for exam clearance.' 
                                : 'Below required 75% threshold. Please contact advisor.'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Cumulative Scores Card */}
                      <div className="panel-container" style={{ marginTop: '20px' }}>
                        <div className="panel-header">
                          <span className="panel-title"><span className="panel-icon">📝</span> Sessional Standing</span>
                          <span className={`badge badge-${(profile.result || 'pending').toLowerCase()}`}>{profile.result}</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            <span>Cumulative Ratio</span>
                            <strong style={{ color: 'var(--accent)' }}>{overallPct}%</strong>
                          </div>
                          <div className="progress-bar">
                            <div className="progress-fill" style={{ width: `${overallPct}%` }}></div>
                          </div>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '4px' }}>
                            Overall marks recorded: {totalObtained} / {totalMax}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {/* ACADEMICS TAB */}
        {activeTab === 'academics' && (
          <>
            <div className="page-header">
              <h2>Academics</h2>
              <p>Verify attendance rates and sessional grades</p>
            </div>
            
            <div className="page-body">
              {loading ? (
                <div className="loading"><div className="loading-spinner"></div>Loading…</div>
              ) : !profile ? (
                <div className="empty-state"><div className="icon">⚠️</div><p>No profile data found.</p></div>
              ) : (
                <div style={{ display: 'grid', gap: 24, maxWidth: 800 }}>
                  
                  {/* Status Banner */}
                  <div className="welcome-banner" style={{ background: 'var(--card-bg)' }}>
                    <div className="welcome-text">
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 1.5, display: 'block', marginBottom: 6 }}>Current Standing</span>
                      <h1 style={{ color: resultColor[profile.result] || 'var(--text)', fontSize: '2.1rem' }}>{profile.result}</h1>
                    </div>
                    <div className="welcome-meta">
                      <div className="item-badge" style={{ 
                        width: 50, height: 50, fontSize: '1.8rem',
                        background: `rgba(${profile.result === 'Pass' ? '16,185,129' : profile.result === 'Fail' ? '255,74,90' : '157,78,221'},0.15)`,
                        border: `1px solid ${resultColor[profile.result]}44`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%'
                      }}>
                        {profile.result === 'Pass' ? '✅' : profile.result === 'Fail' ? '❌' : profile.result === 'Distinction' ? '⭐' : '⏳'}
                      </div>
                    </div>
                  </div>

                  {/* Circular gauge section */}
                  <div className="table-container" style={{ padding: 32 }}>
                    <div className="table-title" style={{ marginBottom: 20 }}>Attendance Standing</div>
                    
                    <div className="circular-progress-wrap">
                      <div className="circular-gauge" style={{ '--percentage': `${profile.attendance}%` }}>
                        <span>{profile.attendance}%</span>
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ fontFamily: 'Outfit', fontSize: '1.25rem', marginBottom: 4 }}>Lecture Attendance</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.4 }}>
                          {profile.attendance >= 75 
                            ? '✓ You have met the minimum 75% attendance quota for semester examinations.' 
                            : '⚠ You are below the required 75% attendance threshold. Please contact your faculty advisor.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Internal Marks Progress */}
                  <div className="table-container" style={{ padding: 32 }}>
                    <div className="table-title" style={{ marginBottom: 16 }}>Internal Scores Index</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '2.3rem', fontFamily: 'Space Grotesk', fontWeight: 700, color: 'var(--accent)' }}>
                        {totalObtained}
                        <span style={{ fontSize: '1rem', color: 'var(--text-secondary)', fontWeight: 400 }}> / {totalMax}</span>
                      </span>
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <div className="progress-bar" style={{ height: 12 }}>
                          <div className="progress-fill" style={{ width: `${overallPct}%` }} />
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 8 }}>
                          {overallPct >= 70 ? '★ Excellent academic performance!' : overallPct >= 50 ? '📈 Good progress' : '⚠ Performance improvement required'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Registry Details */}
                  <div className="table-container" style={{ padding: 32 }}>
                    <div className="table-title" style={{ marginBottom: 20 }}>Directory Info</div>
                    <div className="detail-grid">
                      <div className="detail-item"><label>Roll Number</label><div className="value">{profile.rollNumber}</div></div>
                      <div className="detail-item"><label>Current Semester</label><div className="value">Semester {profile.semester}</div></div>
                      <div className="detail-item"><label>Enrolled Section</label><div className="value">Section {profile.section || 'A'}</div></div>
                      <div className="detail-item"><label>Joined Date</label><div className="value">{new Date(profile.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</div></div>
                    </div>
                  </div>

                </div>
              )}
            </div>
          </>
        )}

        {/* STUDY MATERIALS TAB (NEW STUDENT VIEW) */}
        {activeTab === 'materials' && (
          <>
            <div className="page-header">
              <h2>Study Materials</h2>
              <p>Download notes, assignments, books, and resources uploaded by your teachers</p>
            </div>
            
            <div className="page-body">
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

                <button className="btn btn-secondary btn-sm" onClick={loadMaterials}>Search</button>
              </div>

              <div style={{ marginTop: 24 }}>
                {materialsLoading ? (
                  <div className="loading"><div className="loading-spinner"></div>Querying resources…</div>
                ) : materials.length === 0 ? (
                  <div className="empty-state">
                    <div className="icon">📚</div>
                    <p>No study materials are available for your semester right now.</p>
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
                            <span>File Size:</span> <strong>{formatBytes(file.fileSize)}</strong>
                          </div>
                          <div className="material-meta-item">
                            <span>Uploaded By:</span> <strong>Prof. {file.uploadedByName}</strong>
                          </div>
                          <div className="material-meta-item">
                            <span>Upload Date:</span> <strong>{new Date(file.uploadDate).toLocaleDateString()}</strong>
                          </div>
                        </div>

                        <div className="material-actions">
                          <button
                            onClick={() => handleDownload(file)}
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1 }}
                          >
                            👁️ View / Download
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
              <h2>Sessional Grades</h2>
              <p>Your subject-wise internal sessional breakdown</p>
            </div>
            
            <div className="page-body">
              {marksLoading ? (
                <div className="loading"><div className="loading-spinner"></div>Loading marks…</div>
              ) : marks.length === 0 ? (
                <div className="empty-state">
                  <div className="icon">📝</div>
                  <p>Internal scores have not been entered by faculty yet.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 24 }}>
                  
                  {/* Summary Cards */}
                  <div className="quick-actions-grid" style={{ pointerEvents: 'none' }}>
                    <div className="quick-action-card">
                      <div className="action-icon">📚</div>
                      <div className="action-title">{filteredMarks.length}</div>
                      <div className="action-desc">Subjects Logged</div>
                    </div>
                    
                    <div className="quick-action-card purple">
                      <div className="action-icon">🎯</div>
                      <div className="action-title">
                        {totalObtained}
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 400 }}> / {totalMax}</span>
                      </div>
                      <div className="action-desc">Total Obtained Marks</div>
                    </div>

                    <div className="quick-action-card teal">
                      <div className="action-icon">📊</div>
                      <div className="action-title" style={{ color: pctColor(overallPct) }}>
                        {overallPct}%
                      </div>
                      <div className="action-desc">Average Score</div>
                    </div>

                    <div className="quick-action-card">
                      <div className="action-icon">🏆</div>
                      <div className="action-title" style={{ color: gradeColor(overallPct) }}>
                        {gradeLabel(overallPct)}
                      </div>
                      <div className="action-desc">Academic Grade</div>
                    </div>
                  </div>

                  {/* Filter + Table */}
                  <div className="table-container">
                    <div className="table-header">
                      <span className="table-title">Marks Breakdown</span>
                      {semesters.length > 1 && (
                        <select
                          className="filter-select"
                          value={semFilter}
                          onChange={e => setSemFilter(e.target.value)}
                        >
                          <option value="">All Semesters</option>
                          {semesters.map(s => <option key={s} value={s}>Semester {s}</option>)}
                        </select>
                      )}
                    </div>

                    {filteredMarks.length === 0 ? (
                      <div className="empty-state"><div className="icon">🔍</div><p>No marks logged for Semester {semFilter}.</p></div>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table>
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Subject</th>
                              <th>Semester</th>
                              <th>Score Obtained</th>
                              <th>Max Score</th>
                              <th>Percentage</th>
                              <th>Grade</th>
                              <th>Faculty</th>
                              <th>Details</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredMarks.map((m, idx) => {
                              const pct = ((m.marksObtained / m.totalMarks) * 100).toFixed(1);
                              const pc = pctColor(pct);
                              const grade = gradeLabel(pct);
                              return (
                                <tr key={m._id} style={{ cursor: 'pointer' }} onClick={() => setSelectedMark(m)}>
                                  <td style={{ color: 'var(--text-secondary)' }}>{idx + 1}</td>
                                  <td><strong>{m.subjectName}</strong></td>
                                  <td>Sem {m.semester}</td>
                                  <td>
                                    <strong style={{ fontSize: '1.05rem', color: 'var(--accent)' }}>{m.marksObtained}</strong>
                                  </td>
                                  <td style={{ color: 'var(--text-secondary)' }}>{m.totalMarks}</td>
                                  <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                      <strong style={{ color: pc }}>{pct}%</strong>
                                      <div className="progress-bar" style={{ width: 60 }}>
                                        <div className="progress-fill" style={{ width: `${pct}%`, background: pc }} />
                                      </div>
                                    </div>
                                  </td>
                                  <td>
                                    <span className="badge" style={{
                                      background: `${gradeColor(pct)}18`,
                                      border: `1px solid ${gradeColor(pct)}33`,
                                      color: gradeColor(pct)
                                    }}>
                                      {grade}
                                    </span>
                                  </td>
                                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{m.teacher?.name || '—'}</td>
                                  <td>
                                    <button className="btn btn-secondary btn-sm" onClick={e => { e.stopPropagation(); setSelectedMark(m); }}>
                                      👁️ Details
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          {filteredMarks.length > 1 && (
                            <tfoot>
                              <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                                <td colSpan={3} style={{ fontWeight: 700, padding: '16px 24px' }}>Total Cumulative</td>
                                <td style={{ color: 'var(--accent)', fontSize: '1.1rem' }}><strong>{totalObtained}</strong></td>
                                <td style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{totalMax}</td>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <strong style={{ color: pctColor(overallPct) }}>{overallPct}%</strong>
                                    <div className="progress-bar" style={{ width: 60 }}>
                                      <div className="progress-fill" style={{ width: `${overallPct}%`, background: pctColor(overallPct) }} />
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <span className="badge" style={{
                                    background: `${gradeColor(overallPct)}18`,
                                    border: `1px solid ${gradeColor(overallPct)}33`,
                                    color: gradeColor(overallPct)
                                  }}>
                                    {gradeLabel(overallPct)}
                                  </span>
                                </td>
                                <td colSpan={2} />
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

      </div>

      <SubjectDetailModal isOpen={!!selectedMark} onClose={() => setSelectedMark(null)} mark={selectedMark} />
      <ChangePasswordModal isOpen={changePwdOpen} onClose={() => setChangePwdOpen(false)} />
      <ChangeEmailModal isOpen={changeEmailOpen} onClose={() => setChangeEmailOpen(false)} />
    </div>
  );
}
