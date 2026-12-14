'use client';

import { useState } from 'react';
import { Mail, User, UserCheck, Shield, Loader2, X, CheckCircle2 } from 'lucide-react';

const ROLE_CONFIG = {
  user: {
    label: 'User',
    title: 'Reset User Password',
    description:
      'Enter your college roll number or email. A password reset request will be sent to the administrator.',
    inputLabel: 'Roll Number or College Email',
    placeholder: 'e.g. 210030010 or student@college.edu',
    inputType: 'text',
    submitText: 'Request Password Reset',
  },
  pre_admin: {
    label: 'Pre-Admin',
    title: 'Reset Pre-Admin Password',
    description:
      'Enter your Pre-Admin roll number or college email. A password reset request will be sent to the administrator.',
    inputLabel: 'Roll Number or College Email',
    placeholder: 'e.g. 210030010 or editor@college.edu',
    inputType: 'text',
    submitText: 'Request Password Reset',
  },
  admin: {
    label: 'Admin',
    title: 'Reset Admin Password',
    description:
      'Enter your Admin email address and we will send you a password reset link.',
    inputLabel: 'Admin Email Address',
    placeholder: 'e.g. admin@college.edu',
    inputType: 'email',
    submitText: 'Send Reset Link',
  },
};

export default function ForgotPasswordForm({ initialRole = 'user', contactInfo = null, onClose }) {
  const [role, setRole] = useState(ROLE_CONFIG[initialRole] ? initialRole : 'user');
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const cfg = ROLE_CONFIG[role];

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    setIdentifier('');
    setError('');
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!identifier.trim()) {
      setError(
        role === 'admin'
          ? 'Please enter your admin email address.'
          : 'Please enter your email or roll number.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, identifier: identifier.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setMessage(data.message || 'Reset request processed.');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password-backdrop fade-in" onClick={onClose}>
      <div className="forgot-password-modal glass-card" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose} aria-label="Close modal">
          <X size={18} />
        </button>

        <div className="modal-header">
          <h3>{cfg.title}</h3>
          <p className="text-secondary text-sm">{cfg.description}</p>
        </div>

        {/* Role Selector Tabs */}
        <div className="modal-role-tabs" role="tablist" aria-label="Select account role">
          <button
            type="button"
            onClick={() => handleRoleSwitch('user')}
            className={`modal-tab-btn ${role === 'user' ? 'active' : ''}`}
          >
            <User size={14} />
            <span>User</span>
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch('pre_admin')}
            className={`modal-tab-btn ${role === 'pre_admin' ? 'active' : ''}`}
          >
            <UserCheck size={14} />
            <span>Pre-Admin</span>
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch('admin')}
            className={`modal-tab-btn ${role === 'admin' ? 'active' : ''}`}
          >
            <Shield size={14} />
            <span>Admin</span>
          </button>
        </div>

        {message ? (
          <div className="success-state">
            <CheckCircle2 size={40} className="success-icon" />
            <p className="success-text">{message}</p>
            {role !== 'admin' && (contactInfo?.email || contactInfo?.phone) && (
              <p className="contact-hint text-secondary text-sm">
                Need urgent help? Contact Admin:{' '}
                {contactInfo.email && <strong>{contactInfo.email}</strong>}
                {contactInfo.email && contactInfo.phone ? ' · ' : ''}
                {contactInfo.phone && <span>{contactInfo.phone}</span>}
              </p>
            )}
            <button className="btn btn-secondary mt-4 w-full" onClick={onClose}>
              Close Window
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="modal-form">
            {error && <p className="error-text text-sm mb-2">{error}</p>}
            <div className="form-group">
              <label className="form-label" htmlFor="forgot-identifier">
                {cfg.inputLabel}
              </label>
              <div className="input-with-icon">
                {role === 'admin' ? (
                  <Mail size={16} className="input-icon" />
                ) : (
                  <User size={16} className="input-icon" />
                )}
                <input
                  id="forgot-identifier"
                  type={cfg.inputType}
                  required
                  className="form-input"
                  placeholder={cfg.placeholder}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={loading}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <Loader2 className="animate-spin" size={16} /> : cfg.submitText}
              </button>
            </div>
          </form>
        )}
      </div>

      <style jsx>{`
        .forgot-password-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(10, 14, 23, 0.7);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .forgot-password-modal {
          width: 90%;
          max-width: 440px;
          padding: 30px;
          position: relative;
          box-shadow: var(--shadow-lg);
          border: 1px solid var(--glass-border);
          background: var(--bg-secondary);
        }

        .close-btn {
          position: absolute;
          top: 20px;
          right: 20px;
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          transition: color var(--transition-fast);
        }

        .close-btn:hover {
          color: var(--text-primary);
        }

        .modal-header {
          margin-bottom: 18px;
          text-align: center;
        }

        .modal-header h3 {
          font-size: 1.3rem;
          margin-bottom: 8px;
        }

        .modal-role-tabs {
          display: flex;
          background: rgba(10, 14, 23, 0.55);
          border: 1px solid var(--glass-border);
          padding: 4px;
          border-radius: var(--radius-md);
          margin-bottom: 20px;
          gap: 4px;
        }

        .modal-tab-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          background: transparent;
          border: 1px solid transparent;
          color: var(--text-secondary);
          padding: 7px 6px;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          border-radius: var(--radius-sm);
          transition: all var(--transition-fast);
        }

        .modal-tab-btn:hover {
          color: var(--text-primary);
        }

        .modal-tab-btn.active {
          background: var(--accent-primary-glow);
          color: var(--accent-secondary);
          border-color: var(--accent-primary);
        }

        .modal-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .input-with-icon {
          position: relative;
          width: 100%;
        }

        .input-with-icon :global(.form-input) {
          padding-left: 44px;
          width: 100%;
          background: rgba(10, 14, 23, 0.4);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          height: 42px;
        }

        .input-icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
          pointer-events: none;
        }

        .error-text {
          color: var(--error);
          background: rgba(239, 68, 68, 0.08);
          border: 1px solid var(--error-glow);
          padding: 8px 12px;
          border-radius: var(--radius-sm);
        }

        .success-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding: 10px 0;
        }

        .success-icon {
          color: var(--success);
          margin-bottom: 16px;
        }

        .success-text {
          font-size: 0.95rem;
          line-height: 1.6;
        }

        .contact-hint {
          margin-top: 12px;
          padding: 8px 12px;
          border-radius: var(--radius-sm);
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--glass-border);
          font-size: 0.82rem;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 10px;
        }

        .modal-actions button {
          flex: 1;
          height: 42px;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .animate-spin {
          animation: spin 1s linear infinite;
        }

        .mt-4 { margin-top: 16px; }
        .w-full { width: 100%; }
      `}</style>
    </div>
  );
}
