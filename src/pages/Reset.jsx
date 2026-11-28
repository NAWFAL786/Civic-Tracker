// Reset.jsx: Set new password page at "/reset" using supabase.auth.updateUser.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { getFriendlyError } from '../lib/supabaseClient.js';

export default function Reset() {
  const { updatePassword } = useApp();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      setSuccessMessage('Password updated! Redirecting to the map...');
      setTimeout(() => navigate('/app'), 1200);
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-[#DCE4F0] p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-[#0B1B33]">Set a new password</h1>
          <p className="text-sm text-[#4A5B78]">
            Choose a strong password for your Civic Tracker India account.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-[#F9C6C0] bg-[#FDECEA] px-4 py-3 text-sm text-[#B42318]"
          >
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="rounded-xl border border-[#A6F4C5] bg-[#D1FADF] px-4 py-3 text-sm text-[#05603A]"
          >
            {successMessage}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <label htmlFor="reset-password" className="block text-sm font-semibold text-[#0B1B33]">
              New password
            </label>
            <input
              id="reset-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] px-3.5 py-2 text-sm text-[#0B1B33]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reset-confirm" className="block text-sm font-semibold text-[#0B1B33]">
              Confirm new password
            </label>
            <input
              id="reset-confirm"
              type="password"
              required
              minLength={6}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] px-3.5 py-2 text-sm text-[#0B1B33]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{submitting ? 'Updating...' : 'Update password'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
