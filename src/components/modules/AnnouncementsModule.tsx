import React, { useState, useEffect } from 'react';
import { Announcement } from '../../types';
import { api } from '../../services/api';
import { Modal } from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import {
  Bell,
  Plus,
  Calendar,
  AlertCircle,
  Megaphone,
  UserCheck,
  Globe
} from 'lucide-react';

export const AnnouncementsModule: React.FC = () => {
  const { currentUser } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newNotice, setNewNotice] = useState<Partial<Announcement>>({
    title: '',
    content: '',
    targetAudience: 'all',
    priority: 'medium',
    publishedDate: new Date().toISOString().split('T')[0]
  });

  const loadData = async () => {
    try {
      const data = await api.getAnnouncements();
      setAnnouncements(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.saveAnnouncement({
        ...newNotice,
        publishedBy: currentUser?.name || 'Principal Office'
      });
      setShowAddModal(false);
      await loadData();
      alert('Official notice broadcasted to community!');
    } catch (e) {
      alert('Failed to publish announcement');
    }
  };

  const canPost = currentUser?.role === 'super_admin' || currentUser?.role === 'admin' || currentUser?.role === 'principal';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-amber-400" />
            <span>Institutional Announcements & Notice Board</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Official administrative directives, exam dates, holiday schedules, and event circulars
          </p>
        </div>

        {canPost && (
          <button
            id="post-new-announcement-button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-amber-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Publish Circular</span>
          </button>
        )}
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {announcements.map((notice) => (
          <div
            key={notice.id}
            className={`p-5 rounded-2xl border glass-panel shadow-xl shadow-black/20 transition-all ${
              notice.priority === 'high' ? 'border-rose-500/30 bg-rose-500/10' :
              notice.priority === 'medium' ? 'border-amber-500/30 bg-amber-500/10' :
              'border-white/10 bg-white/5'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                  notice.priority === 'high' ? 'bg-rose-500/20 border-rose-500/40 text-rose-300' :
                  notice.priority === 'medium' ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' :
                  'bg-blue-500/20 border-blue-500/40 text-blue-300'
                }`}>
                  {notice.priority} Priority
                </span>
                <span className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-slate-400" /> Audience: <span className="text-white capitalize">{notice.targetAudience}</span>
                </span>
              </div>
              <span className="text-xs text-slate-400 font-medium">Published on {notice.publishedDate}</span>
            </div>

            <h3 className="text-base font-bold text-white mt-2">{notice.title}</h3>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{notice.content}</p>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
              <span>Authority: <strong className="text-white">{notice.publishedBy}</strong></span>
              <span className="text-emerald-400 font-semibold">Official Dispatch</span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Broadcast Institutional Circular"
        subtitle="Distribute notices across faculty, students, and parent portals"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateNotice} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Circular Headline</label>
            <input
              type="text"
              value={newNotice.title || ''}
              onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
              required
              placeholder="e.g. Schedule for Mid-Term Examinations 2025–2026"
              className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-400 backdrop-blur-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Target Audience</label>
              <select
                value={newNotice.targetAudience || 'all'}
                onChange={(e) => setNewNotice({ ...newNotice, targetAudience: e.target.value as any })}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-400"
              >
                <option value="all" className="bg-slate-900 text-white">All (School-Wide)</option>
                <option value="students" className="bg-slate-900 text-white">Students Only</option>
                <option value="teachers" className="bg-slate-900 text-white">Teaching Faculty Only</option>
                <option value="staff" className="bg-slate-900 text-white">Staff Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Priority Level</label>
              <select
                value={newNotice.priority || 'medium'}
                onChange={(e) => setNewNotice({ ...newNotice, priority: e.target.value as any })}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-400"
              >
                <option value="high" className="bg-slate-900 text-white">High (Urgent Announcement)</option>
                <option value="medium" className="bg-slate-900 text-white">Medium (Standard Circular)</option>
                <option value="low" className="bg-slate-900 text-white">Low (General Information)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Circular Content / Directives</label>
            <textarea
              rows={4}
              value={newNotice.content || ''}
              onChange={(e) => setNewNotice({ ...newNotice, content: e.target.value })}
              required
              placeholder="Detailed instructions for faculty, students, and administration..."
              className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-400 backdrop-blur-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 text-xs text-slate-300 hover:bg-white/10 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-amber-500/20 transition-all"
            >
              Broadcast Circular
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
