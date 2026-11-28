// Login.jsx: Email and password login form returning users to their destination or /app.
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { getFriendlyError } from '../lib/supabaseClient.js';

export default function Login() {
  const { signIn } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || '/app';
  const redirectNotice = location.state?.message || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      navigate(redirectTo, { replace: true });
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
          <h1 className="text-xl font-bold text-[#0B1B33]">Log in to your account</h1>
          <p className="text-sm text-[#4A5B78]">
            Report issues, upvote repairs, and track updates across India.
          </p>
        </div>

        {redirectNotice && (
          <div
            role="status"
            className="rounded-xl border border-[#FDE293] bg-[#FEF0C7] px-4 py-3 text-sm text-[#93370D]"
          >
            {redirectNotice}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-[#F9C6C0] bg-[#FDECEA] px-4 py-3 text-sm text-[#B42318]"
          >
            {errorMessage}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-sm font-semibold text-[#0B1B33]">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="resident@example.com"
              className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] px-3.5 py-2 text-sm text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-sm font-semibold text-[#0B1B33]">
                Password
              </label>
              <Link
                to="/forgot"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] px-3.5 py-2 text-sm text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{submitting ? 'Logging in...' : 'Log in'}</span>
          </button>
        </form>

        <p className="text-sm text-[#4A5B78] text-center">
          New here?{' '}
          <Link to="/signup" className="font-semibold text-[#1D4ED8] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
