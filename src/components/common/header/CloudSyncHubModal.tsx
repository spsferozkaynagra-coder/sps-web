import React from 'react';
import {
  Database,
  X,
  RefreshCw,
  Clock,
  Layers,
  Shield,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check
} from 'lucide-react';
import {
  type SyncProgressUpdate,
  MONITORED_COLLECTIONS,
  FIREBASE_PROJECT_INFO
} from '../../../services/firestoreService';

interface CloudSyncHubModalProps {
  activeSyncTab: 'sync' | 'test' | 'collections' | 'rbac';
  setActiveSyncTab: (tab: 'sync' | 'test' | 'collections' | 'rbac') => void;
  isSyncing: boolean;
  syncProgress: SyncProgressUpdate | null;
  syncDone: boolean;
  syncError: string | null;
  isTesting: boolean;
  testResult: { ok: boolean; latencyMs: number; message: string } | null;
  copiedRules: boolean;
  onClose: () => void;
  onStartSync: () => void;
  onRunTest: () => void;
  onCopyRules: () => void;
}

export const CloudSyncHubModal: React.FC<CloudSyncHubModalProps> = ({
  activeSyncTab,
  setActiveSyncTab,
  isSyncing,
  syncProgress,
  syncDone,
  syncError,
  isTesting,
  testResult,
  copiedRules,
  onClose,
  onStartSync,
  onRunTest,
  onCopyRules
}) => {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/25">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Firebase Cloud &amp; RBAC Hub</h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  22 Collections
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">Project: {FIREBASE_PROJECT_INFO.projectId}</p>
            </div>
          </div>
          <button
            onClick={() => { if (!isSyncing) onClose(); }}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1 px-5 pt-3 border-b border-slate-800 bg-slate-950/60 overflow-x-auto shrink-0">
          {[
            { id: 'sync' as const, label: 'Cloud Push / Sync', icon: <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} /> },
            { id: 'test' as const, label: 'Live Connection Test', icon: <Clock className="w-3.5 h-3.5" /> },
            { id: 'collections' as const, label: `22 Collections (${MONITORED_COLLECTIONS.length})`, icon: <Layers className="w-3.5 h-3.5" /> },
            { id: 'rbac' as const, label: 'RBAC Security Model', icon: <Shield className="w-3.5 h-3.5" /> }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSyncTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-t-xl transition-all cursor-pointer flex items-center gap-2 border-b-2 ${
                activeSyncTab === tab.id
                  ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
          {activeSyncTab === 'sync' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 space-y-1">
                <p className="font-bold text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>Full Database Synchronization to Firestore</span>
                </p>
                <p className="text-slate-300 leading-relaxed text-[11px]">
                  This writes all 22 collections directly into your live Firebase Firestore project: students, teachers, staff, classes, sections, subjects, admissions, attendance, examinations, fee structures, vouchers, timetables, announcements, audit logs, and documents.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/50 space-y-1"><span className="text-[11px] font-bold text-slate-400 uppercase">Core Data</span><p className="font-bold text-white">4 Collections</p><p className="text-[11px] text-slate-400">Schools, Sessions, Users, Staff</p></div>
                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/50 space-y-1"><span className="text-[11px] font-bold text-slate-400 uppercase">Academics</span><p className="font-bold text-white">9 Collections</p><p className="text-[11px] text-slate-400">Students, Classes, Exams, Routine</p></div>
                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/50 space-y-1"><span className="text-[11px] font-bold text-slate-400 uppercase">Finance</span><p className="font-bold text-white">2 Collections</p><p className="text-[11px] text-slate-400">Structures &amp; 3-Copy Vouchers</p></div>
                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/50 space-y-1"><span className="text-[11px] font-bold text-slate-400 uppercase">Governance</span><p className="font-bold text-white">7 Collections</p><p className="text-[11px] text-slate-400">Admissions, Audit, Notices</p></div>
              </div>
              {isSyncing && syncProgress && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2.5 animate-in fade-in">
                  <div className="flex items-center justify-between text-xs text-amber-300 font-medium">
                    <span className="flex items-center gap-2"><RefreshCw className="w-3.5 h-3.5 animate-spin" /><span className="truncate max-w-xs">{syncProgress.step}</span></span>
                    <span className="font-mono font-bold">{syncProgress.total > 0 ? `${Math.round((syncProgress.count / syncProgress.total) * 100)}%` : 'Working...'}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-400 transition-all duration-300" style={{ width: `${syncProgress.total > 0 ? (syncProgress.count / syncProgress.total) * 100 : 25}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400"><span>Synced: {syncProgress.count} documents</span><span>Total: {syncProgress.total} documents</span></div>
                </div>
              )}
              {syncDone && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3 animate-in fade-in">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-emerald-300">Firebase Cloud Synchronization Completed!</p>
                    <p className="text-slate-300">All 22 collections have been successfully created and populated in Firestore.</p>
                  </div>
                </div>
              )}
              {syncError && (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 animate-in fade-in">
                  <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-rose-300">Sync Notice / Permission Check</p>
                    <p className="text-slate-300">{syncError}</p>
                    <p className="text-slate-400 text-[11px] mt-1">Verify Admin Google account in Settings &gt; Firebase Firestore.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSyncTab === 'test' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-xs">Direct Firestore Connection Probe</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Tests round-trip read/write ping against Firestore project servers.</p>
                  </div>
                  <button onClick={onRunTest} disabled={isTesting} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 cursor-pointer">
                    <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                    <span>{isTesting ? 'Pinging Firestore...' : 'Run Probe Test'}</span>
                  </button>
                </div>
                {testResult && (
                  <div className={`p-4 rounded-xl border text-xs space-y-2 animate-in fade-in ${testResult.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-200'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold flex items-center gap-1.5">
                        {testResult.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                        {testResult.ok ? 'Connection Operational (Online)' : 'Connection Failed / Locked'}
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-black/40">Latency: {testResult.latencyMs}ms</span>
                    </div>
                    <p className="text-[11px] text-slate-300">{testResult.message}</p>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1"><span className="text-[11px] text-slate-400 uppercase font-bold">Configured Project ID</span><p className="font-mono font-bold text-white text-xs">{FIREBASE_PROJECT_INFO.projectId}</p></div>
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1"><span className="text-[11px] text-slate-400 uppercase font-bold">SDK Mode</span><p className="font-mono font-bold text-emerald-400 text-xs">Firebase JS SDK v12.18 (Web)</p></div>
              </div>
            </div>
          )}

          {activeSyncTab === 'collections' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-400">SPS-ERP tracks 22 distinct Firestore collections covering all school administration requirements:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                {MONITORED_COLLECTIONS.map((c, i) => (
                  <div key={c.key} className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-white truncate text-[11px]">{i + 1}. {c.name}</p>
                      <p className="font-mono text-[11px] text-amber-400 truncate">/{c.firestoreCollection}</p>
                    </div>
                    <span className={`text-[11px] uppercase px-1.5 py-0.5 rounded font-bold shrink-0 ${c.category === 'core' ? 'bg-blue-500/20 text-blue-300' : c.category === 'academics' ? 'bg-emerald-500/20 text-emerald-300' : c.category === 'finance' ? 'bg-amber-500/20 text-amber-300' : 'bg-purple-500/20 text-purple-300'}`}>{c.category}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSyncTab === 'rbac' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/25">
                <div>
                  <h4 className="font-bold text-indigo-200 text-xs">Zero-Trust Role-Based Access Control (RBAC)</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Permissions strictly enforced across client, server, and cloud security rules.</p>
                </div>
                <button onClick={onCopyRules} className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-indigo-600/20">
                  {copiedRules ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRules ? 'Copied to Clipboard!' : 'Copy firestore.rules'}</span>
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  ['1. Super Admin (admin)', 'ALL ACCESS (*)', 'text-emerald-400', 'bg-emerald-500/20 text-emerald-300', 'Complete institutional ownership, system resets, user account creation, and fee structure management.'],
                  ['2. Principal (principal)', 'ACADEMIC & STAFF HEAD', 'text-indigo-400', 'bg-indigo-500/20 text-indigo-300', 'Admission approvals, examination scheduling & gazette publishing, staff oversight, and institutional circulars.'],
                  ['3. Teaching Faculty (teacher)', 'CLASSROOM LEADERSHIP', 'text-blue-400', 'bg-blue-500/20 text-blue-300', 'Mark daily attendance for assigned class, enter and update examination marks for assigned subjects, view student list.'],
                  ['4. Student / Parent (student)', 'SELF-SERVICE ONLY', 'text-purple-400', 'bg-purple-500/20 text-purple-300', 'Strictly restricted to viewing own academic records, report cards, monthly fee vouchers, and school timetable.'],
                  ['5. Accounts & Support Staff (staff)', 'CLERICAL & FINANCE', 'text-amber-400', 'bg-amber-500/20 text-amber-300', 'Process admission inquiries, generate 3-copy fee vouchers, record payments, and manage physical documents.']
                ].map(([title, badge, tc, bc, desc]) => (
                  <div key={title} className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className={`font-bold ${tc}`}>{title}</span>
                      <span className={`text-[11px] px-2 py-0.5 rounded font-mono ${bc}`}>{badge}</span>
                    </div>
                    <p className="text-[11px] text-slate-300">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-400">{activeSyncTab === 'sync' ? `${MONITORED_COLLECTIONS.length} collections ready` : 'SPS-ERP Enterprise Engine'}</span>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer">Close</button>
            {activeSyncTab === 'sync' && (
              <button id="execute-firestore-sync-button" onClick={onStartSync} disabled={isSyncing} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer">
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Uploading 22 Collections...' : syncDone ? 'Re-Sync All Data' : 'Upload All 22 Collections'}</span>
              </button>
            )}
            {activeSyncTab === 'test' && (
              <button onClick={onRunTest} disabled={isTesting} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer">
                <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                <span>Re-test Ping</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
