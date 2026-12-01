import React, { useState } from 'react';
import { Zap, User, Lock, Mail, Eye, EyeOff, ShieldCheck, AlertCircle } from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: (user: { id: number; name: string; username: string; email: string; role: string }) => void;
}

type Mode = 'login' | 'register';
type Portal = 'customer' | 'admin';

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [portal, setPortal] = useState<Portal>('customer');
  const [mode, setMode] = useState<Mode>('login');
  const [showPw, setShowPw] = useState(false);

  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const reset = (p: Portal, m: Mode) => {
    setPortal(p);
    setMode(m);
    setErrorMsg('');
    setUsername('');
    setPassword('');
    setName('');
    setEmail('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUsername = username.trim();
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanUsername || !password) {
      setErrorMsg('Username and password are required.');
      return;
    }

    if (mode === 'register') {
      if (cleanName.length < 2) {
        setErrorMsg('Please enter your full name (at least 2 characters).');
        return;
      }
      if (cleanUsername.length < 3 || !/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
        setErrorMsg('Username must be at least 3 characters (letters, numbers, _, ., -).');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { name: cleanName, username: cleanUsername, email: cleanEmail, password, role: portal }
          : { username: cleanUsername, password, role: portal };

      const res = await fetch(`http://localhost:8000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message || 'Authentication failed. Please check your credentials.');
        return;
      }
      localStorage.setItem('grid_token', json.token);
      localStorage.setItem('grid_user', JSON.stringify(json.user));
      onLoginSuccess(json.user);
    } catch {
      setErrorMsg('Cannot reach the authentication server. Make sure the backend is running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = portal === 'admin';

  return (
    <div className="min-h-screen bg-[#0B1F3A] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: `linear-gradient(#2F80ED 1px, transparent 1px), linear-gradient(to right, #2F80ED 1px, transparent 1px)`,
          backgroundSize: '48px 48px',
        }}
      />
      {/* Glow blobs */}
      <div className="absolute top-[-80px] left-[-80px] w-[380px] h-[380px] bg-[#2F80ED]/20 rounded-full blur-[90px] pointer-events-none" />
      <div className="absolute bottom-[-60px] right-[-60px] w-[300px] h-[300px] bg-[#2EB67D]/15 rounded-full blur-[80px] pointer-events-none" />

      <div className="relative w-full max-w-md">
        {/* Brand */}
        <div className="flex flex-col items-center mb-8 select-none">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-[#2F80ED] shadow-[0_0_30px_rgba(47,128,237,0.5)] mb-4">
            <Zap className="w-9 h-9 text-white fill-current" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Energy Grid Analytics</h1>
          <p className="text-sm text-slate-400 mt-1">Apache Pig · MySQL 8.4 · Smart Meter Platform</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-white/10 bg-[#0E2749]/70 backdrop-blur-md shadow-2xl p-8">
          {/* Portal Tabs */}
          <div className="flex rounded-xl overflow-hidden border border-white/10 mb-7 bg-black/20">
            <button
              onClick={() => reset('customer', 'login')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold transition-all duration-200 ${
                !isAdmin
                  ? 'bg-[#2F80ED] text-white shadow-inner'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <User className="w-4 h-4" />
              Customer Login
            </button>
            <button
              onClick={() => reset('admin', 'login')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold transition-all duration-200 ${
                isAdmin
                  ? 'bg-[#2F80ED] text-white shadow-inner'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Login
            </button>
          </div>

          {/* Mode Heading */}
          <div className="mb-6">
            <h2 className="text-lg font-bold text-white">
              {mode === 'register'
                ? isAdmin
                  ? 'Create Admin Account'
                  : 'Create Customer Account'
                : isAdmin
                ? 'Admin Portal'
                : 'Customer Portal'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {mode === 'login'
                ? isAdmin
                  ? 'Full dashboard access — manage the entire grid.'
                  : 'View your usage data and billing overview.'
                : 'Fill in your details to get started.'}
            </p>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="mb-5 flex items-start gap-3 p-3.5 rounded-xl bg-[#E5484D]/15 border border-[#E5484D]/30 text-[#E5484D] text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/30 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#2F80ED] focus:ring-1 focus:ring-[#2F80ED]/40 transition"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={isAdmin ? 'admin' : 'customer'}
                  required
                  autoComplete="username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/30 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#2F80ED] focus:ring-1 focus:ring-[#2F80ED]/40 transition"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/30 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#2F80ED] focus:ring-1 focus:ring-[#2F80ED]/40 transition"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-black/30 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#2F80ED] focus:ring-1 focus:ring-[#2F80ED]/40 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 rounded-xl bg-[#2F80ED] hover:bg-[#1E6FE0] active:scale-[0.98] text-white font-semibold text-sm transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-[#2F80ED]/30 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Authenticating…</span>
                </>
              ) : mode === 'register' ? (
                'Create Account & Sign In'
              ) : (
                `Sign In as ${isAdmin ? 'Admin' : 'Customer'}`
              )}
            </button>
          </form>

          {/* Switch mode */}
          <div className="mt-6 text-center text-xs text-slate-400">
            {mode === 'login' ? (
              <>
                Don't have an account?{' '}
                <button
                  onClick={() => { setMode('register'); setErrorMsg(''); }}
                  className="text-[#2F80ED] hover:text-blue-300 font-semibold underline-offset-2 hover:underline transition"
                >
                  Register here
                </button>
              </>
            ) : (
              <>
                Already registered?{' '}
                <button
                  onClick={() => { setMode('login'); setErrorMsg(''); }}
                  className="text-[#2F80ED] hover:text-blue-300 font-semibold underline-offset-2 hover:underline transition"
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          {/* Quick-login hint */}
          {mode === 'login' && (
            <div className="mt-5 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] text-[11px] text-slate-500 text-center">
              {isAdmin ? (
                <>Demo: <span className="text-slate-300 font-mono">admin</span> / <span className="text-slate-300 font-mono">admin123</span></>
              ) : (
                <>Demo: <span className="text-slate-300 font-mono">customer</span> / <span className="text-slate-300 font-mono">customer123</span></>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-slate-600 mt-6">
          Energy Grid Analytics Platform · Powered by Apache Pig + MySQL 8.4
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
