import React, { useState, useEffect } from 'react';

const defaultForm = {
  studentId: '',
  subjectName: '',
  subjectType: 'Theory',
  marksObtained: '',
  semester: '1',
  remarks: ''
};

export default function MarksModal({ isOpen, onClose, onSubmit, mark, students }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (mark) {
      setForm({
        studentId: mark.student?._id || mark.student || '',
        subjectName: mark.subjectName || '',
        subjectType: mark.subjectType || 'Theory',
        marksObtained: mark.marksObtained !== undefined ? String(mark.marksObtained) : '',
        semester: String(mark.semester || '1'),
        remarks: mark.remarks || ''
      });
    } else {
      setForm(defaultForm);
    }
    setError('');
  }, [mark, isOpen]);

  const handleChange = (e) => {
    setError('');
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const marks = Number(form.marksObtained);
    const maxMarks = form.subjectType === 'Lab' ? 25 : 40;
    if (isNaN(marks) || marks < 0 || marks > maxMarks) {
      setError(`Marks must be between 0 and ${maxMarks}.`);
      return;
    }
    if (!form.subjectName.trim()) {
      setError('Subject name is required.');
      return;
    }
    setLoading(true);
    const result = await onSubmit({ ...form, marksObtained: marks });
    setLoading(false);
    if (result?.error) setError(result.error);
  };

  if (!isOpen) return null;

  const isEditing = Boolean(mark);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 500 }}>
        <div className="modal-header">
          <h3>{isEditing ? '✏️ Edit Internal Marks' : '➕ Add Internal Marks'}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">

              {/* Student selector — hidden in edit mode since student can't change */}
              {!isEditing && (
                <div className="form-group full">
                  <label>Student *</label>
                  <select name="studentId" value={form.studentId} onChange={handleChange} required>
                    <option value="">— Select Student —</option>
                    {students.map(s => (
                      <option key={s._id} value={s._id}>
                        {s.studentName} ({s.rollNumber}) — Sem {s.semester}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {isEditing && (
                <div className="form-group full">
                  <label>Student</label>
                  <input
                    value={`${mark?.student?.studentName || mark?.studentName || 'Student'} (${mark?.student?.rollNumber || mark?.rollNumber || 'N/A'})`}
                    disabled
                    style={{ opacity: 0.55, cursor: 'not-allowed' }}
                  />
                </div>
              )}

              <div className="form-group full">
                <label>Subject Name *</label>
                <input
                  name="subjectName"
                  value={form.subjectName}
                  onChange={handleChange}
                  placeholder="e.g. Database Management System"
                  required
                  
                />
              </div>


              <div className="form-group">
                <label>Subject Type *</label>
                <select name="subjectType" value={form.subjectType} onChange={handleChange}>
                  <option value="Theory">Theory</option>
                  <option value="Lab">Lab</option>
                </select>
              </div>

              <div className="form-group">
                <label>Marks Obtained * (out of {form.subjectType === 'Lab' ? 25 : 40})</label>
                <input
                  name="marksObtained"
                  type="number"
                  min="0"
                  max={form.subjectType === 'Lab' ? 25 : 40}
                  step="1"
                  value={form.marksObtained}
                  onChange={handleChange}
                  placeholder={form.subjectType === 'Lab' ? '0 - 25' : '0 - 40'}
                  required
                />
              </div>

              <div className="form-group">
                <label>Semester *</label>
                <select name="semester" value={form.semester} onChange={handleChange} required >
                  {[1, 2, 3, 4, 5, 6].map(s => (
                    <option key={s} value={s}>Semester {s}</option>
                  ))}
                </select>
              </div>

              <div className="form-group full">
                <label>Remarks (optional)</label>
                <input
                  name="remarks"
                  value={form.remarks}
                  onChange={handleChange}
                  placeholder="Any additional notes…"
                  maxLength={200}
                />
              </div>

              {/* Live marks preview */}
              {form.marksObtained !== '' && !isNaN(Number(form.marksObtained)) && (
                <div className="form-group full">
                  <div style={{
                    background: 'var(--bg2)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: '12px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text2)', marginBottom: 6 }}>Preview</div>
                      <div className="progress-bar" style={{ height: 8 }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${(Number(form.marksObtained) / (form.subjectType === 'Lab' ? 25 : 40)) * 100}%`,
                            background: Number(form.marksObtained) >= 28
                              ? 'var(--accent3)'
                              : Number(form.marksObtained) >= 16
                              ? 'var(--warn)'
                              : 'var(--danger)'
                          }}
                        />
                      </div>
                    </div>
                    <div style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.3rem', fontWeight: 700, color: 'var(--accent)', whiteSpace: 'nowrap' }}>
                      {form.marksObtained} / {form.subjectType === 'Lab' ? 25 : 40}
                      <span style={{ fontSize: '0.8rem', color: 'var(--text2)', marginLeft: 8 }}>
                        ({((Number(form.marksObtained) / (form.subjectType === 'Lab' ? 25 : 40)) * 100).toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="form-group full">
                  <div className="error-msg">{error}</div>
                </div>
              )}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : isEditing ? 'Update Marks' : 'Add Marks'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
