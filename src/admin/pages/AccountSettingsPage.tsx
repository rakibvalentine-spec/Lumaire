import React, { useMemo, useState } from 'react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../AdminAuthContext';
import { useToast } from '../ToastContext';

function getPasswordStrength(pw: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (pw.length === 0) return { score: 0, label: 'Enter a password', color: 'bg-[#E4E4E7]' };
  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-neutral-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-[#2B1E16]' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-600' };
}

function mapFirebaseAccountError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Current password is incorrect. Please check and try again.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in, then retry.';
    case 'auth/weak-password':
      return 'New password is too weak. Use at least 8 characters with mixed letters and numbers.';
    case 'auth/email-already-in-use':
      return 'That email address is already associated with another account.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before retrying.';
    default:
      return err instanceof Error ? err.message : 'Unable to update account credentials.';
  }
}

export function AccountSettingsPage() {
  const { user } = useAdminAuth();
  const { showToast } = useToast();

  const [newEmail, setNewEmail] = useState('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailVerificationSentTo, setEmailVerificationSentTo] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  const strength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);
  const isPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  );

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;
    if (!emailCurrentPassword) {
      showToast('Please enter your current password to verify your identity.', 'error');
      return;
    }
    setEmailLoading(true);
    setEmailVerificationSentTo(null);
    try {
      const credential = EmailAuthProvider.credential(user.email, emailCurrentPassword);
      await reauthenticateWithCredential(user, credential);
      await verifyBeforeUpdateEmail(user, newEmail.trim());
      setEmailVerificationSentTo(newEmail.trim());
      setEmailCurrentPassword('');
      setNewEmail('');
      showToast(
        'Verification link sent to your new email address. Confirm via the link to complete the update.'
      );
    } catch (err) {
      showToast(mapFirebaseAccountError(err), 'error');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;

    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }

    setPasswordLoading(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully.');
    } catch (err) {
      showToast(mapFirebaseAccountError(err), 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-white border border-[#E4E4E7] p-6 flex items-center gap-4">
        <div className="w-12 h-12 bg-[#F5F5F6] border border-[#E4E4E7] text-[#111111] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" strokeWidth={1.5} />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666]">
            Signed in administrator
          </div>
          <div className="font-semibold text-base text-[#111111] truncate mt-0.5">
            {user?.email}
          </div>
          <div className="text-xs text-[#666666] font-mono-num truncate">UID: {user?.uid}</div>
        </div>
      </div>

      {!isPasswordProvider && (
        <div className="p-4 bg-white border border-[#111111] text-sm text-[#111111]">
          You are currently signed in via an external provider (such as Google). Email and password
          changes below require an Email/Password authentication credential.
        </div>
      )}

      {/* Change Email */}
      <form
        onSubmit={handleChangeEmail}
        className="bg-white border border-[#E4E4E7] p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
          <h2 className="font-display text-lg font-bold uppercase text-[#111111]">
            Change Admin Email
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#666666]">
          Re-enter your current password to send a confirmation link to your new email address.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              New Email Address *
            </label>
            <input
              type="email"
              required
              disabled={!isPasswordProvider}
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="new-admin@lumierebeautystudio.com"
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm disabled:opacity-50 focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Current Password *
            </label>
            <input
              type="password"
              required
              disabled={!isPasswordProvider}
              value={emailCurrentPassword}
              onChange={(e) => setEmailCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm disabled:opacity-50 focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>
        </div>

        {emailVerificationSentTo && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800">
            A verification link has been sent to <strong>{emailVerificationSentTo}</strong>. Open
            that email and click the verification link to finalize changing your login email.
          </div>
        )}

        <button
          type="submit"
          disabled={emailLoading || !isPasswordProvider}
          className="px-6 py-2.5 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-40 text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
        >
          {emailLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Send Verification &amp; Update Email</span>
        </button>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white border border-[#E4E4E7] p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
          <h2 className="font-display text-lg font-bold uppercase text-[#111111]">
            Change Password
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#666666]">
          Minimum 8 characters. Use uppercase, lowercase, numbers, and symbols for maximum strength.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Current Password *
            </label>
            <input
              type="password"
              required
              disabled={!isPasswordProvider}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm disabled:opacity-50 focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                New Password (min 8 chars) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                disabled={!isPasswordProvider}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm disabled:opacity-50 focus:outline-none focus:border-[#111111] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                Confirm New Password *
              </label>
              <input
                type="password"
                required
                minLength={8}
                disabled={!isPasswordProvider}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm disabled:opacity-50 focus:outline-none focus:border-[#111111] focus:bg-white"
              />
            </div>
          </div>

          {/* Strength Indicator */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[#666666]">Password Strength</span>
              <span className="font-medium text-[#111111]">{strength.label}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 h-1.5">
              {[1, 2, 3, 4].map((level) => (
                <div
                  key={level}
                  className={`transition-colors ${
                    strength.score >= level ? strength.color : 'bg-[#E4E4E7]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={passwordLoading || !isPasswordProvider}
          className="px-6 py-2.5 bg-[#2B1E16] hover:bg-[#111111] disabled:opacity-40 text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
        >
          {passwordLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Update Password</span>
        </button>
      </form>
    </div>
  );
}
