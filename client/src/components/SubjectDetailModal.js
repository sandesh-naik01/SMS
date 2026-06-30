import React from 'react';

export default function SubjectDetailModal({ isOpen, onClose, mark }) {
  if (!isOpen || !mark) return null;

  const pct = ((mark.marksObtained / mark.totalMarks) * 100).toFixed(1);
  const grade =
    pct >= 90 ? { label: 'A+', color: 'var(--accent3)' } :
    pct >= 75 ? { label: 'A',  color: 'var(--accent3)' } :
    pct >= 60 ? { label: 'B',  color: 'var(--accent)'  } :
    pct >= 45 ? { label: 'C',  color: 'var(--warn)'    } :
                { label: 'D',  color: 'var(--danger)'   };

  const barColor =
    pct >= 70 ? 'var(--accent3)' :
    pct >= 40 ? 'var(--warn)'    :
                'var(--danger)';

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h3>📘 {mark.subjectName}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Big score display */}
          <div style={{
            background: 'var(--bg2)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '28px 24px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '3.5rem', fontFamily: 'Playfair Display, serif', fontWeight: 700, color: 'var(--accent)', lineHeight: 1 }}>
              {mark.marksObtained}
              <span style={{ fontSize: '1.5rem', color: 'var(--text2)' }}> / {mark.totalMarks}</span>
            </div>
            <div style={{ marginTop: 12 }}>
              <span style={{
                fontSize: '0.75rem', fontWeight: 700, letterSpacing: 2,
                padding: '4px 14px', borderRadius: 20,
                background: `${grade.color}22`, color: grade.color,
                border: `1px solid ${grade.color}44`
              }}>
                GRADE {grade.label}
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text2)' }}>Performance</span>
              <span style={{ fontSize: '0.88rem', fontWeight: 600, color: barColor }}>{pct}%</span>
            </div>
            <div className="progress-bar" style={{ height: 10 }}>
              <div className="progress-fill" style={{ width: `${pct}%`, background: barColor }} />
            </div>
          </div>

          {/* Details grid */}
          <div className="detail-grid" style={{ gap: 14 }}>
            <div className="detail-item">
              <label>Subject</label>
              <div className="value">{mark.subjectName}</div>
            </div>
            <div className="detail-item">
              <label>Semester</label>
              <div className="value">Semester {mark.semester}</div>
            </div>
            <div className="detail-item">
              <label>Marks Obtained</label>
              <div className="value" style={{ color: 'var(--accent)', fontWeight: 600 }}>{mark.marksObtained}</div>
            </div>
            <div className="detail-item">
              <label>Total Marks</label>
              <div className="value">{mark.totalMarks}</div>
            </div>
            <div className="detail-item">
              <label>Percentage</label>
              <div className="value" style={{ color: barColor, fontWeight: 600 }}>{pct}%</div>
            </div>
            <div className="detail-item">
              <label>Grade</label>
              <div className="value" style={{ color: grade.color, fontWeight: 700 }}>{grade.label}</div>
            </div>
            {mark.teacher?.name && (
              <div className="detail-item">
                <label>Entered By</label>
                <div className="value">{mark.teacher.name}</div>
              </div>
            )}
            {mark.remarks && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <label>Remarks</label>
                <div className="value">{mark.remarks}</div>
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
