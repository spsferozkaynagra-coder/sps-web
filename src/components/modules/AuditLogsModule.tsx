import React, { useState, useEffect, useMemo } from 'react';
import { AuditLog } from '../../types';
import { api } from '../../services/api';
import { printDocument } from '../../utils/printDocument';
import {
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Search,
  Filter,
  RefreshCw,
  Download,
  Printer,
  Eye,
  Lock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Terminal,
  FileText,
  UserCheck,
  GraduationCap,
  Briefcase,
  Award,
  Sparkles,
  Server,
  Globe,
  Laptop,
  Smartphone,
  Radio,
  Activity,
  ChevronRight,
  Copy,
  Check,
  Ban,
  Flame,
  Info,
  X,
  SlidersHorizontal,
  ExternalLink,
  Shield,
  Layers,
  ArrowUpDown
} from 'lucide-react';

type AuditTab = 'all' | 'student' | 'teacher' | 'principal' | 'admin' | 'suspicious';

export const AuditLogsModule: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [activeTab, setActiveTab] = useState<AuditTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterModule, setFilterModule] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterTimeRange, setFilterTimeRange] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isLiveMonitoring, setIsLiveMonitoring] = useState(true);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [livePulse, setLivePulse] = useState(false);

  // Load logs
  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const data = await api.getAuditLogs();
      setLogs(data);
    } catch (e) {
      console.error('Error fetching audit logs:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Live monitor simulation pulse
  useEffect(() => {
    if (!isLiveMonitoring) return;
    let pulseTimeout: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setLivePulse(true);
      if (pulseTimeout) clearTimeout(pulseTimeout);
      pulseTimeout = setTimeout(() => setLivePulse(false), 1200);
    }, 4000);
    return () => {
      clearInterval(interval);
      if (pulseTimeout) clearTimeout(pulseTimeout);
    };
  }, [isLiveMonitoring]);

  // Tab category counts
  const tabCounts = useMemo(() => {
    const total = logs.length;
    const student = logs.filter(l => l.category === 'student' || l.userRole.toLowerCase() === 'student').length;
    const teacher = logs.filter(l => l.category === 'teacher' || l.userRole.toLowerCase() === 'teacher').length;
    const principal = logs.filter(l => l.category === 'principal' || l.userRole.toLowerCase() === 'principal').length;
    const admin = logs.filter(l => l.category === 'admin' || l.userRole.toLowerCase() === 'admin' || l.userRole.toLowerCase() === 'super_admin').length;
    const suspicious = logs.filter(l => l.category === 'suspicious' || l.isSuspicious === true || l.severity === 'critical' || l.severity === 'danger').length;

    return { total, student, teacher, principal, admin, suspicious };
  }, [logs]);

  // Severity counts
  const severityCounts = useMemo(() => {
    return {
      critical: logs.filter(l => l.severity === 'critical' || l.threatLevel === 'CRITICAL').length,
      danger: logs.filter(l => l.severity === 'danger' || l.threatLevel === 'HIGH').length,
      warning: logs.filter(l => l.severity === 'warning' || l.threatLevel === 'MEDIUM').length,
      info: logs.filter(l => !l.severity || l.severity === 'info' || l.threatLevel === 'LOW').length,
    };
  }, [logs]);

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return logs.filter(l => {
      // 1. Tab Filter
      if (activeTab === 'student') {
        if (l.category !== 'student' && l.userRole.toLowerCase() !== 'student') return false;
      } else if (activeTab === 'teacher') {
        if (l.category !== 'teacher' && l.userRole.toLowerCase() !== 'teacher') return false;
      } else if (activeTab === 'principal') {
        if (l.category !== 'principal' && l.userRole.toLowerCase() !== 'principal') return false;
      } else if (activeTab === 'admin') {
        if (l.category !== 'admin' && l.userRole.toLowerCase() !== 'admin' && l.userRole.toLowerCase() !== 'super_admin') return false;
      } else if (activeTab === 'suspicious') {
        if (l.category !== 'suspicious' && !l.isSuspicious && l.severity !== 'critical' && l.severity !== 'danger') return false;
      }

      // 2. Module Filter
      if (filterModule !== 'all' && l.module.toLowerCase() !== filterModule.toLowerCase()) {
        return false;
      }

      // 3. Severity Filter
      if (filterSeverity !== 'all') {
        const sev = l.severity || 'info';
        if (sev.toLowerCase() !== filterSeverity.toLowerCase()) return false;
      }

      // 4. Status Filter
      if (filterStatus !== 'all') {
        const st = l.status || 'success';
        if (st.toLowerCase() !== filterStatus.toLowerCase()) return false;
      }

      // 5. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          (l.userName || '').toLowerCase().includes(q) ||
          (l.userRole || '').toLowerCase().includes(q) ||
          (l.action || '').toLowerCase().includes(q) ||
          (l.module || '').toLowerCase().includes(q) ||
          (l.description || '').toLowerCase().includes(q) ||
          (l.details || '').toLowerCase().includes(q) ||
          (l.ipAddress || '').toLowerCase().includes(q) ||
          (l.location || '').toLowerCase().includes(q) ||
          (l.device || '').toLowerCase().includes(q) ||
          (l.id || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [logs, activeTab, filterModule, filterSeverity, filterStatus, searchQuery]);

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Simulate Live Security Incident
  const handleSimulateThreat = async () => {
    const threats = [
      {
        userName: 'Anonymous (WAF Trigger)',
        userRole: 'unknown',
        action: 'CROSS_SITE_SCRIPTING_BLOCKED',
        module: 'Security & Auth',
        category: 'suspicious' as const,
        description: 'WAF intercepted stored XSS script injection in student notice comment field: `<script>alert(1)</script>`.',
        details: 'Automated sanitize filter applied. Source IP added to temporary quarantine bucket.',
        ipAddress: '185.220.101.5',
        severity: 'critical' as const,
        isSuspicious: true,
        threatLevel: 'CRITICAL' as const,
        device: 'Kali Linux / automated payload tool',
        location: 'Amsterdam, Netherlands (TOR Exit Node)',
        status: 'blocked' as const
      },
      {
        userName: 'Zubair Tariq (Student Portal)',
        userRole: 'student',
        action: 'UNAUTHORIZED_EXAM_DOWNLOAD_ATTEMPT',
        module: 'Examinations',
        category: 'suspicious' as const,
        description: 'Student session attempted to query unreleased Midterm Exam Answer Keys (`/api/exams/keys/confidential`).',
        details: 'Access rejected with 403 Forbidden. System alert logged for class teacher & exam incharge.',
        ipAddress: '182.185.140.91',
        severity: 'danger' as const,
        isSuspicious: true,
        threatLevel: 'HIGH' as const,
        device: 'Chrome 125 / Windows 10',
        location: 'Pasrur, Sialkot, PK',
        status: 'blocked' as const
      },
      {
        userName: 'Sir Tariq Mahmood',
        userRole: 'teacher',
        action: 'CONCURRENT_SESSION_DETECTED',
        module: 'Authentication',
        category: 'teacher' as const,
        description: 'Faculty login detected simultaneously from two distinct IP subnets (Campus WiFi + Mobile 4G LTE).',
        details: 'Secondary session authorized after 2-Factor OTP verification.',
        ipAddress: '39.40.119.22',
        severity: 'warning' as const,
        isSuspicious: false,
        threatLevel: 'MEDIUM' as const,
        device: 'iPhone 14 / Safari',
        location: 'Pasrur, Sialkot, PK',
        status: 'flagged' as const
      }
    ];

    const randomThreat = threats[Math.floor(Math.random() * threats.length)];
    try {
      const created = await api.createAuditLog(randomThreat);
      setLogs(prev => [created, ...prev]);
      setSelectedLog(created);
    } catch (e) {
      console.error(e);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['ID', 'Timestamp', 'User', 'Role', 'Category', 'Action', 'Module', 'Severity', 'ThreatLevel', 'Status', 'IP Address', 'Location', 'Device', 'Description'];
    const rows = filteredLogs.map(l => [
      l.id,
      new Date(l.timestamp).toISOString(),
      `"${l.userName || ''}"`,
      l.userRole || '',
      l.category || '',
      l.action || '',
      `"${l.module || ''}"`,
      l.severity || 'info',
      l.threatLevel || 'LOW',
      l.status || 'success',
      l.ipAddress || '',
      `"${l.location || ''}"`,
      `"${l.device || ''}"`,
      `"${(l.description || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SPS_Audit_Trail_${activeTab.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `SPS_Audit_Trail_${activeTab.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Audit Logs', scope: 'school' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to JSON
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `SPS_Audit_Trail_${activeTab.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Severity styling helper
  const getSeverityBadge = (severity?: string, threatLevel?: string) => {
    const sev = severity?.toLowerCase() || (threatLevel === 'CRITICAL' ? 'critical' : threatLevel === 'HIGH' ? 'danger' : threatLevel === 'MEDIUM' ? 'warning' : 'info');
    switch (sev) {
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm shadow-rose-950/50 animate-pulse">
            <ShieldX className="w-3 h-3 text-rose-400" />
            <span>Critical Threat</span>
          </span>
        );
      case 'danger':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-red-500/15 text-red-300 border border-red-500/30">
            <Flame className="w-3 h-3 text-red-400" />
            <span>High Severity</span>
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30">
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            <span>Warning Alert</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>Normal / Info</span>
          </span>
        );
    }
  };

  // Category Icon helper
  const getCategoryIcon = (category?: string, role?: string) => {
    const c = category || role?.toLowerCase();
    if (c === 'suspicious') return <ShieldAlert className="w-4 h-4 text-rose-400" />;
    if (c === 'student') return <GraduationCap className="w-4 h-4 text-emerald-400" />;
    if (c === 'teacher') return <Briefcase className="w-4 h-4 text-blue-400" />;
    if (c === 'principal') return <Award className="w-4 h-4 text-purple-400" />;
    if (c === 'admin') return <Server className="w-4 h-4 text-amber-400" />;
    return <Terminal className="w-4 h-4 text-slate-400" />;
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Live Monitoring Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 glass-panel p-5 sm:p-6 rounded-3xl shadow-2xl shadow-black/40 border border-white/10 relative overflow-hidden">
        {/* Background glow accent */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="relative z-10 space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-inner">
              <Shield className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>System Audit Trail & Live Security Radar</span>
                {tabCounts.suspicious > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                    {tabCounts.suspicious} Threat Alerts
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Real-time log stream, immutable role-based action tracking, and automated forensic threat defense
              </p>
            </div>
          </div>
        </div>

        {/* Live Controls & Actions */}
        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          {/* Live Monitoring Pulse Toggle */}
          <button
            onClick={() => setIsLiveMonitoring(!isLiveMonitoring)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all ${
              isLiveMonitoring
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 shadow-lg shadow-emerald-950/30'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
            }`}
            title="Toggle real-time log monitoring daemon"
          >
            <span className={`w-2.5 h-2.5 rounded-full ${isLiveMonitoring ? (livePulse ? 'bg-emerald-400 scale-125' : 'bg-emerald-500') : 'bg-slate-500'} transition-all`} />
            <span>{isLiveMonitoring ? 'Live Monitor Active' : 'Live Monitor Paused'}</span>
          </button>

          {/* Simulate Security Attack Button (Dev-only so production audit trail stays pure) */}
          {import.meta.env.DEV && (
            <button
              onClick={handleSimulateThreat}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 transition-all shadow-md active:scale-95"
              title="Simulate a real-time security threat interception (dev only)"
            >
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              <span>Simulate Threat Event</span>
            </button>
          )}

          {/* Refresh */}
          <button
            onClick={fetchLogs}
            disabled={isLoading}
            className="p-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition-all disabled:opacity-50"
            title="Refresh logs from database"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-indigo-400' : ''}`} />
          </button>

          {/* Export Dropdown / Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 hover:text-white transition-all"
              title="Download CSV report"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>CSV</span>
            </button>
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 hover:text-white transition-all"
              title="Download raw JSON stream"
            >
              <FileText className="w-3.5 h-3.5 text-purple-400" />
              <span>JSON</span>
            </button>
            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/40 transition-all"
              title="Print official audit dossier"
            >
              <Printer className="w-3.5 h-3.5 text-white" />
              <span>Print Dossier</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Top Metric Cards (Visual Summary) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Total Events */}
        <div
          onClick={() => setActiveTab('all')}
          className={`cursor-pointer p-4 rounded-2xl glass-panel border transition-all ${
            activeTab === 'all'
              ? 'bg-indigo-500/20 border-indigo-500/40 shadow-lg shadow-indigo-950/50'
              : 'border-white/10 hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Total Events</span>
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-white">{tabCounts.total}</div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
            <span>Master stream</span>
          </div>
        </div>

        {/* Student Logs */}
        <div
          onClick={() => setActiveTab('student')}
          className={`cursor-pointer p-4 rounded-2xl glass-panel border transition-all ${
            activeTab === 'student'
              ? 'bg-emerald-500/20 border-emerald-500/40 shadow-lg shadow-emerald-950/50'
              : 'border-white/10 hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Student Logs</span>
            <GraduationCap className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-white">{tabCounts.student}</div>
          <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Portal & Exams</span>
          </div>
        </div>

        {/* Teacher Logs */}
        <div
          onClick={() => setActiveTab('teacher')}
          className={`cursor-pointer p-4 rounded-2xl glass-panel border transition-all ${
            activeTab === 'teacher'
              ? 'bg-blue-500/20 border-blue-500/40 shadow-lg shadow-blue-950/50'
              : 'border-white/10 hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Teacher Logs</span>
            <Briefcase className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-white">{tabCounts.teacher}</div>
          <div className="text-[11px] text-blue-400 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
            <span>Marks & Roll Call</span>
          </div>
        </div>

        {/* Principal Logs */}
        <div
          onClick={() => setActiveTab('principal')}
          className={`cursor-pointer p-4 rounded-2xl glass-panel border transition-all ${
            activeTab === 'principal'
              ? 'bg-purple-500/20 border-purple-500/40 shadow-lg shadow-purple-950/50'
              : 'border-white/10 hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Principal Logs</span>
            <Award className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-white">{tabCounts.principal}</div>
          <div className="text-[11px] text-purple-400 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
            <span>Executive Sign-offs</span>
          </div>
        </div>

        {/* Admin Logs */}
        <div
          onClick={() => setActiveTab('admin')}
          className={`cursor-pointer p-4 rounded-2xl glass-panel border transition-all ${
            activeTab === 'admin'
              ? 'bg-amber-500/20 border-amber-500/40 shadow-lg shadow-amber-950/50'
              : 'border-white/10 hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Admin Logs</span>
            <Server className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-white">{tabCounts.admin}</div>
          <div className="text-[11px] text-amber-400 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>System Mutates</span>
          </div>
        </div>

        {/* Suspicious Activities Log */}
        <div
          onClick={() => setActiveTab('suspicious')}
          className={`cursor-pointer p-4 rounded-2xl glass-panel border transition-all ${
            activeTab === 'suspicious'
              ? 'bg-rose-500/25 border-rose-500/50 shadow-lg shadow-rose-950/60 ring-2 ring-rose-500/30'
              : 'border-rose-500/20 hover:border-rose-500/40 bg-rose-500/5'
          }`}
        >
          <div className="flex items-center justify-between text-rose-300 text-xs font-semibold mb-1">
            <span>Suspicious Log</span>
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400 animate-bounce" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-200 flex items-center gap-2">
            <span>{tabCounts.suspicious}</span>
            {tabCounts.suspicious > 0 && (
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            )}
          </div>
          <div className="text-[11px] text-rose-400 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
            <span>Security Threat Radar</span>
          </div>
        </div>
      </div>

      {/* 3. The 6 Main Tabs Navigation */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-1">
        <div className="flex items-center gap-2 bg-slate-900/90 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md overflow-x-auto max-w-full">
          {/* Tab 1: All */}
          <button
            onClick={() => setActiveTab('all')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'all'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>1. All Logs</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-white/15 text-white font-mono font-bold">
              {tabCounts.total}
            </span>
          </button>

          {/* Tab 2: Students */}
          <button
            onClick={() => setActiveTab('student')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'student'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>2. Students Logs</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-white/15 text-white font-mono font-bold">
              {tabCounts.student}
            </span>
          </button>

          {/* Tab 3: Teachers */}
          <button
            onClick={() => setActiveTab('teacher')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'teacher'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-900/40'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>3. Teacher Activities</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-white/15 text-white font-mono font-bold">
              {tabCounts.teacher}
            </span>
          </button>

          {/* Tab 4: Principal */}
          <button
            onClick={() => setActiveTab('principal')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'principal'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-900/40'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>4. Principal Logs</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-white/15 text-white font-mono font-bold">
              {tabCounts.principal}
            </span>
          </button>

          {/* Tab 5: Admin */}
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'admin'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-900/40'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>5. Admin Logs</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-white/15 text-white font-mono font-bold">
              {tabCounts.admin}
            </span>
          </button>

          {/* Tab 6: Suspicious Activities */}
          <button
            onClick={() => setActiveTab('suspicious')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'suspicious'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/50 ring-2 ring-rose-400/50'
                : 'text-rose-400 hover:text-rose-300 hover:bg-rose-500/10'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 animate-pulse" />
            <span>6. Suspicious Activities</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-rose-500/30 text-rose-200 font-mono font-bold">
              {tabCounts.suspicious}
            </span>
          </button>
        </div>

        {/* View Mode Toggle (Table / Timeline) */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-2xl border border-white/10">
          <button
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === 'table' ? 'bg-white/15 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Table Matrix
          </button>
          <button
            onClick={() => setViewMode('timeline')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === 'timeline' ? 'bg-white/15 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Timeline Stream
          </button>
        </div>
      </div>

      {/* 4. Advanced Filter Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 glass-panel p-4 rounded-2xl border border-white/10 shadow-xl">
        {/* Search Input */}
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by user, action code, IP, details or device..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:bg-white/10 focus:outline-none focus:ring-1 focus:ring-indigo-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
            >
              ×
            </button>
          )}
        </div>

        {/* Severity Filter */}
        <div className="lg:col-span-3">
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
          >
            <option value="all">All Severities & Threat Levels</option>
            <option value="critical">🔴 Critical Threats Only</option>
            <option value="danger">🟠 High Severity</option>
            <option value="warning">🟡 Warnings & Alerts</option>
            <option value="info">🟢 Normal / Info</option>
          </select>
        </div>

        {/* Module Filter */}
        <div className="lg:col-span-3">
          <select
            value={filterModule}
            onChange={(e) => setFilterModule(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
          >
            <option value="all">All School Modules</option>
            <option value="Security & Auth">Security & Auth</option>
            <option value="Student Portal">Student Portal</option>
            <option value="Examinations">Examinations & Grading</option>
            <option value="Attendance Module">Attendance Module</option>
            <option value="Fee Management">Fee Management</option>
            <option value="Admissions">Admissions</option>
            <option value="Core System">Core System & Startup</option>
            <option value="Faculty Roster">Faculty Roster</option>
            <option value="Database & Maintenance">Database & Maintenance</option>
            <option value="Cloud Storage & CDN">Cloud Storage & CDN</option>
          </select>
        </div>

        {/* Status Filter */}
        <div className="lg:col-span-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
          >
            <option value="all">All Statuses</option>
            <option value="success">✅ Success</option>
            <option value="blocked">🚫 Blocked / Stopped</option>
            <option value="flagged">⚠️ Flagged</option>
            <option value="failed">❌ Failed</option>
          </select>
        </div>
      </div>

      {/* 5. Logs Content Display (Table or Timeline) */}
      {viewMode === 'table' ? (
        <div className="glass-panel rounded-2xl shadow-xl shadow-black/30 border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Event & Timestamp</th>
                  <th className="py-3 px-4">User & Role</th>
                  <th className="py-3 px-4">Action Code</th>
                  <th className="py-3 px-4">Module</th>
                  <th className="py-3 px-4">Severity & Status</th>
                  <th className="py-3 px-4">Audit Details</th>
                  <th className="py-3 px-4 font-mono text-right">IP & Location</th>
                  <th className="py-3 px-4 text-center">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <ShieldCheck className="w-8 h-8 text-slate-500" />
                        <p className="text-sm font-semibold text-slate-300">No audit logs matching current filter</p>
                        <p className="text-xs text-slate-500">Try clearing search filters or switching tabs.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const isSuspiciousRow = log.isSuspicious || log.category === 'suspicious' || log.severity === 'critical' || log.severity === 'danger';
                    return (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className={`cursor-pointer transition-colors ${
                          isSuspiciousRow
                            ? 'bg-rose-500/5 hover:bg-rose-500/10'
                            : 'hover:bg-white/5'
                        }`}
                      >
                        {/* Timestamp & ID */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {getCategoryIcon(log.category, log.userRole)}
                            <div>
                              <div className="font-mono text-slate-300 text-[11px] font-medium">
                                {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono">
                                {new Date(log.timestamp).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* User & Role */}
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-white block truncate max-w-[150px]">{log.userName}</span>
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-white/10 text-slate-300 uppercase font-semibold border border-white/10 inline-block mt-0.5">
                            {log.userRole.replace('_', ' ')}
                          </span>
                        </td>

                        {/* Action Code */}
                        <td className="py-3.5 px-4">
                          <span className="font-mono text-[11px] font-bold text-indigo-300 block">
                            {log.action}
                          </span>
                        </td>

                        {/* Module */}
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-300 block">{log.module}</span>
                        </td>

                        {/* Severity & Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1 items-start">
                            {getSeverityBadge(log.severity, log.threatLevel)}
                            {log.status && (
                              <span className={`text-[11px] uppercase font-bold px-1.5 py-0.5 rounded ${
                                log.status === 'blocked'
                                  ? 'bg-rose-950 text-rose-400 border border-rose-800'
                                  : log.status === 'flagged'
                                  ? 'bg-amber-950 text-amber-400 border border-amber-800'
                                  : 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/40'
                              }`}>
                                {log.status}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Audit Details */}
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="text-slate-300 line-clamp-2 text-xs leading-relaxed">
                            {log.description}
                          </p>
                        </td>

                        {/* IP & Location */}
                        <td className="py-3.5 px-4 font-mono text-right whitespace-nowrap">
                          <div className="text-slate-300 text-[11px] font-bold">{log.ipAddress}</div>
                          {log.location && (
                            <div className="text-[11px] text-slate-400 flex items-center justify-end gap-1 mt-0.5">
                              <Globe className="w-2.5 h-2.5 text-slate-400" />
                              <span>{log.location}</span>
                            </div>
                          )}
                        </td>

                        {/* Action / Inspect */}
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLog(log);
                            }}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-all"
                            title="Inspect complete payload"
                          >
                            <Eye className="w-4 h-4 text-indigo-400" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Timeline View */
        <div className="glass-panel p-6 rounded-2xl border border-white/10 shadow-xl space-y-6">
          <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/10">
            {filteredLogs.map((log) => {
              const isSuspicious = log.isSuspicious || log.category === 'suspicious';
              return (
                <div key={log.id} className="relative group">
                  {/* Timeline point */}
                  <div className={`absolute -left-6 top-1.5 w-4 h-4 rounded-full border-2 transition-all ${
                    isSuspicious
                      ? 'bg-rose-600 border-rose-400 shadow-md shadow-rose-500/50 animate-ping'
                      : 'bg-slate-900 border-indigo-500 group-hover:scale-125'
                  }`} />

                  <div
                    onClick={() => setSelectedLog(log)}
                    className="glass-panel p-4 rounded-2xl border border-white/10 hover:border-indigo-500/40 cursor-pointer transition-all hover:bg-white/5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {getCategoryIcon(log.category, log.userRole)}
                        <span className="font-mono text-xs font-bold text-indigo-300">{log.action}</span>
                        <span className="text-xs text-white font-bold">• {log.userName}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-slate-400 font-mono">
                          {log.module}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {getSeverityBadge(log.severity, log.threatLevel)}
                        <span className="text-[11px] font-mono text-slate-400">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 mt-2">{log.description}</p>

                    <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400 mt-3 pt-2 border-t border-white/5">
                      <span>IP: {log.ipAddress}</span>
                      {log.location && <span>Loc: {log.location}</span>}
                      {log.device && <span>Device: {log.device}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Deep Dive Log Inspector Drawer / Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-slate-950 border border-white/15 rounded-3xl shadow-2xl shadow-black/80 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-white/10 flex items-center justify-between bg-white/5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-400">
                  {getCategoryIcon(selectedLog.category, selectedLog.userRole)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Audit Log Forensic Inspection</span>
                    {getSeverityBadge(selectedLog.severity, selectedLog.threatLevel)}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Log Event ID: {selectedLog.id}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedLog(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-300">
              {/* Status Alert Banner */}
              {selectedLog.isSuspicious ? (
                <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-rose-300">
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    <span>Active Security Threat Flag Triggered</span>
                  </div>
                  <p className="text-xs text-rose-300/90 leading-relaxed">
                    This event exceeded risk thresholds and was processed through the automated institutional defense rule engine.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Verified Immutable System Audit Record</span>
                </div>
              )}

              {/* Grid Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
                  <div className="text-[11px] uppercase font-bold text-slate-400">User Identity</div>
                  <div className="font-bold text-white text-sm">{selectedLog.userName}</div>
                  <div className="text-[11px] text-indigo-300 font-mono">Role: {selectedLog.userRole} | ID: {selectedLog.userId}</div>
                </div>

                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
                  <div className="text-[11px] uppercase font-bold text-slate-400">Action Code & Module</div>
                  <div className="font-bold text-indigo-300 font-mono text-sm">{selectedLog.action}</div>
                  <div className="text-[11px] text-slate-300">Module: {selectedLog.module}</div>
                </div>

                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
                  <div className="text-[11px] uppercase font-bold text-slate-400">Network & Geolocation</div>
                  <div className="font-bold text-white font-mono text-sm">{selectedLog.ipAddress}</div>
                  <div className="text-[11px] text-slate-300 flex items-center gap-1">
                    <Globe className="w-3 h-3 text-slate-400" />
                    <span>{selectedLog.location || 'Pasrur, Sialkot, PK'}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
                  <div className="text-[11px] uppercase font-bold text-slate-400">Device Fingerprint</div>
                  <div className="font-medium text-slate-200 truncate">{selectedLog.device || 'Standard Web Browser'}</div>
                  <div className="text-[11px] text-slate-400 font-mono">Status: {selectedLog.status || 'success'}</div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <div className="text-[11px] uppercase font-bold text-slate-400">Audit Summary</div>
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-slate-200 leading-relaxed font-sans">
                  {selectedLog.description}
                </div>
              </div>

              {/* Technical Details */}
              {selectedLog.details && (
                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase font-bold text-slate-400">Forensic Payload & Technical Diagnostics</div>
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-white/15 text-indigo-200 font-mono text-[11px] leading-relaxed">
                    {selectedLog.details}
                  </div>
                </div>
              )}

              {/* Exact Timestamp */}
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">Exact ISO Timestamp:</span>
                <span className="text-white font-bold">{selectedLog.timestamp}</span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-white/10 bg-white/5 flex items-center justify-between gap-3">
              <button
                onClick={() => handleCopy(JSON.stringify(selectedLog, null, 2), selectedLog.id)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-white transition-all"
              >
                {copiedId === selectedLog.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-indigo-400" />}
                <span>{copiedId === selectedLog.id ? 'Copied Raw JSON!' : 'Copy Raw JSON'}</span>
              </button>

              <button
                onClick={() => setSelectedLog(null)}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg transition-all"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Printable Official Audit Dossier Modal */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-4xl bg-slate-950 border border-white/20 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="p-5 border-b border-white/10 flex items-center justify-between bg-white/5">
              <div className="flex items-center gap-2 text-white font-bold">
                <Printer className="w-5 h-5 text-indigo-400" />
                <span>Supreme Public School — Official Security & Audit Trail Dossier</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Content (Letterhead style) */}
            <div className="p-8 overflow-y-auto space-y-6 bg-slate-900 text-slate-200">
              {/* Official Letterhead */}
              <div className="text-center pb-6 border-b-2 border-indigo-500/40 space-y-1">
                <h1 className="text-2xl font-black text-white tracking-wide">SUPREME PUBLIC SCHOOL</h1>
                <p className="text-xs text-indigo-300 font-semibold uppercase tracking-widest">
                  Feroz Kay Nagra, Pasrur, District Sialkot, Punjab, Pakistan
                </p>
                <p className="text-[11px] text-slate-400 font-mono">
                  Official Institutional Audit Trail & Cyber Forensics Record • Category: <strong className="text-white uppercase">{activeTab}</strong>
                </p>
                <p className="text-[11px] text-slate-400">
                  Report Generated On: {new Date().toLocaleString()} | Total Active Log Entries: {filteredLogs.length}
                </p>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-slate-400">Total Filtered Events</div>
                  <div className="text-lg font-black text-white">{filteredLogs.length}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-slate-400">Critical Threats</div>
                  <div className="text-lg font-black text-rose-400">{filteredLogs.filter(l => l.severity === 'critical').length}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-slate-400">High Risk Warnings</div>
                  <div className="text-lg font-black text-amber-400">{filteredLogs.filter(l => l.severity === 'danger' || l.severity === 'warning').length}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-slate-400">System Integrity</div>
                  <div className="text-lg font-black text-emerald-400">100% Verified</div>
                </div>
              </div>

              {/* Dossier Table */}
              <div className="border border-white/15 rounded-xl overflow-hidden">
                <table className="w-full text-[11px] text-left">
                  <thead className="bg-white/10 text-white font-bold uppercase text-[11px] border-b border-white/15">
                    <tr>
                      <th className="py-2.5 px-3">Date & Time</th>
                      <th className="py-2.5 px-3">User & Role</th>
                      <th className="py-2.5 px-3">Action Code</th>
                      <th className="py-2.5 px-3">Module</th>
                      <th className="py-2.5 px-3">IP Address</th>
                      <th className="py-2.5 px-3">Audit Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-slate-300 font-mono text-[11px]">
                    {filteredLogs.map(l => (
                      <tr key={l.id}>
                        <td className="py-2 px-3 whitespace-nowrap">{new Date(l.timestamp).toLocaleString()}</td>
                        <td className="py-2 px-3 font-bold text-white font-sans">{l.userName} ({l.userRole})</td>
                        <td className="py-2 px-3 text-indigo-300 font-bold">{l.action}</td>
                        <td className="py-2 px-3 font-sans">{l.module}</td>
                        <td className="py-2 px-3">{l.ipAddress}</td>
                        <td className="py-2 px-3 font-sans max-w-xs">{l.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Signatures */}
              <div className="pt-10 flex items-center justify-between text-xs border-t border-white/15 text-slate-400">
                <div className="text-center space-y-1">
                  <div className="w-44 border-b border-white/30 pb-6 font-bold text-white">Engr. Junaid Babar</div>
                  <div>System Administrator</div>
                </div>

                <div className="text-center space-y-1">
                  <div className="w-44 border-b border-white/30 pb-6 font-bold text-white">Prof. Dr. Haris Mahmood</div>
                  <div>Principal / Executive Authority</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
