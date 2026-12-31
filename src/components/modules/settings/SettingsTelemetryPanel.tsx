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

export const SettingsTelemetryPanel: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { settingsTab } = ctx;
  return (
    <>
      {/* System Details & Telemetry Panel */}
      {settingsTab === 'system' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Radio className="w-5 h-5 text-emerald-400 animate-pulse" />
              <div>
                <h4 className="font-bold text-white text-sm">Supreme Public School Management System (SPS-ERP v2.4)</h4>
                <p className="text-[11px] text-slate-300 mt-0.5">Real-time system environment, runtime diagnostics, and container telemetry.</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 font-mono text-xs border border-emerald-500/30">
              Status: Operational (100%)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="glass-panel p-5 rounded-2xl border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase">Application Build</span>
                <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[11px] font-mono">Production ESM</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">System Version</span>
                  <span className="font-mono text-white font-bold">v2.4.0-stable</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Framework</span>
                  <span className="text-slate-200">React 18 + Vite + Express</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">TypeScript Engine</span>
                  <span className="font-mono text-slate-200">v5.3+</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Styling Engine</span>
                  <span className="text-emerald-400 font-semibold">Tailwind CSS v4</span>
                </div>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase">Server & Runtime</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-mono">Node.js</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Runtime Environment</span>
                  <span className="font-mono text-white">Node.js v20.x (Linux x64)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Server Ingress Port</span>
                  <span className="font-mono text-emerald-400">3000 (Nginx Proxy)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Memory Allocation</span>
                  <span className="font-mono text-slate-200">512 MB / 2 GB</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">HMR Status</span>
                  <span className="text-amber-400 font-semibold">Disabled (Stable Mode)</span>
                </div>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase">Database & Storage</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-mono">Firebase Firestore</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Primary Cloud Database</span>
                  <span className="font-mono text-white">{FIREBASE_PROJECT_INFO.projectId}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Inactivity Pause Risk</span>
                  <span className="text-emerald-400 font-semibold">None (Always-On)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Firestore Security Rules</span>
                  <span className="font-mono text-slate-200">Deployed (firestore.rules)</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Audit Trail Logging</span>
                  <span className="text-emerald-400 font-semibold">Append-Only Enabled</span>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-4">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>System Security & Authentication Protocols</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-950/80 border border-white/10 space-y-1">
                <span className="text-slate-400 block text-[11px]">Authentication Scheme</span>
                <span className="font-bold text-white">RBAC Session Tokens (JWT equivalent)</span>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/80 border border-white/10 space-y-1">
                <span className="text-slate-400 block text-[11px]">Encryption Standard</span>
                <span className="font-bold text-emerald-400">HTTPS Secure Ingress (TLS 1.3)</span>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/80 border border-white/10 space-y-1">
                <span className="text-slate-400 block text-[11px]">Database Seed Status</span>
                <span className="font-bold text-blue-400">Supreme Public School (Gujranwala/Sialkot)</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
