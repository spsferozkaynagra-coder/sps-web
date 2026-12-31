import React, { useMemo, useState } from 'react';
import { AlertTriangle, Mail, MessageCircle, Search, CheckCircle2 } from 'lucide-react';
import type { ClassItem, FeeVoucher, Section, Student } from '../../../types';
import { cloudCenterService } from '../../../services/cloudCenterService';
import { buildDriveFolderSegments, normalizeSessionLabel } from '../../../utils/driveFolderPath';
import { buildWhatsAppUrl } from '../../../utils/whatsappFallback';

interface FeeDefaulterRemindersPanelProps {
  vouchers: FeeVoucher[];
  students: Student[];
  classes: ClassItem[];
  sections: Section[];
  activeSessionName: string;
  senderName: string;
  onStatus: (msg: { ok: boolean; text: string }) => void;
  onRefreshLogs: () => void;
}

interface DefaulterRow {
  voucher: FeeVoucher;
  student?: Student;
  email: string;
  phone: string;
  daysOverdue: number;
  className: string;
  sectionName: string;
}

export const FeeDefaulterRemindersPanel: React.FC<FeeDefaulterRemindersPanelProps> = ({
  vouchers,
  students,
  classes,
  sections,
  activeSessionName,
  senderName,
  onStatus,
  onRefreshLogs
}) => {
  const [minDaysOverdue, setMinDaysOverdue] = useState<number>(3);
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [onlyMissingEmail, setOnlyMissingEmail] = useState(false);
  const [sending, setSending] = useState(false);

  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c.name])), [classes]);
  const sectionMap = useMemo(() => new Map(sections.map((s) => [s.id, s.name])), [sections]);

  const defaulters: DefaulterRow[] = useMemo(() => {
    const todayMs = Date.now();
    const q = searchText.trim().toLowerCase();
    return vouchers
      .filter((v) => (Number(v.dueAmount) || 0) > 0 && v.status !== 'paid')
      .map((v) => {
        const stu = studentMap.get(v.studentId);
        const dueMs = Date.parse(v.dueDate || '');
        const daysOverdue = Number.isFinite(dueMs) ? Math.floor((todayMs - dueMs) / 86400000) : 0;
        const email = (stu?.guardian?.email || stu?.email || '').trim();
        const phone = (stu?.fatherPhone || stu?.guardian?.phone || stu?.contactNumber || '').trim();
        const className = classMap.get(v.classId) || v.classId || 'General Class';
        const sectionName = stu?.sectionId ? sectionMap.get(stu.sectionId) || '' : '';
        return { voucher: v, student: stu, email, phone, daysOverdue, className, sectionName };
      })
      .filter((r) => {
        if (minDaysOverdue > 0 && r.daysOverdue < minDaysOverdue) return false;
        if (classFilter && r.voucher.classId !== classFilter) return false;
        if (sectionFilter && r.student?.sectionId !== sectionFilter) return false;
        if (onlyMissingEmail && r.email.includes('@')) return false;
        if (q) {
          const hay = `${r.voucher.studentName} ${r.voucher.voucherNumber} ${r.className} ${r.phone} ${r.email}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.daysOverdue - a.daysOverdue);
  }, [vouchers, studentMap, classMap, sectionMap, minDaysOverdue, classFilter, sectionFilter, onlyMissingEmail, searchText]);

  const emailReady = defaulters.filter((d) => d.email.includes('@'));
  const missingEmail = defaulters.filter((d) => !d.email.includes('@'));
  const totalDue = defaulters.reduce((sum, d) => sum + (Number(d.voucher.dueAmount) || 0), 0);

  const buildReminderText = (r: DefaulterRow) =>
    `Assalam-o-Alaikum,\n` +
    `This is a polite reminder from Supreme Public School regarding the pending fee voucher #${r.voucher.voucherNumber} ` +
    `for ${r.voucher.studentName} (${r.className}${r.sectionName ? ` - ${r.sectionName}` : ''}).\n` +
    `Pending Amount: Rs ${Number(r.voucher.dueAmount || 0).toLocaleString()}\n` +
    `Billing Month: ${r.voucher.billingMonth}\n` +
    `Due Date: ${r.voucher.dueDate || 'N/A'}${r.daysOverdue > 0 ? ` (${r.daysOverdue} day(s) overdue)` : ''}\n` +
    `Kindly clear the dues at your earliest convenience. Thank you!`;

  const handleBatchEmailReminders = async () => {
    if (emailReady.length === 0) {
      onStatus({ ok: false, text: 'No defaulters in the current filter have a valid Gmail address. Use WhatsApp fallback below.' });
      return;
    }
    setSending(true);
    try {
      const sessionName = normalizeSessionLabel(activeSessionName);
      let sent = 0;
      let queued = 0;
      for (const r of emailReady.slice(0, 450)) {
        const res = await cloudCenterService.syncArtifact({
          category: 'fee_voucher',
          title: `Fee Reminder — ${r.voucher.studentName} (${r.voucher.voucherNumber})`,
          fileName: `REMINDER_${r.voucher.voucherNumber}.pdf`,
          studentId: r.voucher.studentId,
          classId: r.voucher.classId,
          sessionName,
          className: r.className,
          sectionName: r.sectionName || 'All Sections',
          folderSegments: buildDriveFolderSegments({
            session: sessionName,
            className: r.className,
            sectionName: r.sectionName || 'All Sections',
            category: 'Fee Vouchers',
            scope: 'class'
          }),
          visibility: 'student',
          uploadedBy: senderName,
          notifyEmail: r.email,
          recipientName: r.voucher.studentName,
          recipientRole: 'parent',
          emailSubject: `Polite Fee Reminder — ${r.voucher.studentName} (${r.voucher.billingMonth})`,
          emailBody: buildReminderText(r),
          metadata: {
            voucherNumber: r.voucher.voucherNumber,
            dueAmount: r.voucher.dueAmount,
            daysOverdue: r.daysOverdue
          }
        });
        if (res.emailStatus === 'sent') sent += 1;
        else if (res.emailStatus === 'queued') queued += 1;
      }
      onStatus({
        ok: true,
        text: `Fee reminders dispatched — Sent: ${sent}, Queued (7d safe): ${queued}. (${missingEmail.length} missing Gmail — use WhatsApp buttons below.)`
      });
      onRefreshLogs();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#070d1b] border border-blue-500/20">
          <span className="text-[11px] uppercase font-bold text-slate-400">Filtered Defaulters</span>
          <p className="text-xl font-black text-white mt-1">{defaulters.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#070d1b] border border-rose-500/20">
          <span className="text-[11px] uppercase font-bold text-slate-400">Total Overdue PKR</span>
          <p className="text-xl font-black text-rose-300 mt-1">Rs {totalDue.toLocaleString()}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#070d1b] border border-blue-500/25">
          <span className="text-[11px] uppercase font-bold text-slate-400">Gmail Ready</span>
          <p className="text-xl font-black text-blue-300 mt-1">{emailReady.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#070d1b] border border-amber-500/25">
          <span className="text-[11px] uppercase font-bold text-slate-400">Missing Email (Use WhatsApp)</span>
          <p className="text-xl font-black text-amber-300 mt-1">{missingEmail.length}</p>
        </div>
      </div>

      {/* Filters & Batch Action */}
      <div className="p-5 rounded-2xl bg-[#070d1b] border border-blue-500/20 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Auto Fee Defaulter Reminders (Gmail + WhatsApp Fallback)
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Target vouchers 3+ days past due date. Parents missing Gmail automatically get one-click WhatsApp links.
            </p>
          </div>
          <button
            type="button"
            disabled={sending || emailReady.length === 0}
            onClick={() => void handleBatchEmailReminders()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{sending ? 'Sending...' : `Send Polite Gmail Reminders (${emailReady.length})`}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search student, voucher #, phone..."
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white"
            />
          </div>
          <select value={minDaysOverdue} onChange={(e) => setMinDaysOverdue(Number(e.target.value))} className="px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white">
            <option value={0}>Any Unpaid Voucher</option>
            <option value={3}>3+ Days Overdue (Recommended)</option>
            <option value={7}>7+ Days Overdue</option>
            <option value={15}>15+ Days Overdue</option>
            <option value={30}>30+ Days Overdue</option>
          </select>
          <select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setSectionFilter(''); }} className="px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white">
            <option value="">All Classes</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} disabled={!classFilter} className="px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white disabled:opacity-50">
            <option value="">All Sections</option>
            {sections.filter((s) => s.classId === classFilter).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <label className="inline-flex items-center gap-2 text-[11px] text-amber-300 cursor-pointer">
          <input type="checkbox" checked={onlyMissingEmail} onChange={(e) => setOnlyMissingEmail(e.target.checked)} className="w-3.5 h-3.5 accent-amber-500" />
          <span>Show only parents missing Gmail (WhatsApp priority list)</span>
        </label>

        {defaulters.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            <span>No fee defaulters match the current filter!</span>
          </div>
        ) : (
          <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
            {defaulters.map((r) => {
              const waUrl = buildWhatsAppUrl(r.phone, buildReminderText(r));
              return (
                <div key={r.voucher.id} className="p-3 rounded-xl bg-[#040812] border border-blue-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-white truncate">
                      {r.voucher.studentName} <span className="font-normal text-slate-400">· {r.className}{r.sectionName ? ` (${r.sectionName})` : ''}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      #{r.voucher.voucherNumber} · {r.voucher.billingMonth} · Due <span className="text-rose-300 font-semibold">Rs {Number(r.voucher.dueAmount).toLocaleString()}</span>
                      {r.daysOverdue > 0 && <span className="text-amber-300 font-semibold"> · {r.daysOverdue}d overdue</span>}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      Email: {r.email || 'Missing'} · Phone: {r.phone || 'Missing'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {r.email.includes('@') && (
                      <span className="px-2 py-1 rounded-lg bg-blue-500/15 text-blue-300 border border-blue-500/25 text-[11px] font-bold">
                        Gmail OK
                      </span>
                    )}
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-500">No phone</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
