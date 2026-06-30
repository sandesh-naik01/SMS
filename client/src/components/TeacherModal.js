import React, { useState, useEffect } from 'react';

const defaultForm = { name: '', email: '', phone: '', password: '', isActive: true };

export default function TeacherModal({ isOpen, onClose, onSubmit, teacher }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (teacher) {
      setForm({ ...defaultForm, ...teacher, password: '' });
    } else {
      setForm(defaultForm);
    }
  }, [teacher, isOpen]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const payload = { ...form };
    if (payload.phone) payload.phone = payload.phone.trim();
    await onSubmit(payload);
    setLoading(false);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{teacher ? 'Edit Teacher' : 'Add New Teacher'}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group full">
                <label>Full Name *</label>
                <input name="name" value={form.name} onChange={handleChange} placeholder="Teacher's full name" required />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="teacher@sms.edu" required />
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
              <div className="form-group full">
                <label>{teacher ? 'New Password (leave blank to keep)' : 'Password *'}</label>
                <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Min 6 characters" required={!teacher} minLength={teacher ? 0 : 6} />
              </div>
              {teacher && (
                <div className="form-group full">
                  <div className="checkbox-group">
                    <input id="isActive" name="isActive" type="checkbox" checked={form.isActive} onChange={handleChange} />
                    <label htmlFor="isActive">Account Active</label>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : teacher ? 'Update Teacher' : 'Add Teacher'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
