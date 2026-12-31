import { useAuth } from '../../context/AuthContext';
import React, { useState } from 'react';
import { User, Lock, ArrowRight, ShieldCheck, Phone, Mail, MapPin, Eye, EyeOff, KeyRound, CheckCircle2 } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, sendPasswordReset, activeSchool } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const schoolName = activeSchool?.name || 'Supreme Public School';
  const schoolAddress = activeSchool?.address || 'Feroz Kay Nagra, Tehsil Pasrur, District Sialkot';
  const schoolPhone = activeSchool?.contactNumber || '03471718129';
  const schoolEmail = activeSchool?.email || 'sps.ferozkaynagra@gmail.com';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await login(username.trim(), password);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setErrorMsg('Invalid email or password. Please try again.');
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg('Too many failed attempts. Please wait a few minutes or reset your password.');
      } else {
        setErrorMsg(err?.message || 'Unable to sign in. Please check your credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!username.trim() || !username.includes('@')) {
      setErrorMsg('Enter your registered email address above, then click Forgot Password.');
      return;
    }
    setIsResetting(true);
    try {
      const msg = await sendPasswordReset(username.trim());
      setInfoMsg(msg);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to send password reset email.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500 selection:text-white relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] -top-32 -left-32 pointer-events-none" />
      <div className="absolute w-[500px] h-[500px] bg-emerald-600/10 rounded-full blur-[120px] -bottom-32 -right-32 pointer-events-none" />

      {/* Top Header Identity */}
      <header className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md px-6 py-4 relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-white/20 overflow-hidden">
              <img
                src={activeSchool?.logo || '/logo.jpg'}
                alt={schoolName}
                className="w-full h-full object-contain rounded-lg"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.onerror = null;
                  target.src = '/logo.jpg';
                }}
              />
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-tight">{schoolName}</h1>
              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 justify-center sm:justify-start">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{schoolAddress}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            <a href={`tel:${schoolPhone}`} className="flex items-center gap-1.5 hover:text-emerald-400 transition-colors">
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>{schoolPhone}</span>
            </a>
            <span className="text-slate-700">|</span>
            <a href={`mailto:${schoolEmail}`} className="flex items-center gap-1.5 hover:text-emerald-400 transition-colors">
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
              <span>{schoolEmail}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Centered Minimalist Login Box */}
      <main className="max-w-md mx-auto px-4 py-12 w-full flex-1 flex flex-col items-center justify-center relative z-10">
        <div className="w-full bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400" />

          {/* Heading */}
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 mx-auto flex items-center justify-center shadow-xl shadow-blue-600/30 mb-4 border border-blue-400/30">
              <ShieldCheck className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight">Portal Sign In</h2>
            <p className="text-xs text-slate-400 mt-1">Sign in securely with your registered Firebase email &amp; password</p>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="mb-6 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          {/* Success Banner */}
          {infoMsg && (
            <div className="mb-6 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  autoComplete="email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="you@supremepublicschool.edu.pk"
                  required
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={isResetting}
                  className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{isResetting ? 'Sending...' : 'Forgot Password?'}</span>
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-xl pl-10 pr-10 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Help Support Box */}
          <div className="mt-8 pt-6 border-t border-slate-800 text-center space-y-3">
            <p className="text-[11px] font-medium text-slate-400">
              Need an account or help accessing your portal?
            </p>
            <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl text-left space-y-2">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Contact the school administration office for portal account activation:
              </p>
              <div className="flex flex-col gap-1 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Mail className="w-3.5 h-3.5 text-emerald-400" />
                  <a href={`mailto:${schoolEmail}`} className="font-semibold text-emerald-400 hover:underline">{schoolEmail}</a>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="font-semibold text-emerald-400 select-all">{schoolPhone}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-900/40 px-6 py-4 text-center text-xs text-slate-500 relative z-10">
        <p>
          &copy; {new Date().getFullYear()} <strong className="text-slate-300">{schoolName}</strong>. All rights reserved.
        </p>
      </footer>
    </div>
  );
};
