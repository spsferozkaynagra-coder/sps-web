import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ArrowLeft,
  Loader2,
  GraduationCap,
  Briefcase,
  Award,
  Lock
} from 'lucide-react';
import { api } from '../../services/api';

interface CardVerificationPageProps {
  card: string;
  sig: string;
  version?: string;
  onExit: () => void;
}

export const CardVerificationPage: React.FC<CardVerificationPageProps> = ({ card, sig, version, onExit }) => {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.verifyPublicCard>> | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .verifyPublicCard(card, sig, version)
      .then((res) => {
        if (active) setResult(res);
      })
      .catch(() => {
        if (active) setError('Could not connect to the school verification server. Please check your internet connection.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [card, sig, version]);

  const isRevoked = Boolean(result?.isRevoked);
  const isSuperseded = Boolean(result?.isSuperseded);
  const isVerifiedActive = Boolean(result?.valid && result?.isActive && !isRevoked && !isSuperseded);
  const isVerifiedInactive = Boolean(result?.valid && !result?.isActive && !isRevoked && !isSuperseded);

  const getRoleIcon = () => {
    if (result?.cardType === 'principal') return <Award className="w-4 h-4 text-amber-400" />;
    if (result?.cardType === 'teacher') return <Briefcase className="w-4 h-4 text-emerald-400" />;
    if (result?.cardType === 'staff') return <Briefcase className="w-4 h-4 text-slate-300" />;
    return <GraduationCap className="w-4 h-4 text-blue-400" />;
  };

  return (
    <div className="min-h-screen bg-[#0D1117] text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        {/* School Identity Header */}
        <div className="flex items-center justify-center gap-3 text-center">
          <div className="w-10 h-10 rounded-xl bg-white p-0.5 border border-white/20 overflow-hidden shrink-0">
            <img
              src={result?.schoolLogo || '/logo.jpg'}
              alt="School Logo"
              className="w-full h-full object-contain rounded-lg"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="text-left">
            <div className="text-sm font-bold text-white tracking-tight">
              {result?.schoolName || 'Supreme Public School'}
            </div>
            <div className="text-[11px] text-slate-400">
              Official Digital ID Verification · {typeof window !== 'undefined' ? window.location.host : 'SPS Portal'}
            </div>
          </div>
        </div>

        {/* Main Verification Card */}
        <div className="rounded-2xl bg-slate-900/90 border border-white/10 shadow-2xl overflow-hidden">
          {loading ? (
            <div className="p-10 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-9 h-9 text-blue-400 animate-spin" />
              <div className="text-sm font-semibold text-white">Verifying ID card signature...</div>
              <p className="text-xs text-slate-400">Checking authenticity, revocation, and issue version.</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h1 className="text-lg font-bold text-white">Verification Unavailable</h1>
              <p className="text-xs text-slate-300 leading-relaxed">{error}</p>
            </div>
          ) : isVerifiedActive ? (
            <>
              <div className="bg-emerald-600/20 border-b border-emerald-500/30 px-6 py-4 flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-base font-bold text-emerald-300 leading-tight">
                    Verified Authentic Member
                  </h1>
                  <p className="text-[11px] text-emerald-100/80">
                    Active card v{result?.cardVersion || 1} confirmed in official registry
                  </p>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl bg-slate-800 border-2 border-emerald-500/40 overflow-hidden flex items-center justify-center shrink-0">
                    {result?.photo ? (
                      <img src={result.photo} alt={result.fullName || 'Member'} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl font-black text-emerald-300">
                        {(result?.fullName || 'S').charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-white leading-tight truncate">{result?.fullName}</h2>
                    {result?.fatherName && (
                      <div className="text-xs text-slate-400 mt-0.5 truncate">S/D of {result.fatherName}</div>
                    )}
                    <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-slate-200">
                      {getRoleIcon()}
                      <span>{result?.roleLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950/70 border border-white/10 divide-y divide-white/5 text-xs">
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">ID Card Code</span>
                    <span className="font-mono font-semibold text-white">{result?.cardCode} · v{result?.cardVersion || 1}</span>
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">Batch / Session</span>
                    <span className="font-semibold text-emerald-300">{result?.batchName}</span>
                  </div>
                  {result?.cardType === 'student' ? (
                    <>
                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <span className="text-slate-400">Class & Section</span>
                        <span className="font-semibold text-white">
                          {result.sectionName ? `${result.className} — ${result.sectionName}` : result.className}
                        </span>
                      </div>
                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <span className="text-slate-400">Roll Number</span>
                        <span className="font-bold text-white">{result.rollNumber}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <span className="text-slate-400">Designation</span>
                        <span className="font-semibold text-white">{result?.designation || result?.roleLabel}</span>
                      </div>
                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <span className="text-slate-400">Department</span>
                        <span className="font-semibold text-white">{result?.department || 'Campus'}</span>
                      </div>
                    </>
                  )}
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">Status</span>
                    <span className="font-bold text-emerald-400 uppercase">{result?.status}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[11px] text-slate-400 bg-slate-950/40 border border-white/5 rounded-lg p-3">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>Privacy protected: CNIC/B-Form, phone numbers, and home addresses are never shown on public QR verification.</span>
                </div>
              </div>
            </>
          ) : isRevoked ? (
            <div className="p-7 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-rose-300">ID Card Revoked / Cancelled</h1>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  The card for <span className="font-semibold text-white">{result?.fullName}</span> ({result?.cardCode}) has been officially <span className="text-rose-300 font-bold">REVOKED</span> and is no longer valid for campus entry.
                </p>
                {result?.revokedReason && (
                  <p className="text-[11px] text-rose-200/80 mt-2 bg-rose-950/40 border border-rose-500/20 rounded-lg px-3 py-2">
                    Reason: {result.revokedReason}
                  </p>
                )}
              </div>
            </div>
          ) : isSuperseded ? (
            <div className="p-7 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-400">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-amber-300">Replaced Old Card</h1>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {result?.message || 'This printed ID card has been replaced by a newer reissued version.'}
                </p>
                <p className="text-[11px] text-slate-400 mt-2">
                  Please ask for the latest card (v{result?.currentVersion}) or contact the school office.
                </p>
              </div>
            </div>
          ) : isVerifiedInactive ? (
            <div className="p-7 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-amber-300">Card Currently Inactive</h1>
                <p className="text-xs text-slate-300 mt-1">
                  This ID card belongs to <span className="font-semibold text-white">{result?.fullName}</span> ({result?.cardCode}), but their status is currently <span className="font-bold uppercase text-amber-300">{result?.status}</span>.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-7 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-rose-300">Unverified or Invalid ID Card</h1>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {result?.message || 'This QR code could not be verified as an authentic school ID card.'}
                </p>
              </div>
            </div>
          )}

          {result?.verifiedAt && (
            <div className="px-6 py-2.5 bg-slate-950/60 border-t border-white/5 text-[11px] text-slate-500 text-center">
              Verified on {new Date(result.verifiedAt).toLocaleString()}
            </div>
          )}
        </div>

        <button
          onClick={onExit}
          className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Open School Website & Portal</span>
        </button>
      </div>
    </div>
  );
};
