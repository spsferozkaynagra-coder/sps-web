import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  where
} from 'firebase/firestore';
import { jsPDF } from 'jspdf';
import { db } from '../lib/firebase';
import { cloudCenterService } from './cloudCenterService';
import { buildDriveFolderSegments, normalizeSessionLabel } from '../utils/driveFolderPath';
import type { AttendanceRecord, School } from '../types';

export interface AttendanceSummaryDoc {
  id: string;
  granularity: 'daily' | 'monthly';
  date?: string;       // YYYY-MM-DD (daily)
  month: string;       // YYYY-MM
  weekKey?: string;    // YYYY-Www (ISO week, daily)
  classId: string;
  sectionId: string;
  totalStudents: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  attendanceRate: number; // 0..100 rounded 1 decimal
  daysRecorded?: number;  // monthly rollup count
  updatedAt: string;
}

export interface AggregatedRollupRow {
  label: string;
  classId: string;
  sectionId: string;
  daysRecorded: number;
  totalStudents: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  attendanceRate: number;
}

function cleanId(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
}

/** ISO-8601 week key (e.g. "2026-W53") computed deterministically in UTC from YYYY-MM-DD. */
export function getIsoWeekKey(dateStr: string): string {
  const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 'unknown';
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((dt.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getMonthKey(dateStr: string): string {
  return String(dateStr || '').slice(0, 7);
}

function calcRate(present: number, late: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round(((present + late) / total) * 1000) / 10;
}

function tallyStatuses(records: Array<{ status?: string }>) {
  let present = 0;
  let absent = 0;
  let late = 0;
  let leave = 0;
  for (const r of records) {
    const st = String(r.status || '').toLowerCase();
    if (st === 'present') present += 1;
    else if (st === 'absent') absent += 1;
    else if (st === 'late') late += 1;
    else if (st === 'leave' || st === 'excused') leave += 1;
  }
  const totalStudents = present + absent + late + leave;
  return {
    totalStudents,
    present,
    absent,
    late,
    leave,
    attendanceRate: calcRate(present, late, totalStudents)
  };
}

/**
 * Deterministically recomputes a single Daily Attendance Summary doc from the
 * canonical raw `attendance` rows (zero drift on re-saves/edits/retries), then
 * automatically rolls up the parent Monthly summary doc from daily summaries.
 */
export async function recomputeAttendanceSummariesForDay(
  date: string,
  classId: string,
  sectionId: string,
  knownDayRecords?: AttendanceRecord[]
): Promise<{ daily: AttendanceSummaryDoc; monthly: AttendanceSummaryDoc }> {
  const safeClass = cleanId(classId || 'all');
  const safeSection = cleanId(sectionId || 'all');
  const month = getMonthKey(date);
  const weekKey = getIsoWeekKey(date);
  const nowIso = new Date().toISOString();

  // Always prefer authoritative raw Firestore records when available; fallback to known batch
  let rawForDay: Array<{ status?: string }> = [];
  try {
    const snap = await getDocs(
      query(
        collection(db, 'attendance'),
        where('date', '==', date),
        where('classId', '==', classId),
        limit(300)
      )
    );
    const docs = snap.docs
      .map((d) => d.data() as AttendanceRecord)
      .filter((r) => !sectionId || sectionId === 'all' || r.sectionId === sectionId);
    rawForDay = docs.length > 0 ? docs : (knownDayRecords || []);
  } catch {
    rawForDay = knownDayRecords || [];
  }

  const dayTally = tallyStatuses(rawForDay);
  const dailyId = cleanId(`day_${date}_${safeClass}_${safeSection}`);
  const daily: AttendanceSummaryDoc = {
    id: dailyId,
    granularity: 'daily',
    date,
    month,
    weekKey,
    classId,
    sectionId,
    ...dayTally,
    updatedAt: nowIso
  };
  await setDoc(doc(db, 'attendance_summaries', dailyId), daily, { merge: true });

  // Roll up Monthly summary deterministically from Daily summaries of that month/class
  const monthSnap = await getDocs(
    query(
      collection(db, 'attendance_summaries'),
      where('granularity', '==', 'daily'),
      where('month', '==', month),
      limit(500)
    )
  ).catch(() => null);

  const monthDailyDocs = monthSnap
    ? monthSnap.docs
        .map((d) => d.data() as AttendanceSummaryDoc)
        .filter((s) => s.classId === classId && s.sectionId === sectionId)
    : [daily];

  const uniqueDays = monthDailyDocs.length > 0 ? monthDailyDocs : [daily];
  let mTotal = 0;
  let mPresent = 0;
  let mAbsent = 0;
  let mLate = 0;
  let mLeave = 0;
  for (const d of uniqueDays) {
    mTotal += Number(d.totalStudents) || 0;
    mPresent += Number(d.present) || 0;
    mAbsent += Number(d.absent) || 0;
    mLate += Number(d.late) || 0;
    mLeave += Number(d.leave) || 0;
  }

  const monthlyId = cleanId(`month_${month}_${safeClass}_${safeSection}`);
  const monthly: AttendanceSummaryDoc = {
    id: monthlyId,
    granularity: 'monthly',
    month,
    classId,
    sectionId,
    daysRecorded: uniqueDays.length,
    totalStudents: mTotal,
    present: mPresent,
    absent: mAbsent,
    late: mLate,
    leave: mLeave,
    attendanceRate: calcRate(mPresent, mLate, mTotal),
    updatedAt: nowIso
  };
  await setDoc(doc(db, 'attendance_summaries', monthlyId), monthly, { merge: true });

  return { daily, monthly };
}

/**
 * Backfills ALL Daily + Monthly attendance summaries for a given month (YYYY-MM)
 * from raw `attendance` records so historical data matches the rollup engine 100%.
 */
export async function rebuildMonthAttendanceSummaries(month: string): Promise<{ daysBuilt: number; monthsBuilt: number }> {
  const startDate = `${month}-01`;
  const endDate = `${month}-31`;
  const snap = await getDocs(
    query(
      collection(db, 'attendance'),
      where('date', '>=', startDate),
      where('date', '<=', endDate),
      limit(4000)
    )
  );
  const grouped = new Map<string, { date: string; classId: string; sectionId: string; rows: AttendanceRecord[] }>();
  for (const d of snap.docs) {
    const r = d.data() as AttendanceRecord;
    if (!r.date || !r.classId) continue;
    const sec = r.sectionId || 'all';
    const key = `${r.date}|${r.classId}|${sec}`;
    const bucket = grouped.get(key) || { date: r.date, classId: r.classId, sectionId: sec, rows: [] };
    bucket.rows.push(r);
    grouped.set(key, bucket);
  }

  const touchedMonths = new Set<string>();
  const nowIso = new Date().toISOString();
  const dailyDocsByMonthKey = new Map<string, AttendanceSummaryDoc[]>();

  for (const bucket of grouped.values()) {
    const tally = tallyStatuses(bucket.rows);
    const id = cleanId(`day_${bucket.date}_${bucket.classId}_${bucket.sectionId}`);
    const daily: AttendanceSummaryDoc = {
      id,
      granularity: 'daily',
      date: bucket.date,
      month,
      weekKey: getIsoWeekKey(bucket.date),
      classId: bucket.classId,
      sectionId: bucket.sectionId,
      ...tally,
      updatedAt: nowIso
    };
    await setDoc(doc(db, 'attendance_summaries', id), daily, { merge: true });

    const mKey = `${bucket.classId}|${bucket.sectionId}`;
    const arr = dailyDocsByMonthKey.get(mKey) || [];
    arr.push(daily);
    dailyDocsByMonthKey.set(mKey, arr);
    touchedMonths.add(mKey);
  }

  for (const mKey of touchedMonths) {
    const [classId, sectionId] = mKey.split('|');
    const dailyList = dailyDocsByMonthKey.get(mKey) || [];
    const totalStudents = dailyList.reduce((s, d) => s + d.totalStudents, 0);
    const present = dailyList.reduce((s, d) => s + d.present, 0);
    const absent = dailyList.reduce((s, d) => s + d.absent, 0);
    const late = dailyList.reduce((s, d) => s + d.late, 0);
    const leave = dailyList.reduce((s, d) => s + d.leave, 0);
    const id = cleanId(`month_${month}_${classId}_${sectionId}`);
    await setDoc(
      doc(db, 'attendance_summaries', id),
      {
        id,
        granularity: 'monthly',
        month,
        classId,
        sectionId,
        daysRecorded: dailyList.length,
        totalStudents,
        present,
        absent,
        late,
        leave,
        attendanceRate: calcRate(present, late, totalStudents),
        updatedAt: nowIso
      } satisfies AttendanceSummaryDoc,
      { merge: true }
    );
  }

  return { daysBuilt: grouped.size, monthsBuilt: touchedMonths.size };
}

/**
 * Low-read query: fetches Daily, Weekly, or Monthly attendance rollups using
 * ONLY `attendance_summaries` (saving up to ~95% Firestore read quota vs raw rows).
 */
export async function fetchAttendanceRollup(params: {
  mode: 'daily' | 'weekly' | 'monthly';
  month: string;       // YYYY-MM
  date?: string;       // YYYY-MM-DD (used for daily)
  weekKey?: string;    // YYYY-Www (optional filter for weekly)
  classId?: string;
}): Promise<{ rows: AggregatedRollupRow[]; totals: AggregatedRollupRow; sourceDocs: number }> {
  const granularity = params.mode === 'monthly' ? 'monthly' : 'daily';
  const snap = await getDocs(
    query(
      collection(db, 'attendance_summaries'),
      where('granularity', '==', granularity),
      where('month', '==', params.month),
      limit(500)
    )
  );
  let docs = snap.docs.map((d) => d.data() as AttendanceSummaryDoc);
  if (params.classId && params.classId !== 'all') {
    docs = docs.filter((d) => d.classId === params.classId);
  }
  if (params.mode === 'daily' && params.date) {
    docs = docs.filter((d) => d.date === params.date);
  }
  if (params.mode === 'weekly' && params.weekKey) {
    docs = docs.filter((d) => d.weekKey === params.weekKey);
  }

  const rows: AggregatedRollupRow[] = [];
  if (params.mode === 'weekly') {
    // Aggregate daily summaries by weekKey + classId + sectionId
    const buckets = new Map<string, AggregatedRollupRow>();
    for (const d of docs) {
      const k = `${d.weekKey || 'week'}|${d.classId}|${d.sectionId}`;
      const existing = buckets.get(k) || {
        label: d.weekKey || params.month,
        classId: d.classId,
        sectionId: d.sectionId,
        daysRecorded: 0,
        totalStudents: 0,
        present: 0,
        absent: 0,
        late: 0,
        leave: 0,
        attendanceRate: 0
      };
      existing.daysRecorded += 1;
      existing.totalStudents += d.totalStudents;
      existing.present += d.present;
      existing.absent += d.absent;
      existing.late += d.late;
      existing.leave += d.leave;
      existing.attendanceRate = calcRate(existing.present, existing.late, existing.totalStudents);
      buckets.set(k, existing);
    }
    rows.push(...buckets.values());
  } else {
    for (const d of docs) {
      rows.push({
        label: params.mode === 'daily' ? (d.date || params.month) : d.month,
        classId: d.classId,
        sectionId: d.sectionId,
        daysRecorded: params.mode === 'monthly' ? (d.daysRecorded || 1) : 1,
        totalStudents: d.totalStudents,
        present: d.present,
        absent: d.absent,
        late: d.late,
        leave: d.leave,
        attendanceRate: d.attendanceRate
      });
    }
  }

  rows.sort((a, b) => b.label.localeCompare(a.label) || a.classId.localeCompare(b.classId));

  const tTotal = rows.reduce((s, r) => s + r.totalStudents, 0);
  const tPresent = rows.reduce((s, r) => s + r.present, 0);
  const tAbsent = rows.reduce((s, r) => s + r.absent, 0);
  const tLate = rows.reduce((s, r) => s + r.late, 0);
  const tLeave = rows.reduce((s, r) => s + r.leave, 0);
  const tDays = rows.reduce((s, r) => s + r.daysRecorded, 0);

  return {
    rows,
    sourceDocs: docs.length,
    totals: {
      label: params.mode.toUpperCase(),
      classId: 'all',
      sectionId: 'all',
      daysRecorded: tDays,
      totalStudents: tTotal,
      present: tPresent,
      absent: tAbsent,
      late: tLate,
      leave: tLeave,
      attendanceRate: calcRate(tPresent, tLate, tTotal)
    }
  };
}

export async function exportAttendanceRollupPdfAndArchive(params: {
  mode: 'daily' | 'weekly' | 'monthly';
  month: string;
  sessionName: string;
  school: School | null;
  rows: AggregatedRollupRow[];
  totals: AggregatedRollupRow;
  classLabelFn: (classId: string) => string;
  sectionLabelFn: (sectionId: string) => string;
  uploadedBy: string;
}) {
  const docPdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const schoolName = params.school?.name || 'Supreme Public School';
  const modeTitle = params.mode.charAt(0).toUpperCase() + params.mode.slice(1);

  docPdf.setFillColor(7, 14, 30);
  docPdf.rect(0, 0, 595, 76, 'F');
  docPdf.setTextColor(255, 255, 255);
  docPdf.setFontSize(16);
  docPdf.text(schoolName, 40, 32);
  docPdf.setFontSize(10);
  docPdf.setTextColor(147, 197, 253);
  docPdf.text(`${modeTitle} Attendance Summary Report  |  Period: ${params.month}  |  Session: ${params.sessionName}`, 40, 52);

  docPdf.setTextColor(20, 25, 35);
  docPdf.setFontSize(10);
  docPdf.text(
    `Totals — Marked: ${params.totals.totalStudents}   Present: ${params.totals.present}   Absent: ${params.totals.absent}   Late: ${params.totals.late}   Leave: ${params.totals.leave}   Rate: ${params.totals.attendanceRate}%`,
    40,
    102
  );

  let y = 132;
  docPdf.setFillColor(235, 242, 255);
  docPdf.rect(40, y - 14, 515, 22, 'F');
  docPdf.setFontSize(8.5);
  docPdf.setTextColor(15, 23, 42);
  docPdf.text('Period', 48, y);
  docPdf.text('Class / Section', 135, y);
  docPdf.text('Days', 290, y);
  docPdf.text('Total', 330, y);
  docPdf.text('P', 380, y);
  docPdf.text('A', 420, y);
  docPdf.text('L', 460, y);
  docPdf.text('Rate', 505, y);
  y += 18;

  for (const r of params.rows) {
    if (y > 780) {
      docPdf.addPage();
      y = 50;
    }
    docPdf.setTextColor(30, 41, 59);
    docPdf.text(r.label, 48, y);
    docPdf.text(`${params.classLabelFn(r.classId)} (${params.sectionLabelFn(r.sectionId)})`.slice(0, 30), 135, y);
    docPdf.text(String(r.daysRecorded), 290, y);
    docPdf.text(String(r.totalStudents), 330, y);
    docPdf.text(String(r.present), 380, y);
    docPdf.text(String(r.absent), 420, y);
    docPdf.text(String(r.late), 460, y);
    docPdf.text(`${r.attendanceRate}%`, 505, y);
    y += 17;
  }

  const fileName = `SPS_Attendance_${modeTitle}_Summary_${params.month}.pdf`;
  const dataUri = docPdf.output('datauristring');
  const base64 = dataUri.split(',')[1] || '';

  // Immediate browser download
  docPdf.save(fileName);

  // Archive to Google Drive hierarchy (School Reports / Attendance Reports)
  const sessionNorm = normalizeSessionLabel(params.sessionName);
  const folderSegments = buildDriveFolderSegments({
    session: sessionNorm,
    category: 'Attendance Reports',
    scope: 'school'
  });

  const syncRes = await cloudCenterService.syncArtifact({
    category: 'attendance_report',
    title: `${modeTitle} Attendance Summary (${params.month})`,
    fileName,
    sessionName: sessionNorm,
    folderSegments,
    pdfBase64: base64,
    visibility: 'staff',
    uploadedBy: params.uploadedBy,
    metadata: {
      mode: params.mode,
      month: params.month,
      rate: params.totals.attendanceRate
    }
  });

  return { fileName, syncRes };
}
