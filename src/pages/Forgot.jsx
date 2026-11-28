// Forgot.jsx: Password reset request page at "/forgot".
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { getFriendlyError } from '../lib/supabaseClient.js';

export default function Forgot() {
  const { resetPassword } = useApp();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setSuccessMessage(
        'Password reset email sent! Check your inbox and open the link to set a new password.'
      );
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-[#DCE4F0] p-6 sm:p-8 shadow-xs space-y-6">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-semibold text-[#1D4ED8] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to login
        </Link>

        <div className="space-y-1">
          <h1 className="text-xl font-bold text-[#0B1B33]">Reset your password</h1>
          <p className="text-sm text-[#4A5B78]">
            Enter your account email and we will send you a reset link.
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
            <label htmlFor="forgot-email" className="block text-sm font-semibold text-[#0B1B33]">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="resident@example.com"
              className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] px-3.5 py-2 text-sm text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{submitting ? 'Sending...' : 'Send reset link'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
