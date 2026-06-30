import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { changeEmail } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function ChangeEmailModal({ isOpen, onClose }) {
  const [form, setForm] = useState({ newEmail: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { user, updateUser } = useAuth();

  if (!isOpen) return null;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic client-side email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.newEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (!form.password) {
      toast.error('Please enter your current password to confirm');
      return;
    }

    setLoading(true);
    try {
      const { data } = await changeEmail({ newEmail: form.newEmail, password: form.password });
      toast.success(data.message || 'Email updated successfully!');

      // Update stored user email so the UI reflects the change immediately
      const stored = JSON.parse(localStorage.getItem('smsUser') || 'null');
      if (stored) {
        stored.email = data.email;
        updateUser(stored);
      }

      setForm({ newEmail: '', password: '' });
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <h3>✉️ Change Email Address</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Current Email</label>
              <input
                type="text"
                value={user?.email || ''}
                disabled
                style={{ opacity: 0.5, cursor: 'not-allowed' }}
              />
            </div>
            <div className="form-group">
              <label>New Email Address</label>
              <input
                type="email"
                name="newEmail"
                placeholder="Enter new email address"
                value={form.newEmail}
                onChange={handleChange}
                required
                autoComplete="email"
              />
            </div>
            <div className="form-group">
              <label>Confirm with Password</label>
              <input
                type="password"
                name="password"
                placeholder="Enter your current password"
                value={form.password}
                onChange={handleChange}
                required
                autoComplete="current-password"
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Updating…' : 'Update Email'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
