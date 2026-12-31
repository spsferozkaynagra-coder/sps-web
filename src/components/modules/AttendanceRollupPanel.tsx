import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Zap
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  exportAttendanceRollupPdfAndArchive,
  fetchAttendanceRollup,
  getIsoWeekKey,
  rebuildMonthAttendanceSummaries,
  type AggregatedRollupRow
} from '../../services/attendanceSummaryService';
import type { AcademicSession, ClassItem, Section } from '../../types';

interface Props {
  classes: ClassItem[];
  sections: Section[];
  defaultDate: string;
}

export const AttendanceRollupPanel: React.FC<Props> = ({ classes, sections, defaultDate }) => {
  const { currentUser, activeSchool } = useAuth();
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [mode, setMode] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [month, setMonth] = useState(() => (defaultDate || new Date().toISOString().slice(0, 10)).slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(() => defaultDate || new Date().toISOString().slice(0, 10));
  const [selectedClassId, setSelectedClassId] = useState('all');

  const [rows, setRows] = useState<AggregatedRollupRow[]>([]);
  const [totals, setTotals] = useState<AggregatedRollupRow | null>(null);
  const [sourceDocs, setSourceDocs] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void api.getAcademicSessions().then(setSessions).catch(() => {});
  }, []);

  const classLabel = useCallback(
    (id: string) => classes.find((c) => c.id === id)?.name || id,
    [classes]
  );
  const sectionLabel = useCallback(
    (id: string) => sections.find((s) => s.id === id)?.name || id,
    [sections]
  );

  const loadRollup = useCallback(async () => {
    setLoading(true);
    try {
      const weekKey = mode === 'weekly' ? getIsoWeekKey(selectedDate) : undefined;
      const res = await fetchAttendanceRollup({
        mode,
        month,
        date: mode === 'daily' ? selectedDate : undefined,
        weekKey: undefined, // Show all weeks of selected month for easy comparison
        classId: selectedClassId
      });
      void weekKey;
      setRows(res.rows);
      setTotals(res.totals);
      setSourceDocs(res.sourceDocs);
    } catch (err: any) {
      setStatus({ ok: false, text: err?.message || 'Could not load attendance summaries.' });
      setRows([]);
      setTotals(null);
    } finally {
      setLoading(false);
    }
  }, [mode, month, selectedDate, selectedClassId]);

  useEffect(() => {
    void loadRollup();
  }, [loadRollup]);

  const handleRebuild = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await rebuildMonthAttendanceSummaries(month);
      setStatus({
        ok: true,
        text: `Rebuilt ${res.daysBuilt} daily & ${res.monthsBuilt} monthly summary docs for ${month} from raw attendance (100% synced).`
      });
      await loadRollup();
    } catch (err: any) {
      setStatus({ ok: false, text: err?.message || 'Summary rebuild failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleExportPdf = async () => {
    if (!totals || rows.length === 0) {
      setStatus({ ok: false, text: 'No summary rows to export yet. Click "Rebuild Month" first.' });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const activeSession = sessions.find((s) => s.isCurrent)?.name || '2026-2027';
      const { fileName, syncRes } = await exportAttendanceRollupPdfAndArchive({
        mode,
        month,
        sessionName: activeSession,
        school: activeSchool,
        rows,
        totals,
        classLabelFn: classLabel,
        sectionLabelFn: sectionLabel,
        uploadedBy: currentUser?.name || 'Admin'
      });
      setStatus({
        ok: true,
        text: `Downloaded ${fileName} & Drive status: ${syncRes.driveStatus}.`
      });
    } catch (err: any) {
      setStatus({ ok: false, text: err?.message || 'PDF export failed.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 p-5 rounded-2xl bg-[#070e1e] border border-blue-500/25 shadow-xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-blue-500/15 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-400" />
            <span>Attendance Summary Rollup Engine (Daily → Weekly → Monthly)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-sky-400" />
            <span>
              Low-read optimized (<strong className="text-blue-300">{sourceDocs} summary doc{sourceDocs === 1 ? '' : 's'}</strong> read instead of scanning thousands of raw student rows).
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRebuild()}
            className="px-3.5 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/35 text-xs font-bold text-blue-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            <span>Rebuild {month}</span>
          </button>
          <button
            type="button"
            disabled={busy || rows.length === 0}
            onClick={() => void handleExportPdf()}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PDF → Drive</span>
          </button>
        </div>
      </div>

      {status && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            status.ok
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {status.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{status.text}</span>
        </div>
      )}

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="flex rounded-xl bg-[#030712] border border-blue-500/20 p-1">
          {(['daily', 'weekly', 'monthly'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold capitalize cursor-pointer transition-colors ${
                mode === m ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#030712] border border-blue-500/20 text-xs text-white focus:outline-none focus:border-blue-500"
        />

        {mode === 'daily' ? (
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              if (e.target.value) setMonth(e.target.value.slice(0, 7));
            }}
            className="px-3 py-2 rounded-xl bg-[#030712] border border-blue-500/20 text-xs text-white focus:outline-none focus:border-blue-500"
          />
        ) : (
          <div className="px-3 py-2 rounded-xl bg-[#030712]/60 border border-blue-500/10 text-[11px] text-slate-400 flex items-center">
            {mode === 'weekly' ? 'Grouped automatically by ISO Week (W01–W53)' : 'Aggregated from daily summaries'}
          </div>
        )}

        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#030712] border border-blue-500/20 text-xs text-white focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* KPI Cards */}
      {totals && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total Entries', value: totals.totalStudents, color: 'text-white' },
            { label: 'Present', value: totals.present, color: 'text-emerald-400' },
            { label: 'Absent', value: totals.absent, color: 'text-rose-400' },
            { label: 'Late / Leave', value: `${totals.late} / ${totals.leave}`, color: 'text-amber-300' },
            { label: 'Attendance Rate', value: `${totals.attendanceRate}%`, color: 'text-blue-300' }
          ].map((k) => (
            <div key={k.label} className="p-3.5 rounded-xl bg-[#030712] border border-blue-500/20">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{k.label}</div>
              <div className={`text-lg font-black mt-1 ${k.color}`}>{k.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Rollup Table */}
      <div className="overflow-x-auto rounded-xl border border-blue-500/20 bg-[#030712]">
        <table className="w-full text-xs text-left">
          <thead className="bg-blue-950/50 text-blue-200 uppercase text-[11px] tracking-wider border-b border-blue-500/20">
            <tr>
              <th className="px-4 py-2.5">Period</th>
              <th className="px-4 py-2.5">Class / Section</th>
              <th className="px-4 py-2.5 text-center">Days</th>
              <th className="px-4 py-2.5 text-right">Marked</th>
              <th className="px-4 py-2.5 text-right">Present</th>
              <th className="px-4 py-2.5 text-right">Absent</th>
              <th className="px-4 py-2.5 text-right">Late</th>
              <th className="px-4 py-2.5 text-right">Leave</th>
              <th className="px-4 py-2.5 text-right">Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-500/10 text-slate-200">
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">Loading attendance summaries...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  No precomputed summaries for {month} yet. Save attendance or click <strong>Rebuild {month}</strong> above.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={`${r.label}_${r.classId}_${r.sectionId}_${i}`} className="hover:bg-blue-950/30">
                  <td className="px-4 py-2.5 font-mono text-blue-300">{r.label}</td>
                  <td className="px-4 py-2.5 font-semibold text-white">
                    {classLabel(r.classId)} <span className="text-slate-400 font-normal">({sectionLabel(r.sectionId)})</span>
                  </td>
                  <td className="px-4 py-2.5 text-center text-slate-300">{r.daysRecorded}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{r.totalStudents}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-emerald-400">{r.present}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-rose-400">{r.absent}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-amber-300">{r.late}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-400">{r.leave}</td>
                  <td className="px-4 py-2.5 text-right font-black text-blue-300">{r.attendanceRate}%</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
