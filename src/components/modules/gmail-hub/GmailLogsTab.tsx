import React, { useMemo, useState } from 'react';
import { Clock, Search, Mail } from 'lucide-react';
import { GMAIL_CATEGORIES, getGmailCategoryMeta } from './gmailTemplates';

export interface EmailLogEntry {
  id: string;
  to: string;
  recipientName?: string;
  recipientRole?: string;
  category?: string;
  className?: string;
  sectionName?: string;
  sessionName?: string;
  subject: string;
  status: 'sent' | 'queued' | 'failed';
  message?: string;
  sentBy?: string;
  createdAt: string;
}

interface GmailLogsTabProps {
  logs: EmailLogEntry[];
}

export const GmailLogsTab: React.FC<GmailLogsTabProps> = ({ logs }) => {
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [queryText, setQueryText] = useState('');

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    logs.forEach((l) => {
      const key = l.category || 'general';
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [logs]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return logs.filter((l) => {
      if (catFilter !== 'all' && (l.category || 'general') !== catFilter) return false;
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (q) {
        const hay = `${l.to} ${l.recipientName || ''} ${l.subject} ${l.className || ''} ${l.sectionName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, catFilter, statusFilter, queryText]);

  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-400" />
          Gmail Sent History &amp; Category Tracking ({filtered.length} / {logs.length})
        </h3>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search email, name, subject..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-slate-950 border border-white/10 text-white"
          />
        </div>
      </div>

      {/* Category Summary Chips */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCatFilter('all')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
            catFilter === 'all' ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-950 text-slate-400 border-white/10'
          }`}
        >
          All ({logs.length})
        </button>
        {GMAIL_CATEGORIES.filter((c) => categoryCounts[c.id]).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCatFilter(c.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
              catFilter === c.id ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-slate-950 text-slate-300 border-white/10'
            }`}
          >
            {c.shortLabel} ({categoryCounts[c.id]})
          </button>
        ))}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="ml-auto px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-950 border border-white/10 text-slate-300"
        >
          <option value="all">All Statuses</option>
          <option value="sent">Sent</option>
          <option value="queued">Queued (7d)</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
          <Mail className="w-6 h-6 text-slate-600" />
          <span>No emails match these filters yet.</span>
        </div>
      ) : (
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {filtered.map((l) => {
            const catMeta = getGmailCategoryMeta(l.category);
            return (
              <div key={l.id} className="p-3 rounded-xl bg-slate-950 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {catMeta && (
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${catMeta.badgeClass}`}>
                        {catMeta.shortLabel}
                      </span>
                    )}
                    <p className="font-semibold text-white truncate">{l.subject}</p>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    To: <span className="text-slate-200">{l.recipientName ? `${l.recipientName} <${l.to}>` : l.to}</span>
                    {l.className ? ` · ${l.className}${l.sectionName ? ` (${l.sectionName})` : ''}` : ''}
                    {l.sessionName ? ` · ${l.sessionName}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {new Date(l.createdAt).toLocaleString()} {l.sentBy ? `· By ${l.sentBy}` : ''}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase shrink-0 self-start sm:self-center ${
                    l.status === 'sent'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : l.status === 'queued'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {l.status}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
