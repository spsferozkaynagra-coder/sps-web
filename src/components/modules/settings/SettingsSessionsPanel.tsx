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

export const SettingsSessionsPanel: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { editingSession, handleDeleteSession, handleSaveSession, handleSetActiveSession, newSession, openCreateSessionModal, openEditSessionModal, sessionActionLoading, sessions, setEditingSession, setNewSession, setShowSessionModal, settingsTab, showSessionModal } = ctx;
  return (
    <>
      {/* Academic Sessions Table with full CRUD */}
      {settingsTab === 'sessions' && (
        <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
          <div className="p-4 bg-white/5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Academic Sessions & Multi-Session Control</h3>
                <p className="text-[11px] text-slate-400">Manage academic years, activate terms, and filter students/fees by session</p>
              </div>
            </div>
            <button
              id="add-session-button"
              onClick={openCreateSessionModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-500/20 transition-all cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Session</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Session Name</th>
                  <th className="py-3 px-4">Start Date</th>
                  <th className="py-3 px-4">End Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Active Term</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {sessions.map((s) => (
                  <tr key={s.id} className={`transition-colors ${s.isCurrent ? 'bg-emerald-500/10' : 'hover:bg-white/5'}`}>
                    <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      <span>{s.name}</span>
                      {s.isCurrent && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/30 text-emerald-300 text-[11px] font-bold border border-emerald-500/40">
                          Current
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">{s.startDate}</td>
                    <td className="py-3.5 px-4 text-slate-300">{s.endDate}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${
                        s.isCurrent ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-white/10 border-white/15 text-slate-300'
                      }`}>
                        {s.isCurrent ? 'Active' : (s.status || 'Archived')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {s.isCurrent ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-500/40">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active Term
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSetActiveSession(s)}
                          disabled={sessionActionLoading === s.id}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-emerald-600/30 border border-white/15 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300 text-[11px] font-medium transition-all cursor-pointer"
                          title="Set this session as default active term"
                        >
                          Set as Active
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditSessionModal(s)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-blue-500/20 border border-white/10 hover:border-blue-500/40 text-slate-300 hover:text-blue-300 transition-all cursor-pointer"
                          title="Edit Session Details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSession(s)}
                          disabled={s.isCurrent || sessionActionLoading === s.id}
                          className={`p-1.5 rounded-lg border transition-all ${
                            s.isCurrent
                              ? 'opacity-30 cursor-not-allowed bg-white/5 border-white/10 text-slate-500'
                              : 'bg-white/5 hover:bg-rose-500/20 border-white/10 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 cursor-pointer'
                          }`}
                          title={s.isCurrent ? 'Cannot delete current active session' : 'Delete Academic Session'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Session Modal */}
      <Modal
        isOpen={showSessionModal}
        onClose={() => setShowSessionModal(false)}
        title={editingSession ? 'Edit Academic Session' : 'Add Academic Session'}
        subtitle="Manage academic cycles, dates, and session status for Supreme Public School"
      >
        <form onSubmit={handleSaveSession} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Session Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Academic Year 2026–2027"
              value={editingSession ? (editingSession.name || '') : (newSession.name || '')}
              onChange={(e) => {
                if (editingSession) {
                  setEditingSession({ ...editingSession, name: e.target.value });
                } else {
                  setNewSession({ ...newSession, name: e.target.value });
                }
              }}
              className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={editingSession ? (editingSession.startDate || '') : (newSession.startDate || '')}
                onChange={(e) => {
                  if (editingSession) {
                    setEditingSession({ ...editingSession, startDate: e.target.value });
                  } else {
                    setNewSession({ ...newSession, startDate: e.target.value });
                  }
                }}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">End Date</label>
              <input
                type="date"
                required
                value={editingSession ? (editingSession.endDate || '') : (newSession.endDate || '')}
                onChange={(e) => {
                  if (editingSession) {
                    setEditingSession({ ...editingSession, endDate: e.target.value });
                  } else {
                    setNewSession({ ...newSession, endDate: e.target.value });
                  }
                }}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editingSession ? !!editingSession.isCurrent : !!newSession.isCurrent}
                onChange={(e) => {
                  if (editingSession) {
                    setEditingSession({ ...editingSession, isCurrent: e.target.checked });
                  } else {
                    setNewSession({ ...newSession, isCurrent: e.target.checked });
                  }
                }}
                className="rounded border-white/20 text-emerald-600 focus:ring-emerald-500 w-4 h-4 bg-slate-900"
              />
              <span className="text-xs text-slate-300 font-medium">Set as Current Active Session for School</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowSessionModal(false)}
              className="px-4 py-2 text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              {editingSession ? 'Update Academic Session' : 'Create Academic Session'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};
