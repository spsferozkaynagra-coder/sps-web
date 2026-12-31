import React, { useState, useEffect } from 'react';
import { School, AcademicSession, Teacher, Staff } from '../../../types';
import { api } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { Modal } from '../../common/Modal';
import { CloudinaryUploader } from '../../common/CloudinaryUploader';
import { processSignatureImage } from '../../../utils/processSignatureImage';
import { UserManagementModule } from '../UserManagementModule';
import {
  Settings,
  Building2,
  Calendar,
  RefreshCw,
  Save,
  CheckCircle2,
  Plus,
  Phone,
  Mail,
  MapPin,
  Edit2,
  Trash2,
  Radio,
  Clock,
  Shield,
  UserCheck,
  Database,
  AlertCircle,
  LogIn,
  LogOut,
  Download,
  PenTool,
  Upload
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  firestoreSync,
  FIREBASE_PROJECT_INFO,
  FirestoreHealthReport,
  MONITORED_COLLECTIONS,
  SyncProgressUpdate,
  AutoSyncState
} from '../../../services/firestoreService';
import { offlineQueue, OfflineSyncState } from '../../../services/offlineQueue';

export const SettingsFirebasePanel: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { autoSyncState, fbActionBanner, fbEmail, fbReport, fbSyncProgress, handleFlushPendingQueue, handleGoogleSignIn, handleGoogleSignOut, handlePullFromFirestore, handleToggleAutoSync, isFlushingQueue, isLoadingFbStatus, isPullingFb, isSigningInGoogle, isSyncingFb, isTestingFb, offlineState, settingsTab, startFirebaseSync, testFirebaseConnection } = ctx;
  return (
    <>
      {/* Firebase Firestore Live Diagnostics Panel */}
      {settingsTab === 'firebase' && (
        <div className="space-y-5">
          {/* Live Status Summary Bar */}
          <div className={`p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
            fbReport?.state === 'connected'
              ? 'bg-emerald-500/5 border-emerald-500/25'
              : fbReport?.state === 'error' || fbReport?.state === 'permission_denied'
              ? 'bg-rose-500/5 border-rose-500/25'
              : 'bg-amber-500/5 border-amber-500/25'
          }`}>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-semibold text-white text-sm">Firebase Firestore Database</h4>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className={`text-xs font-semibold ${
                  fbReport?.state === 'connected'
                    ? 'text-emerald-400'
                    : fbReport?.state === 'error' || fbReport?.state === 'permission_denied'
                    ? 'text-rose-400'
                    : 'text-amber-400'
                }`}>
                  {isLoadingFbStatus
                    ? 'Checking live status...'
                    : fbReport?.state === 'connected'
                    ? 'Connected Live'
                    : fbReport?.state === 'empty'
                    ? 'Connected (Empty)'
                    : fbReport?.state === 'needs_auth'
                    ? 'Google Sign-In Required'
                    : fbReport?.state === 'permission_denied'
                    ? 'Permission Denied'
                    : fbReport?.state === 'error'
                    ? 'Error'
                    : 'Not Checked'}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {fbReport?.message || 'Inspecting Firebase Firestore connection and all 22 collections.'}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400 font-mono tabular-nums pt-0.5">
                <span>Project: {FIREBASE_PROJECT_INFO.projectId}</span>
                <span aria-hidden="true">·</span>
                <span>DB: {FIREBASE_PROJECT_INFO.databaseId}</span>
                <span aria-hidden="true">·</span>
                <span>Latency: {fbReport?.latencyMs ?? 0}ms</span>
                <span aria-hidden="true">·</span>
                <span>Ready: {fbReport?.collectionsReady ?? 0}/{MONITORED_COLLECTIONS.length}</span>
                <span aria-hidden="true">·</span>
                <span>Docs: {fbReport?.totalDocs ?? 0}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!fbEmail ? (
                <button
                  id="settings-firebase-google-signin-btn"
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSigningInGoogle}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isSigningInGoogle ? 'Signing In...' : 'Sign in with Google'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignOut}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-medium text-xs flex items-center gap-1.5 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              )}

              <button
                type="button"
                onClick={testFirebaseConnection}
                disabled={isTestingFb || isLoadingFbStatus}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-medium text-xs flex items-center gap-1.5 border border-slate-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Clock className={`w-3.5 h-3.5 ${isTestingFb ? 'animate-spin' : ''}`} />
                <span>{isTestingFb ? 'Testing...' : 'Test Connection'}</span>
              </button>

              <button
                type="button"
                onClick={handlePullFromFirestore}
                disabled={isPullingFb || !fbEmail}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-medium text-xs flex items-center gap-1.5 border border-slate-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className={`w-3.5 h-3.5 ${isPullingFb ? 'animate-pulse' : ''}`} />
                <span>{isPullingFb ? 'Loading...' : 'Load from Firestore'}</span>
              </button>

              <button
                id="settings-sync-all-firebase-btn"
                type="button"
                onClick={startFirebaseSync}
                disabled={isSyncingFb || !fbEmail}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingFb ? 'animate-spin' : ''}`} />
                <span>{isSyncingFb ? 'Syncing...' : 'Sync All 22 Collections'}</span>
              </button>
            </div>
          </div>

          {/* Real-Time Auto-Sync Control Strip */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`w-2 h-2 rounded-full shrink-0 ${
                  !autoSyncState.enabled
                    ? 'bg-slate-500'
                    : autoSyncState.status === 'syncing'
                    ? 'bg-blue-400 animate-pulse'
                    : autoSyncState.status === 'permission_denied' || autoSyncState.status === 'error'
                    ? 'bg-rose-400'
                    : autoSyncState.status === 'needs_auth' || autoSyncState.status === 'queued'
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`} />
                <p className="text-slate-100 font-semibold">
                  Real-Time Auto-Sync
                </p>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className={`font-medium ${
                  !autoSyncState.enabled
                    ? 'text-slate-400'
                    : autoSyncState.status === 'syncing'
                    ? 'text-blue-400'
                    : autoSyncState.status === 'permission_denied' || autoSyncState.status === 'error'
                    ? 'text-rose-400'
                    : autoSyncState.status === 'needs_auth' || autoSyncState.status === 'queued'
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}>
                  {!autoSyncState.enabled
                    ? 'Paused'
                    : autoSyncState.status === 'syncing'
                    ? 'Syncing changes...'
                    : autoSyncState.status === 'synced'
                    ? 'Live & Active'
                    : autoSyncState.status === 'needs_auth'
                    ? 'Waiting for Google Sign-In'
                    : autoSyncState.status === 'queued'
                    ? 'Queued Offline'
                    : autoSyncState.status === 'permission_denied'
                    ? 'Permission Denied'
                    : autoSyncState.status === 'error'
                    ? 'Sync Error'
                    : 'Ready'}
                </span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Every create, update, or delete across all 22 collections is coalesced and pushed automatically to Firestore when signed in as verified Admin. Plaintext passwords are never uploaded.
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-slate-400 tabular-nums pt-0.5">
                <span>Network: {offlineState.isOnline ? 'Online' : 'Offline (Saving Locally)'}</span>
                <span aria-hidden="true">·</span>
                <span>Auth: {fbEmail || 'Not signed in'}</span>
                <span aria-hidden="true">·</span>
                <span>Offline Queue: {offlineState.pendingApiCount}</span>
                <span aria-hidden="true">·</span>
                <span>Firestore Pending: {autoSyncState.pendingCount}</span>
                <span aria-hidden="true">·</span>
                <span>Session Synced: {autoSyncState.syncedCount}</span>
                {autoSyncState.lastSyncedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Last: {new Date(autoSyncState.lastSyncedAt).toLocaleTimeString()}
                      {autoSyncState.lastCollection ? ` (/${autoSyncState.lastCollection})` : ''}
                    </span>
                  </>
                )}
              </div>
              {(autoSyncState.lastError || offlineState.lastError) && (
                <p className="text-[11px] text-rose-300 font-medium pt-0.5">
                  {autoSyncState.lastError || offlineState.lastError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {offlineState.totalPendingCount > 0 && (
                <button
                  type="button"
                  onClick={handleFlushPendingQueue}
                  disabled={isFlushingQueue || !offlineState.isOnline}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 font-semibold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isFlushingQueue ? 'animate-spin' : ''}`} />
                  <span>Sync {offlineState.totalPendingCount} Pending</span>
                </button>
              )}

              <button
                id="settings-toggle-autosync-btn"
                type="button"
                onClick={handleToggleAutoSync}
                className={`px-3.5 py-2 rounded-xl font-semibold text-xs flex items-center gap-1.5 border transition-colors whitespace-nowrap cursor-pointer ${
                  autoSyncState.enabled
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{autoSyncState.enabled ? 'Auto-Sync ON' : 'Auto-Sync OFF'}</span>
              </button>
            </div>
          </div>

          {/* Action / Error Banner */}
          {(fbActionBanner || fbReport?.error) && (
            <div className={`p-4 rounded-2xl border text-xs flex items-start gap-3 ${
              fbActionBanner?.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                : fbActionBanner?.type === 'warning'
                ? 'bg-amber-500/10 border-amber-500/25 text-amber-200'
                : 'bg-rose-500/10 border-rose-500/25 text-rose-200'
            }`}>
              {fbActionBanner?.type === 'success'
                ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                : <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${fbActionBanner?.type === 'warning' ? 'text-amber-400' : 'text-rose-400'}`} />}
              <p className="font-medium break-words">
                {fbActionBanner?.text || fbReport?.error}
              </p>
            </div>
          )}

          {/* Sync Progress Indicator */}
          {fbSyncProgress && (isSyncingFb || isPullingFb) && (
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium">{fbSyncProgress.step}</span>
                <span className="font-mono tabular-nums text-emerald-400">
                  {Math.min(100, Math.round((fbSyncProgress.count / Math.max(fbSyncProgress.total, 1)) * 100))}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.round((fbSyncProgress.count / Math.max(fbSyncProgress.total, 1)) * 100))}%` }}
                />
              </div>
            </div>
          )}

          {/* Live Per-Collection Health Table */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-white text-sm">Live Firestore Collection Health (22 Collections)</h4>
                <p className="text-xs text-slate-400 mt-0.5">Quota-efficient server document counts across all school modules.</p>
              </div>
              {fbReport?.checkedAt && (
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  Checked {new Date(fbReport.checkedAt).toLocaleTimeString()}
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-5 font-medium">Module</th>
                    <th className="py-2.5 px-4 font-medium">Collection</th>
                    <th className="py-2.5 px-4 font-medium text-right">Docs</th>
                    <th className="py-2.5 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {(fbReport?.collections || MONITORED_COLLECTIONS.map((m) => ({
                    key: m.key,
                    name: m.name,
                    collectionName: m.firestoreCollection,
                    category: m.category,
                    count: 0,
                    status: 'empty' as const
                  }))).map((col) => (
                    <tr key={col.key} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-2.5 px-5 font-medium text-slate-200">{col.name}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-400">/{col.collectionName}</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-200">{col.count}</td>
                      <td className="py-2.5 px-5">
                        <div className="flex flex-col">
                          <span className={`font-medium ${
                            col.status === 'ok'
                              ? 'text-emerald-400'
                              : col.status === 'empty'
                              ? 'text-slate-400'
                              : 'text-rose-400'
                          }`}>
                            {col.status === 'ok' ? 'Active' : col.status === 'empty' ? 'Empty' : 'Error'}
                          </span>
                          {col.error && (
                            <span className="text-[11px] font-mono text-rose-300/80 max-w-md truncate" title={col.error}>
                              {col.error}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

    </>
  );
};
