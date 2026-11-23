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
      <div className="min-h-screen bg-[#FFF3EA] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#B8610F]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF3EA] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-[24px] border border-[#E3B77A] p-7 sm:p-9 shadow-luxury">
        <div className="text-center mb-7">
          <div className="inline-flex justify-center mb-3">
            <BrandLogo />
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#141414]">
            {forgotMode ? 'Reset Admin Password' : 'Studio Admin Portal'}
          </h1>
          <p className="text-sm text-[#6B6B6B] mt-1">
            {forgotMode
              ? 'Enter your authorized email to receive a password reset link.'
              : 'Restricted access for Lumière Beauty Studio administrators.'}
          </p>
        </div>

        {(errorMsg || authError) && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700"
          >
            {errorMsg || authError}
          </div>
        )}

        {forgotMode ? (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-xs font-semibold text-[#4A2508] mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6B6B6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@lumierebeautystudio.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
                />
              </div>
            </div>

            {resetSent && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                Reset instructions sent. Check your inbox and spam folder.
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              <span>Send Reset Email</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setResetSent(false);
                setErrorMsg(null);
              }}
              className="w-full py-2 text-xs font-medium text-[#4A2508] hover:text-[#B8610F]"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-[#4A2508] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6B6B6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@lumierebeautystudio.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="admin-password" className="text-xs font-semibold text-[#4A2508]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setErrorMsg(null);
                    }}
                    className="text-xs font-medium text-[#B8610F] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6B6B6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors shadow-luxury"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E3B77A]/40" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-[#6B6B6B]">or</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleLogin}
              className="w-full py-2.5 px-4 rounded-full border border-[#E3B77A] bg-white hover:bg-[#FFF3EA] text-sm font-medium text-[#141414] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Continue with Google</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
