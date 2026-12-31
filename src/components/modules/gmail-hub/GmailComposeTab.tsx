import React, { useMemo, useState } from 'react';
import { Send, Users, FolderTree, Upload, MessageCircle } from 'lucide-react';
import type { AcademicSession, ClassItem, Section, Staff, Student, Teacher } from '../../../types';
import { cloudCenterService, type CloudCenterCategory } from '../../../services/cloudCenterService';
import { buildDriveFolderSegments, normalizeSessionLabel } from '../../../utils/driveFolderPath';
import { buildWhatsAppUrl } from '../../../utils/whatsappFallback';
import { GMAIL_CATEGORIES } from './gmailTemplates';

interface GmailComposeTabProps {
  sessions: AcademicSession[];
  classes: ClassItem[];
  sections: Section[];
  students: Student[];
  teachers: Teacher[];
  staff: Staff[];
  superAdminEmail: string;
  senderName: string;
  onStatus: (msg: { ok: boolean; text: string }) => void;
  onRefreshLogs: () => void;
}

type AudienceMode =
  | 'single'
  | 'class_section'
  | 'all_students'
  | 'all_teachers'
  | 'all_staff'
  | 'all_school'
  | 'super_admin';

export const GmailComposeTab: React.FC<GmailComposeTabProps> = ({
  sessions,
  classes,
  sections,
  students,
  teachers,
  staff,
  superAdminEmail,
  senderName,
  onStatus,
  onRefreshLogs
}) => {
  const defaultSession = sessions.find((s) => s.isCurrent)?.name || '2026-2027';
  const [category, setCategory] = useState<CloudCenterCategory>('promotion_done');
  const [audience, setAudience] = useState<AudienceMode>('single');
  const [sessionName, setSessionName] = useState(normalizeSessionLabel(defaultSession));
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [singleEmail, setSingleEmail] = useState('');
  const [singleName, setSingleName] = useState('');
  const [subject, setSubject] = useState(GMAIL_CATEGORIES[0].defaultSubject);
  const [body, setBody] = useState(GMAIL_CATEGORIES[0].defaultBody);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  const selectedCatMeta = useMemo(
    () => GMAIL_CATEGORIES.find((c) => c.id === category) || GMAIL_CATEGORIES[0],
    [category]
  );

  const filteredSections = useMemo(
    () => (selectedClassId ? sections.filter((s) => s.classId === selectedClassId) : []),
    [sections, selectedClassId]
  );

  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const selectedSection = sections.find((s) => s.id === selectedSectionId);

  const previewFolderSegments = useMemo(
    () =>
      buildDriveFolderSegments({
        session: sessionName,
        className: selectedClass?.name || 'General Class',
        sectionName: selectedSection?.name || 'All Sections',
        category: selectedCatMeta.driveCategory,
        scope: selectedCatMeta.driveScope
      }),
    [sessionName, selectedClass?.name, selectedSection?.name, selectedCatMeta]
  );

  const { resolvedRecipients, missingEmailContacts } = useMemo(() => {
    const map = new Map<string, { email: string; name: string; role: string; studentId?: string }>();
    const missing: { name: string; phone: string; role: string }[] = [];
    const add = (email?: string, name?: string, role?: string, studentId?: string, phone?: string) => {
      const clean = String(email || '').trim().toLowerCase();
      if (!clean.includes('@')) {
        if (phone && phone.replace(/[^0-9]/g, '').length >= 10) {
          missing.push({ name: name || 'Parent', phone, role: role || 'contact' });
        }
        return;
      }
      if (!map.has(clean)) map.set(clean, { email: clean, name: name || clean, role: role || 'recipient', studentId });
    };

    if (audience === 'single') {
      add(singleEmail, singleName || 'Recipient', 'direct');
    } else if (audience === 'super_admin') {
      add(superAdminEmail, 'Super Admin', 'super_admin');
    } else if (audience === 'class_section') {
      students
        .filter((s) => (!selectedClassId || s.classId === selectedClassId) && (!selectedSectionId || s.sectionId === selectedSectionId))
        .forEach((s) => {
          const fullName = `${s.firstName} ${s.lastName}`.trim();
          const email = s.guardian?.email || s.email;
          const phone = s.fatherPhone || s.guardian?.phone || s.contactNumber;
          add(email, fullName, 'parent', s.id, phone);
        });
    } else if (audience === 'all_students' || audience === 'all_school') {
      students.forEach((s) => {
        const fullName = `${s.firstName} ${s.lastName}`.trim();
        const email = s.guardian?.email || s.email;
        const phone = s.fatherPhone || s.guardian?.phone || s.contactNumber;
        add(email, fullName, 'parent', s.id, phone);
      });
    }

    if (audience === 'all_teachers' || audience === 'all_school') {
      teachers.forEach((t) => add(t.email, t.fullName, 'teacher', undefined, t.phone));
    }
    if (audience === 'all_staff' || audience === 'all_school') {
      staff.forEach((st) => add(st.email, st.fullName, 'staff', undefined, st.phone));
    }

    return { resolvedRecipients: Array.from(map.values()).slice(0, 450), missingEmailContacts: missing };
  }, [audience, singleEmail, singleName, superAdminEmail, students, teachers, staff, selectedClassId, selectedSectionId]);

  const handleCategoryChange = (next: CloudCenterCategory) => {
    setCategory(next);
    const meta = GMAIL_CATEGORIES.find((c) => c.id === next);
    if (meta) {
      setSubject(meta.defaultSubject);
      setBody(meta.defaultBody);
    }
  };

  const fileToBase64 = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const s = String(r.result || '');
        resolve(s.includes(',') ? s.split(',')[1] : s);
      };
      r.onerror = () => reject(new Error('Failed to read PDF file.'));
      r.readAsDataURL(file);
    });

  const handleSend = async () => {
    if (resolvedRecipients.length === 0) {
      onStatus({ ok: false, text: 'No valid email recipients matched. Add email addresses or pick a valid class/audience.' });
      return;
    }
    if (!subject.trim() || !body.trim()) {
      onStatus({ ok: false, text: 'Enter both email subject and message body.' });
      return;
    }
    setSending(true);
    try {
      const pdfBase64 = pdfFile ? await fileToBase64(pdfFile) : undefined;
      let sent = 0;
      let queued = 0;

      for (const rec of resolvedRecipients) {
        const res = await cloudCenterService.syncArtifact({
          category,
          title: `${selectedCatMeta.shortLabel} — ${rec.name}`,
          fileName: pdfFile?.name || `${category.toUpperCase()}_${Date.now()}.pdf`,
          studentId: rec.studentId,
          classId: selectedClassId || undefined,
          sessionName,
          className: selectedClass?.name || '',
          sectionName: selectedSection?.name || '',
          folderSegments: previewFolderSegments,
          pdfBase64,
          visibility: audience === 'super_admin' ? 'admin' : 'student',
          uploadedBy: senderName,
          notifyEmail: rec.email,
          recipientName: rec.name,
          recipientRole: rec.role,
          emailSubject: subject.trim(),
          emailBody: body.trim()
        });
        if (res.emailStatus === 'sent') sent += 1;
        else if (res.emailStatus === 'queued') queued += 1;
      }

      setPdfFile(null);
      onStatus({
        ok: true,
        text: `${selectedCatMeta.shortLabel} dispatched to ${resolvedRecipients.length} recipient(s) — Sent: ${sent}, Queued (7d safe): ${queued}.`
      });
      onRefreshLogs();
    } catch (e: any) {
      onStatus({ ok: false, text: e?.message || 'Failed to dispatch emails.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Send className="w-4 h-4 text-emerald-400" />
            Category-Wise Gmail Composer (Promotion, Elevation, Cards, Vouchers, SLC)
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Respects Gmail 500/day safety limit (capped at 450 per batch). Every email is tracked in Sent Logs and PDFs archive to Drive.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 self-start sm:self-auto flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          {resolvedRecipients.length} recipient(s)
        </span>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-1.5">
        {GMAIL_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => handleCategoryChange(c.id)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
              category === c.id
                ? 'bg-emerald-600 text-white border-emerald-500'
                : 'bg-slate-950 text-slate-300 border-white/10 hover:border-white/25'
            }`}
          >
            {c.shortLabel}
          </button>
        ))}
      </div>

      {/* Targeting Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">Audience</label>
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value as AudienceMode)}
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="single">Single Recipient</option>
            <option value="class_section">Specific Class / Section</option>
            <option value="all_students">All Students / Parents</option>
            <option value="all_teachers">All Teachers</option>
            <option value="all_staff">All Staff</option>
            <option value="all_school">All School (Broadcast)</option>
            <option value="super_admin">Super Admin ({superAdminEmail || 'Not set'})</option>
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">Session (Drive Folder)</label>
          <input
            list="sps-session-list"
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white"
            placeholder="2026-2027"
          />
          <datalist id="sps-session-list">
            {sessions.map((s) => (
              <option key={s.id} value={normalizeSessionLabel(s.name)} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">Class</label>
          <select
            value={selectedClassId}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              setSelectedSectionId('');
            }}
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="">All / General Class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">Section</label>
          <select
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            disabled={!selectedClassId}
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white disabled:opacity-50"
          >
            <option value="">All Sections</option>
            {filteredSections.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {audience === 'single' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            value={singleName}
            onChange={(e) => setSingleName(e.target.value)}
            placeholder="Recipient Name (e.g., Ali Raza)"
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="email"
            value={singleEmail}
            onChange={(e) => setSingleEmail(e.target.value)}
            placeholder="Recipient Gmail Address"
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white"
          />
        </div>
      )}

      <input
        type="text"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="Email Subject"
        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white font-semibold"
      />
      <textarea
        rows={4}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write email message..."
        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white"
      />

      {/* Drive Path Preview + Optional PDF Attachment */}
      <div className="p-3 rounded-xl bg-slate-950 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="text-[11px] text-slate-400 flex items-center gap-2 min-w-0">
          <FolderTree className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="truncate font-mono text-blue-300">{previewFolderSegments.join(' / ')}</span>
        </div>
        <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-slate-200 cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5 text-emerald-400" />
          <span className="truncate max-w-[180px]">{pdfFile ? pdfFile.name : 'Attach PDF (Optional)'}</span>
          <input type="file" accept="application/pdf" onChange={(e) => setPdfFile(e.target.files?.[0] || null)} className="hidden" />
        </label>
      </div>

      <button
        type="button"
        disabled={sending}
        onClick={() => void handleSend()}
        className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Send className="w-4 h-4" />
        {sending
          ? 'Dispatching to Cloud Center...'
          : `Send ${selectedCatMeta.shortLabel} (${resolvedRecipients.length}) & Archive`}
      </button>

      {missingEmailContacts.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-2">
          <p className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5" />
            {missingEmailContacts.length} contact(s) are missing a Gmail address — Quick WhatsApp Fallback:
          </p>
          <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
            {missingEmailContacts.slice(0, 40).map((c, idx) => {
              const url = buildWhatsAppUrl(c.phone, `${subject.trim()}\n\n${body.trim()}`);
              return url ? (
                <a
                  key={`${c.phone}-${idx}`}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-[#040812] hover:bg-emerald-600/25 border border-emerald-500/30 text-[11px] text-emerald-300 font-semibold inline-flex items-center gap-1"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>{c.name}</span>
                </a>
              ) : null;
            })}
          </div>
        </div>
      )}
    </div>
  );
};
