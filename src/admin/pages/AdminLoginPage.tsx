import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Loader2, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '../../components/BrandMark';
import { useAdminAuth } from '../AdminAuthContext';
import { useToast } from '../ToastContext';

export function AdminLoginPage() {
  const { user, isAdmin, loading, authError, loginWithEmail, loginWithGoogle, requestPasswordReset } =
    useAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (!loading && user && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [loading, user, isAdmin, navigate]);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Please verify your studio credentials.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many failed attempts. Please wait a moment or reset your password.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in popup was closed before completion.';
    }
    return err instanceof Error ? err.message : 'Unable to sign in.';
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await loginWithEmail(email, password);
      showToast('Signed in to Studio Portal.');
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await loginWithGoogle();
      showToast('Signed in with Google.');
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Please enter your administrator email address.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await requestPasswordReset(email);
      setResetSent(true);
      showToast('Password reset link sent to your email.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F6] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#111111]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F6] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#E4E4E7] p-7 sm:p-10 shadow-editorial">
        <div className="text-center mb-8">
          <div className="inline-flex justify-center mb-4">
            <BrandLogo />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#111111]">
            {forgotMode ? 'Reset Admin Password' : 'Studio Admin Portal'}
          </h1>
          <p className="text-xs sm:text-sm text-[#666666] mt-1.5">
            {forgotMode
              ? 'Enter your authorized email to receive a password reset link.'
              : 'Restricted access for Lumière Beauty Studio administrators.'}
          </p>
        </div>

        {(errorMsg || authError) && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800"
          >
            {errorMsg || authError}
          </div>
        )}

        {forgotMode ? (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@lumierebeautystudio.com"
                  className="w-full pl-10 pr-4 py-3 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
                />
              </div>
            </div>

            {resetSent && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                Reset instructions sent. Check your inbox and spam folder.
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-50 text-white text-xs font-medium uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" strokeWidth={1.5} />}
              <span>Send Reset Email</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setResetSent(false);
                setErrorMsg(null);
              }}
              className="w-full py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#666666] hover:text-[#111111] cursor-pointer"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@lumierebeautystudio.com"
                    className="w-full pl-10 pr-4 py-3 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="admin-password"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#111111]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setErrorMsg(null);
                    }}
                    className="text-xs text-[#666666] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                  <input
                    id="admin-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-50 text-white text-xs font-medium uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </>
                )}
              </button>
            </form>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E4E4E7]" />
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-[0.16em]">
                <span className="bg-white px-3 text-[#666666]">or</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleLogin}
              className="w-full py-3 px-4 border border-[#E4E4E7] bg-white hover:border-[#111111] text-xs font-medium uppercase tracking-[0.14em] text-[#111111] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Continue with Google</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
