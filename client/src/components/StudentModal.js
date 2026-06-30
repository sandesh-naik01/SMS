import React, { useState, useEffect } from 'react';

const defaultForm = {
  studentName: '', rollNumber: '', email: '', phone: '',
  semester: '1', section: '', result: 'Pending',
  attendance: '', address: '',
  dateOfBirth: '', gender: '', createLogin: false, password: ''
};

export default function StudentModal({ isOpen, onClose, onSubmit, student, showLoginOption }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (student) {
      setForm({
        ...defaultForm,
        ...student,
        dateOfBirth: student.dateOfBirth ? student.dateOfBirth.split('T')[0] : '',
        createLogin: false,
        password: ''
      });
    } else {
      setForm(defaultForm);
    }
  }, [student, isOpen]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const payload = { ...form };
    if (payload.attendance === '') delete payload.attendance;
    if (payload.internalMarks === '') delete payload.internalMarks;
    if (payload.dateOfBirth === '') delete payload.dateOfBirth;
    if (payload.phone) payload.phone = payload.phone.trim();
    await onSubmit(payload);
    setLoading(false);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{student ? 'Edit Student' : 'Add New Student'}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group full">
                <label>Full Name *</label>
                <input name="studentName" value={form.studentName} onChange={handleChange} placeholder="Enter full name" required />
              </div>
              <div className="form-group">
                <label>Roll Number *</label>
                <input name="rollNumber" value={form.rollNumber} onChange={handleChange} placeholder="e.g. STU2024001" required />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="student@email.com" required />
              </div>
              <div className="form-group">
                <label>Phone *</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="10-digit number"
                  required
                  pattern="\d{10}"
                  title="Phone number must be exactly 10 digits"
                />
              </div>
              <div className="form-group">
                <label>Semester *</label>
                <select name="semester" value={form.semester} onChange={handleChange} required>
                  {[1,2,3,4,5,6].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Section</label>
                <input name="section" value={form.section} onChange={handleChange} placeholder="e.g. A, B, C" />
              </div>
              <div className="form-group">
                <label>Result</label>
                <select name="result" value={form.result} onChange={handleChange}>
                  <option value="Pending">Pending</option>
                  <option value="Pass">Pass</option>
                  <option value="Fail">Fail</option>
                  <option value="Distinction">Distinction</option>
                </select>
              </div>
              <div className="form-group">
                <label>Attendance %</label>
                <input name="attendance" type="number" min="0" max="100" value={form.attendance} onChange={handleChange} placeholder="0" />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select name="gender" value={form.gender} onChange={handleChange}>
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Date of Birth</label>
                <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} />
              </div>
              <div className="form-group full">
                <label>Address</label>
                <textarea name="address" value={form.address} onChange={handleChange} placeholder="Full address" rows={2} />
              </div>

              {showLoginOption && !student && (
                <>
                  <div className="form-group full">
                    <div className="checkbox-group">
                      <input id="createLogin" name="createLogin" type="checkbox" checked={form.createLogin} onChange={handleChange} />
                      <label htmlFor="createLogin">Create student login account</label>
                    </div>
                  </div>
                  {form.createLogin && (
                    <div className="form-group full">
                      <label>Login Password *</label>
                      <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Min 6 characters" required={form.createLogin} minLength={6} />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : student ? 'Update Student' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
