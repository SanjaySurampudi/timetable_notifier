'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Shield, CheckCircle2, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [checkingLink, setCheckingLink] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setHasRecoverySession(true);
        setCheckingLink(false);
      }
    });

    async function verifyRecovery() {
      try {
        const params = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

        const code = params.get('code');
        const tokenHash = params.get('token_hash');
        const type = params.get('type') || hashParams.get('type');
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const urlError =
          params.get('error_description') ||
          params.get('error') ||
          hashParams.get('error_description') ||
          hashParams.get('error');

        if (urlError) {
          if (active) {
            setError(urlError);
            setCheckingLink(false);
          }
          return;
        }

        if (code) {
          const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeErr) {
            if (active) {
              setError(exchangeErr.message || 'Recovery link is invalid or has expired.');
              setCheckingLink(false);
            }
            return;
          }
          if (active) {
            setHasRecoverySession(true);
            setCheckingLink(false);
          }
          return;
        }

        if (tokenHash && type === 'recovery') {
          const { error: otpErr } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery',
          });
          if (otpErr) {
            if (active) {
              setError(otpErr.message || 'Recovery link is invalid or has expired.');
              setCheckingLink(false);
            }
            return;
          }
          if (active) {
            setHasRecoverySession(true);
            setCheckingLink(false);
          }
          return;
        }

        if (accessToken && refreshToken) {
          const { error: sessionErr } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (sessionErr) {
            if (active) {
              setError(sessionErr.message || 'Recovery link is invalid or has expired.');
              setCheckingLink(false);
            }
            return;
          }
          if (active) {
            setHasRecoverySession(true);
            setCheckingLink(false);
          }
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (active) {
          if (session) {
            setHasRecoverySession(true);
          } else {
            setError('Invalid or expired password reset link. Please request a new one from the Login Portal.');
          }
          setCheckingLink(false);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not verify recovery link.');
          setCheckingLink(false);
        }
      }
    }

    verifyRecovery();

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateErr) throw updateErr;

      await supabase.auth.signOut();
      setSuccess(true);
      setTimeout(() => {
        router.push('/login');
      }, 2500);
    } catch (err) {
      setError(err.message || 'Failed to update password. Please request a new reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container reset-container fade-in">
      <div className="reset-card glass-card">
        <div className="reset-header">
          <div className="shield-badge">
            <Shield size={24} />
          </div>
          <h2>Admin Password Reset</h2>
          <p className="text-secondary">
            Set a new password for your administrator account.
          </p>
        </div>

        {checkingLink ? (
          <div className="status-box">
            <Loader2 className="animate-spin text-secondary" size={28} />
            <p className="text-secondary">Verifying reset link...</p>
          </div>
        ) : success ? (
          <div className="status-box">
            <CheckCircle2 size={42} className="success-icon" />
            <p className="success-text">
              Your admin password has been updated! Redirecting you to the Login Portal...
            </p>
            <Link href="/login" className="btn btn-primary back-btn">
              Go to Login
            </Link>
          </div>
        ) : !hasRecoverySession ? (
          <div className="status-box">
            <AlertCircle size={36} className="error-icon" />
            <p className="error-msg">{error || 'Recovery session not found.'}</p>
            <Link href="/login" className="btn btn-secondary back-btn">
              <ArrowLeft size={16} />
              <span>Back to Login Portal</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleReset} className="reset-form">
            {error && (
              <div className="error-banner">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="new-admin-pwd">
                New Password
              </label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  id="new-admin-pwd"
                  type="password"
                  required
                  minLength={6}
                  className="form-input"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm-admin-pwd">
                Confirm New Password
              </label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  id="confirm-admin-pwd"
                  type="password"
                  required
                  minLength={6}
                  className="form-input"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary submit-btn">
              {loading ? <Loader2 className="animate-spin" size={18} /> : 'Update Admin Password'}
            </button>

            <Link href="/login" className="back-link">
              <ArrowLeft size={14} />
              <span>Back to Login Portal</span>
            </Link>
          </form>
        )}
      </div>

      <style jsx>{`
        .reset-container {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: calc(80vh - 100px);
        }

        .reset-card {
          width: 100%;
          max-width: 440px;
          padding: 35px 28px;
        }

        .reset-header {
          text-align: center;
          margin-bottom: 24px;
        }

        .shield-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 54px;
          height: 54px;
          border-radius: var(--radius-lg);
          background: var(--accent-primary-glow);
          border: 1px solid var(--accent-primary);
          color: var(--accent-secondary);
          margin-bottom: 12px;
        }

        h2 {
          font-size: 1.5rem;
          margin-bottom: 6px;
        }

        .reset-header p {
          font-size: 0.88rem;
        }

        .status-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 14px;
          padding: 16px 0;
        }

        .success-icon {
          color: var(--success);
        }

        .success-text {
          font-size: 0.94rem;
          line-height: 1.6;
        }

        .error-icon {
          color: var(--error);
        }

        .error-msg {
          font-size: 0.9rem;
          color: var(--error);
          line-height: 1.5;
        }

        .back-btn {
          width: 100%;
          margin-top: 6px;
        }

        .reset-form {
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
        }

        .input-icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
          pointer-events: none;
        }

        .error-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid var(--error-glow);
          color: var(--error);
          padding: 12px;
          border-radius: var(--radius-md);
          font-size: 0.85rem;
        }

        .submit-btn {
          height: 46px;
          margin-top: 4px;
        }

        .back-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 0.85rem;
          color: var(--text-secondary);
          margin-top: 4px;
        }

        .back-link:hover {
          color: var(--accent-secondary);
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .animate-spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
