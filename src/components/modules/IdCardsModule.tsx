import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CreditCard,
  Printer,
  Download,
  QrCode,
  Search,
  Eye,
  EyeOff,
  CheckSquare,
  Square,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  X,
  Loader2,
  Copy,
  Check,
  ScanLine,
  History,
  FileSpreadsheet,
  RefreshCw,
  ImageOff,
  Ban,
  Cloud,
  CloudOff,
  PenTool,
  Upload,
  Trash2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { firestoreSync } from '../../services/firestoreService';
import { printDocument } from '../../utils/printDocument';
import { processSignatureImage } from '../../utils/processSignatureImage';
import {
  SchoolIdCard,
  IdCardData,
  IdCardSchoolMeta,
  CardOrientation,
  CardTheme,
  OFFICIAL_SCHOOL_DOMAIN,
  sanitizeVerifyOrigin,
  getVerifyUrl
} from '../common/SchoolIdCard';
import { QrScannerModal } from '../common/QrScannerModal';
import { IdCardPreviewModal } from './id-cards/IdCardPreviewModal';
import { IdCardScanLogModal } from './id-cards/IdCardScanLogModal';
import { IdCardPrintSheet } from './id-cards/IdCardPrintSheet';
import { IdCardsFiltersPanel } from './id-cards/IdCardsFiltersPanel';
import { syncIdCardToCloudCenter } from './id-cards/idCardCloudSync';
import { IdCardsSecurityBar } from './id-cards/IdCardsSecurityBar';

type RoleFilter = 'all' | 'student' | 'principal' | 'teacher' | 'staff';
type CardSideView = 'front' | 'back' | 'both';

const THEME_OPTIONS: { id: CardTheme; label: string; dot: string }[] = [
  { id: 'role_auto', label: 'Auto by Role', dot: 'bg-gradient-to-r from-blue-500 via-emerald-500 to-amber-500' },
  { id: 'navy', label: 'Royal Navy', dot: 'bg-blue-600' },
  { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-600' },
  { id: 'gold', label: 'Imperial Gold', dot: 'bg-amber-600' },
  { id: 'slate', label: 'Slate', dot: 'bg-slate-600' }
];

export const IdCardsModule: React.FC = () => {
  const { role, setActiveSchool } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cards, setCards] = useState<IdCardData[]>([]);
  const [school, setSchool] = useState<IdCardSchoolMeta | null>(null);
  const [sessions, setSessions] = useState<{ id: string; name: string; isCurrent: boolean }[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [sections, setSections] = useState<{ id: string; classId: string; name: string }[]>([]);
  const [canRevealFullCnic, setCanRevealFullCnic] = useState(false);

  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [sessionFilter, setSessionFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [onlyMissingPhoto, setOnlyMissingPhoto] = useState(false);
  const [onlyRevoked, setOnlyRevoked] = useState(false);
  const [search, setSearch] = useState('');
  const [sideView, setSideView] = useState<CardSideView>('front');
  const [orientation, setOrientation] = useState<CardOrientation>('portrait');
  const [themePreset, setThemePreset] = useState<CardTheme>('role_auto');
  const [showFullCnic, setShowFullCnic] = useState(false);
  const [verifyBaseUrl, setVerifyBaseUrl] = useState<string>(OFFICIAL_SCHOOL_DOMAIN);
  const [domainError, setDomainError] = useState<string>('');

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [previewCard, setPreviewCard] = useState<IdCardData | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [printSheetMode, setPrintSheetMode] = useState<'front' | 'back' | 'both'>('front');

  // Advanced Security Tools
  const [showScanner, setShowScanner] = useState(false);
  const [showScanLog, setShowScanLog] = useState(false);
  const [scanLogs, setScanLogs] = useState<Awaited<ReturnType<typeof api.getIdCardScanLog>>['scans']>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [revokeReason, setRevokeReason] = useState('Reported lost by holder');
  const [actionBusy, setActionBusy] = useState(false);
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [uploadingSignature, setUploadingSignature] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const sigInputRef = useRef<HTMLInputElement | null>(null);
  const cardsRef = useRef<IdCardData[]>([]);
  cardsRef.current = cards;
  const autoSyncOnceRef = useRef(false);
  const canManageSecurity = role === 'admin' || role === 'principal';
  const canViewGateTools = role === 'admin' || role === 'principal' || role === 'staff';
  const isAdmin = role === 'admin';

  const flashToast = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getIdCardTokens();
      const loadedCards = res.cards || [];
      setCards(loadedCards);
      setSchool(res.school || null);
      setSessions(res.sessions || []);
      setClasses(res.classes || []);
      setSections(res.sections || []);
      setCanRevealFullCnic(Boolean(res.canRevealFullCnic));
      if ((res as any).officialVerifyOrigin) {
        setVerifyBaseUrl(sanitizeVerifyOrigin((res as any).officialVerifyOrigin));
      }
      setPreviewCard((prev) => {
        if (!prev) return null;
        return loadedCards.find((c: IdCardData) => c.cardKey === prev.cardKey) || null;
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to load ID cards.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCards();
  }, [loadCards]);

  useEffect(() => {
    const unsub = firestoreSync.subscribeAuth((user) => {
      setCloudUserEmail(user?.email || null);
    });
    return () => unsub();
  }, []);

  const loadScanLogs = useCallback(async (syncLatestToCloud = false) => {
    if (!canViewGateTools) return;
    setLoadingLogs(true);
    try {
      const res = await api.getIdCardScanLog();
      const scans = res.scans || [];
      setScanLogs(scans);
      if (syncLatestToCloud && isAdmin && firestoreSync.getCurrentUser() && scans.length > 0) {
        firestoreSync.queueUpsertMany('id_card_scans', scans.slice(0, 10));
      }
    } catch {
      setScanLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  }, [canViewGateTools, isAdmin]);

  const runCloudReconcile = useCallback(async (interactive: boolean) => {
    if (!isAdmin) return;
    setSyncingCloud(true);
    try {
      const currentCards = cardsRef.current;
      const activeSessName = sessions.find((s) => s.isCurrent)?.name || '2026-2027';
      const pubRes = await api.publishPublicCardSnapshots(currentCards, school, activeSessName);
      setLastCloudSyncAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      await loadCards();
      if (showScanLog) {
        await loadScanLogs(false);
      }
      if (interactive) {
        flashToast(
          `QR Registry Live! Published ${pubRes.published} public QR verification card(s) to Firestore.` +
            (pubRes.skipped ? ` (${pubRes.skipped} skipped)` : '')
        );
      }
    } catch (err: any) {
      if (interactive) {
        flashToast(err?.message || 'Cloud sync failed. Verify admin sign-in & Firestore rules.', 'err');
      }
    } finally {
      setSyncingCloud(false);
    }
  }, [isAdmin, loadCards, loadScanLogs, showScanLog, school, sessions]);

  const handleCloudSync = async () => {
    if (!isAdmin || syncingCloud) return;
    await runCloudReconcile(true);
  };

  useEffect(() => {
    if (isAdmin && cloudUserEmail && !loading && !autoSyncOnceRef.current) {
      autoSyncOnceRef.current = true;
      void runCloudReconcile(false);
    }
  }, [isAdmin, cloudUserEmail, loading, runCloudReconcile]);

  const availableSections = useMemo(
    () => (classFilter === 'all' ? sections : sections.filter((s) => s.classId === classFilter)),
    [sections, classFilter]
  );

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (roleFilter !== 'all' && c.cardType !== roleFilter) return false;
      if (sessionFilter !== 'all' && c.academicSessionId !== sessionFilter) return false;
      if (classFilter !== 'all' && (c.cardType !== 'student' || c.classId !== classFilter)) return false;
      if (sectionFilter !== 'all' && (c.cardType !== 'student' || c.sectionId !== sectionFilter)) return false;
      if (onlyMissingPhoto && c.photo) return false;
      if (onlyRevoked && !c.isRevoked) return false;
      if (q) {
        const hay = [
          c.fullName,
          c.cardCode,
          c.rollNumber,
          c.className,
          c.sectionName,
          c.batchName,
          c.designation,
          c.department
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cards, roleFilter, sessionFilter, classFilter, sectionFilter, onlyMissingPhoto, onlyRevoked, search]);

  const counts = useMemo(() => {
    const c = { all: cards.length, student: 0, principal: 0, teacher: 0, staff: 0, missingPhoto: 0, revoked: 0 };
    cards.forEach((item) => {
      if (item.cardType === 'student') c.student += 1;
      else if (item.cardType === 'principal') c.principal += 1;
      else if (item.cardType === 'teacher') c.teacher += 1;
      else if (item.cardType === 'staff') c.staff += 1;
      if (!item.photo) c.missingPhoto += 1;
      if (item.isRevoked) c.revoked += 1;
    });
    return c;
  }, [cards]);

  const cardsToPrint = useMemo(() => {
    if (selectedKeys.size > 0) {
      return cards.filter((c) => selectedKeys.has(c.cardKey));
    }
    return filteredCards;
  }, [cards, filteredCards, selectedKeys]);

  const [savingDomain, setSavingDomain] = useState(false);

  const safeVerifyOrigin = useMemo(() => {
    return sanitizeVerifyOrigin(verifyBaseUrl || school?.verificationDomain || school?.website || OFFICIAL_SCHOOL_DOMAIN);
  }, [verifyBaseUrl, school?.verificationDomain, school?.website]);

  const handleDomainChange = (value: string) => {
    setVerifyBaseUrl(value);
    const trimmed = value.trim().replace(/\/+$/, '');
    if (!trimmed) {
      setDomainError('');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      const isHttps = parsed.protocol === 'https:';
      const isLocal = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
      if (!isHttps && !isLocal) {
        setDomainError('Use https:// (or http://localhost for local testing).');
      } else {
        setDomainError('');
      }
    } catch {
      setDomainError('Enter a valid URL (e.g., https://sps.vercel.app or https://www.supremepublicschool.online).');
    }
  };

  const handleSaveVerifyDomain = async () => {
    if (domainError || !school) return;
    const cleaned = sanitizeVerifyOrigin(verifyBaseUrl);
    setSavingDomain(true);
    try {
      const fullSchools = await api.getSchools();
      const target = fullSchools.find((s) => s.id === school.id) || fullSchools[0];
      if (!target) throw new Error('Active school profile not found.');
      await api.saveSchool({ ...target, verificationDomain: cleaned });
      setVerifyBaseUrl(cleaned);
      setSchool((prev) => (prev ? { ...prev, verificationDomain: cleaned } : prev));
      flashToast(`QR verification domain saved: ${cleaned}`);
    } catch (err: any) {
      flashToast(err?.message || 'Failed to save QR verification domain.', 'err');
    } finally {
      setSavingDomain(false);
    }
  };

  const toggleSelect = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    const allSelected = filteredCards.length > 0 && filteredCards.every((c) => selectedKeys.has(c.cardKey));
    setSelectedKeys(allSelected ? new Set() : new Set(filteredCards.map((c) => c.cardKey)));
  };

  const handleBulkPrint = (mode: 'front' | 'back' | 'both') => {
    if (cardsToPrint.length === 0) return;
    setPrintSheetMode(mode);
    const isLand = orientation === 'landscape';
    const cardW = isLand ? '85.6mm' : '54mm';
    const cardH = isLand ? '54mm' : '85.6mm';
    const cols = mode === 'both' ? (isLand ? 1 : 2) : isLand ? 2 : 3;

    // Auto-sync printed cards + publish zero-PII public QR snapshots (so phone camera scans work immediately!)
    if (canManageSecurity) {
      const activeSessName = sessions.find((s) => s.isCurrent)?.name || '2026-2027';
      void api.publishPublicCardSnapshots(cardsToPrint.slice(0, 100), school, activeSessName).catch(() => {});
      void Promise.allSettled(
        cardsToPrint.slice(0, 50).map((c) => syncIdCardToCloudCenter({ card: c, actionLabel: 'ID Card Printed', uploadedBy: role }))
      ).then(() => flashToast(`QR Live & synced ${Math.min(cardsToPrint.length, 50)} card(s) to Cloud Center.`));
    }

    setTimeout(() => {
      printDocument({
        targetId: 'printable-id-cards-sheet',
        documentTitle: `School_ID_Cards_${orientation.toUpperCase()}_${mode.toUpperCase()}`,
        pageSize: 'A4',
        orientation: mode === 'both' && isLand ? 'landscape' : 'portrait',
        customStyles: `
          @page { size: A4 ${mode === 'both' && isLand ? 'landscape' : 'portrait'}; margin: 8mm; }
          #printable-id-cards-sheet { display: block !important; visibility: visible !important; }
          .id-print-grid {
            display: grid !important;
            grid-template-columns: repeat(${cols}, ${cardW}) !important;
            gap: 6mm !important;
            justify-content: center !important;
          }
          .id-print-pair {
            display: flex !important;
            gap: 5mm !important;
            justify-content: center !important;
            margin-bottom: 6mm !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .id-crop-wrap {
            padding: 1.4mm !important;
            border: 0.25mm dashed #94a3b8 !important;
            border-radius: 1mm !important;
            background: #ffffff !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .cr80-card {
            width: ${cardW} !important;
            height: ${cardH} !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            box-shadow: none !important;
          }
        `
      });
    }, 180);
  };

  const renderCardPdf = async (card: IdCardData) => {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas-pro'),
      import('jspdf')
    ]);
    const isLand = orientation === 'landscape';
    const w = isLand ? 85.6 : 54;
    const h = isLand ? 54 : 85.6;
    const pdf = new jsPDF({
      orientation: isLand ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [w, h]
    });
    const frontEl = document.getElementById(`preview-card-front-${card.id}`);
    const backEl = document.getElementById(`preview-card-back-${card.id}`);
    if (frontEl) {
      const canvas = await html2canvas(frontEl, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, w, h);
    }
    if (backEl) {
      pdf.addPage([w, h], isLand ? 'landscape' : 'portrait');
      const canvas = await html2canvas(backEl, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, w, h);
    }
    const dataUri = pdf.output('datauristring');
    const base64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
    return { pdf, base64 };
  };

  const handleDownloadSinglePdf = async (card: IdCardData) => {
    setDownloadingPdf(true);
    try {
      const { pdf, base64 } = await renderCardPdf(card);
      const safeName = card.fullName.replace(/[^a-zA-Z0-9]+/g, '_');
      pdf.save(`ID_Card_${card.cardCode}_v${card.cardVersion || 1}_${safeName}.pdf`);
      const activeSessName = sessions.find((s) => s.isCurrent)?.name || '2026-2027';
      void api.publishPublicCardSnapshots([card], school, activeSessName).catch(() => {});
      const syncRes = await syncIdCardToCloudCenter({
        card,
        pdfBase64: base64,
        actionLabel: 'ID Card PDF Export',
        uploadedBy: role
      });
      flashToast(`Downloaded & Auto-Synced (${syncRes.dbStatus}/${syncRes.driveStatus}) for ${card.fullName}`);
    } catch {
      flashToast('Could not export PDF. Please try Print instead.', 'err');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleEmailAndSyncCard = async (card: IdCardData, notifyEmail: string) => {
    try {
      const { base64 } = await renderCardPdf(card);
      const syncRes = await syncIdCardToCloudCenter({
        card,
        pdfBase64: base64,
        actionLabel: notifyEmail ? 'ID Card Sync & Email' : 'ID Card Drive Sync',
        uploadedBy: role,
        notifyEmail: notifyEmail || undefined
      });
      flashToast(
        `Card synced — DB: ${syncRes.dbStatus}, Drive: ${syncRes.driveStatus}${notifyEmail ? `, Email: ${syncRes.emailStatus}` : ''}`
      );
    } catch (e: any) {
      flashToast(e?.message || 'Failed to sync/email ID card.', 'err');
    }
  };

  const handleExportCsv = () => {
    const csvEscape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Card Code', 'Version', 'Role', 'Full Name', 'Class', 'Section',
      'Roll No', 'Batch', 'Department', 'Designation', 'CNIC', 'Status', 'Revoked', 'Verify URL'
    ];
    const rows = cardsToPrint.map((c) => [
      c.cardCode,
      `v${c.cardVersion || 1}`,
      c.cardType,
      c.fullName,
      c.className || '',
      c.sectionName || '',
      c.rollNumber || '',
      c.batchName,
      c.department || '',
      c.designation || '',
      showFullCnic && canRevealFullCnic && c.cnicFull ? c.cnicFull : c.cnicMasked,
      c.status,
      c.isRevoked ? 'YES' : 'NO',
      getVerifyUrl(c.verifyPath, safeVerifyOrigin)
    ]);
    const csv = [headers, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SPS_ID_Cards_Manifest_${new Date().toISOString().slice(0, 10)}.csv`;
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `SPS_ID_Cards_Manifest_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csv, driveCategory: 'Exports', scope: 'school' }));
    a.click();
    URL.revokeObjectURL(url);
    flashToast(`Exported ${cardsToPrint.length} card(s) to CSV manifest`);
  };

  const handleRevokeCard = async (card: IdCardData) => {
    if (!canManageSecurity) return;
    setActionBusy(true);
    try {
      await api.revokeIdCard(card.cardKey, revokeReason.trim() || 'Lost or cancelled by administration', card.sig);
      void syncIdCardToCloudCenter({
        card: { ...card, isRevoked: true },
        actionLabel: 'ID Card Revoked',
        uploadedBy: role
      }).catch(() => {});
      flashToast(`Card ${card.cardCode} revoked immediately. Old QR will now show REVOKED.`);
      await loadCards();
    } catch (e: any) {
      flashToast(e?.message || 'Failed to revoke card', 'err');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReissueCard = async (card: IdCardData) => {
    if (!canManageSecurity) return;
    setActionBusy(true);
    try {
      const activeSessName = sessions.find((s) => s.isCurrent)?.name || '2026-2027';
      const res = await api.reissueIdCard(card.cardKey, card, school, activeSessName);
      void syncIdCardToCloudCenter({
        card: { ...card, cardVersion: res.cardVersion, isRevoked: false },
        actionLabel: `ID Card Reissued v${res.cardVersion}`,
        uploadedBy: role
      }).catch(() => {});
      flashToast(`Reissued ${card.cardCode} as v${res.cardVersion} & old QR superseded!`);
      await loadCards();
    } catch (e: any) {
      flashToast(e?.message || 'Failed to reissue card', 'err');
    } finally {
      setActionBusy(false);
    }
  };

  const handleUploadPrincipalSignature = async (file: File) => {
    if (!canManageSecurity || uploadingSignature) return;
    setUploadingSignature(true);
    try {
      const transparentPng = await processSignatureImage(file);
      let finalUrl = transparentPng;
      try {
        const uploaded = await api.uploadToCloudinary(transparentPng, 'supremepublicschool/signatures');
        if (uploaded?.secure_url || uploaded?.url) {
          finalUrl = uploaded.secure_url || uploaded.url;
        }
      } catch {
        // Fallback seamlessly to processed transparent PNG data URL
      }
      const saved = await api.savePrincipalSignature(finalUrl, school?.id);
      setSchool((prev) =>
        prev
          ? { ...prev, principalSignature: saved.principalSignature }
          : (saved.school as IdCardSchoolMeta)
      );
      if (saved.school) {
        setActiveSchool(saved.school);
      }
      setSideView((prev) => (prev === 'front' ? 'both' : prev));
      flashToast('Principal signature uploaded! Now shown automatically on card backsides.');
    } catch (e: any) {
      flashToast(e?.message || 'Failed to upload principal signature.', 'err');
    } finally {
      setUploadingSignature(false);
      if (sigInputRef.current) sigInputRef.current.value = '';
    }
  };

  const handleRemovePrincipalSignature = async () => {
    if (!canManageSecurity || uploadingSignature) return;
    setUploadingSignature(true);
    try {
      const saved = await api.savePrincipalSignature('', school?.id);
      setSchool((prev) => (prev ? { ...prev, principalSignature: '' } : prev));
      if (saved.school) {
        setActiveSchool(saved.school);
      }
      flashToast('Principal signature removed from ID cards.');
    } catch (e: any) {
      flashToast(e?.message || 'Failed to remove principal signature.', 'err');
    } finally {
      setUploadingSignature(false);
    }
  };

  const handleCopyVerifyLink = (card: IdCardData) => {
    const url = getVerifyUrl(card.verifyPath, safeVerifyOrigin);
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedKey(card.cardKey);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const handleOpenVerifyTest = (card: IdCardData) => {
    window.location.assign(`${window.location.origin}${card.verifyPath}`);
  };

  const roleTabs: { id: RoleFilter; label: string; show: boolean }[] = [
    { id: 'all', label: `All (${counts.all})`, show: role !== 'student' },
    { id: 'student', label: `Students (${counts.student})`, show: true },
    { id: 'principal', label: `Principal (${counts.principal})`, show: canViewGateTools },
    { id: 'teacher', label: `Teachers (${counts.teacher})`, show: role !== 'student' && counts.teacher > 0 },
    { id: 'staff', label: `Staff (${counts.staff})`, show: canViewGateTools && counts.staff > 0 }
  ];

  const isAllFilteredSelected =
    filteredCards.length > 0 && filteredCards.every((c) => selectedKeys.has(c.cardKey));

  return (
    <div className="space-y-5">
      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] px-4 py-2.5 rounded-xl border shadow-2xl text-xs font-semibold flex items-center gap-2 ${
            toast.type === 'ok'
              ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/95 border-rose-500/40 text-rose-200'
          }`}
        >
          {toast.type === 'ok' ? <ShieldCheck className="w-4 h-4 text-emerald-400" /> : <ShieldAlert className="w-4 h-4 text-rose-400" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              {role === 'student' ? 'My School ID Card' : 'School ID Card Studio & QR Gate'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {role === 'student'
                ? 'View, download, or verify your signed CR80 digital ID card.'
                : 'CR80 Portrait & Landscape studio · Versioned HMAC QR · Live revocation & gate scanner.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canViewGateTools && (
            <>
              <button
                onClick={() => setShowScanner(true)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span>Live Gate Scanner</span>
              </button>
              <button
                onClick={() => {
                  setShowScanLog(true);
                  void loadScanLogs();
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>Scan Log</span>
              </button>
            </>
          )}

          {cards.length > 0 && role !== 'student' && (
            <>
              <button
                onClick={handleExportCsv}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                onClick={() => handleBulkPrint('front')}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Front ({cardsToPrint.length})</span>
              </button>
              <button
                onClick={() => handleBulkPrint('back')}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                onClick={() => handleBulkPrint('both')}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Both + Crop</span>
              </button>
            </>
          )}
        </div>
      </div>

      <IdCardsSecurityBar ctx={{ cards, cloudUserEmail, counts, domainError, handleCloudSync, handleDomainChange, handleSaveVerifyDomain, isAdmin, lastCloudSyncAt, role, safeVerifyOrigin, savingDomain, syncingCloud, verifyBaseUrl }} />

      {/* Studio Design & Filter Controls */}
      <IdCardsFiltersPanel
        role={role}
        roleTabs={roleTabs}
        roleFilter={roleFilter}
        setRoleFilter={setRoleFilter}
        setSelectedKeys={setSelectedKeys}
        orientation={orientation}
        setOrientation={setOrientation}
        sideView={sideView}
        setSideView={setSideView}
        canRevealFullCnic={canRevealFullCnic}
        showFullCnic={showFullCnic}
        setShowFullCnic={setShowFullCnic}
        themeOptions={THEME_OPTIONS}
        themePreset={themePreset}
        setThemePreset={setThemePreset}
        canManageSecurity={canManageSecurity}
        sigInputRef={sigInputRef}
        school={school}
        uploadingSignature={uploadingSignature}
        onUploadSignature={(file) => void handleUploadPrincipalSignature(file)}
        onRemoveSignature={() => void handleRemovePrincipalSignature()}
        search={search}
        setSearch={setSearch}
        sessionFilter={sessionFilter}
        setSessionFilter={setSessionFilter}
        sessions={sessions}
        classFilter={classFilter}
        setClassFilter={setClassFilter}
        classes={classes}
        sectionFilter={sectionFilter}
        setSectionFilter={setSectionFilter}
        availableSections={availableSections}
        isAllFilteredSelected={isAllFilteredSelected}
        toggleSelectAllFiltered={toggleSelectAllFiltered}
        filteredCount={filteredCards.length}
        selectedCount={selectedKeys.size}
        onlyMissingPhoto={onlyMissingPhoto}
        setOnlyMissingPhoto={setOnlyMissingPhoto}
        missingPhotoCount={counts.missingPhoto}
        onlyRevoked={onlyRevoked}
        setOnlyRevoked={setOnlyRevoked}
        revokedCount={counts.revoked}
      />

      {/* Serverless / Empty Directory Firebase Hydration Prompt */}
      {!loading && !error && cards.filter((c) => c.cardType !== 'principal').length === 0 && (
        <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-blue-100 space-y-0.5">
            <div className="font-semibold text-white">No student, teacher, or staff cards loaded on this server session yet</div>
            <p className="text-blue-200/80">
              {isAdmin
                ? 'If your records are saved in Firebase Firestore, click Load Cards from Firebase to restore all ID cards immediately.'
                : 'Ask your school administrator to load records from Firebase Cloud Backup or add students and staff.'}
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={() => void handleCloudSync()}
              disabled={syncingCloud}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
            >
              {syncingCloud ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cloud className="w-3.5 h-3.5" />}
              <span>{syncingCloud ? 'Loading Cards...' : 'Load Cards from Firebase'}</span>
            </button>
          )}
        </div>
      )}

      {/* Cards Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
          <span className="text-xs">Loading signed ID cards & security registry...</span>
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center text-xs text-rose-300">{error}</div>
      ) : filteredCards.length === 0 ? (
        <div className="p-12 rounded-2xl bg-slate-900/50 border border-white/10 text-center space-y-2">
          <QrCode className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-semibold text-white">No ID cards match your filters</div>
          <p className="text-xs text-slate-400">Clear your filters or choose another role/class.</p>
        </div>
      ) : (
        <div
          className={`grid gap-6 ${
            orientation === 'landscape' && sideView !== 'both'
              ? 'grid-cols-1 lg:grid-cols-2'
              : orientation === 'landscape' && sideView === 'both'
              ? 'grid-cols-1'
              : sideView === 'both'
              ? 'grid-cols-1 xl:grid-cols-2'
              : role === 'student'
              ? 'grid-cols-1 max-w-xl mx-auto'
              : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {filteredCards.map((card) => {
            const isSelected = selectedKeys.has(card.cardKey);
            return (
              <div
                key={card.cardKey}
                className={`rounded-2xl p-4 bg-slate-900/60 border transition-colors flex flex-col items-center gap-3 ${
                  card.isRevoked
                    ? 'border-rose-500/40 bg-rose-950/10'
                    : isSelected
                    ? 'border-blue-500/70 bg-blue-950/20'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-2 text-xs">
                  {role !== 'student' ? (
                    <button
                      onClick={() => toggleSelect(card.cardKey)}
                      className="flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer truncate"
                    >
                      {isSelected ? <CheckSquare className="w-4 h-4 text-blue-400 shrink-0" /> : <Square className="w-4 h-4 text-slate-500 shrink-0" />}
                      <span className="font-mono text-[11px] truncate">{card.cardCode} · v{card.cardVersion || 1}</span>
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] text-slate-400">{card.cardCode} · v{card.cardVersion || 1}</span>
                  )}
                  <span className={`text-[11px] capitalize ${card.isRevoked ? 'text-rose-400 font-semibold' : 'text-slate-400'}`}>
                    {card.isRevoked ? 'Revoked' : card.cardType}
                  </span>
                </div>

                <div
                  onClick={() => setPreviewCard(card)}
                  className="flex flex-wrap items-center justify-center gap-3 cursor-pointer"
                >
                  {(sideView === 'front' || sideView === 'both') && (
                    <SchoolIdCard
                      card={card}
                      school={school}
                      side="front"
                      orientation={orientation}
                      themePreset={themePreset}
                      showFullCnic={showFullCnic && canRevealFullCnic}
                      verifyBaseUrl={safeVerifyOrigin}
                    />
                  )}
                  {(sideView === 'back' || sideView === 'both') && (
                    <SchoolIdCard
                      card={card}
                      school={school}
                      side="back"
                      orientation={orientation}
                      themePreset={themePreset}
                      showFullCnic={showFullCnic && canRevealFullCnic}
                      verifyBaseUrl={safeVerifyOrigin}
                    />
                  )}
                </div>

                <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                  <button
                    onClick={() => setPreviewCard(card)}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Studio / PDF</span>
                  </button>
                  <button
                    onClick={() => handleCopyVerifyLink(card)}
                    className="py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === card.cardKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === card.cardKey ? 'Copied' : 'Link'}</span>
                  </button>
                  <button
                    onClick={() => handleOpenVerifyTest(card)}
                    className="py-1.5 px-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Verify</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Card Preview, PDF Export, Auto-Sync & Security Lifecycle Modal */}
      {previewCard && (
        <IdCardPreviewModal
          card={previewCard}
          school={school}
          orientation={orientation}
          themePreset={themePreset}
          showFullCnic={showFullCnic && canRevealFullCnic}
          verifyBaseUrl={safeVerifyOrigin}
          canManageSecurity={canManageSecurity}
          revokeReason={revokeReason}
          setRevokeReason={setRevokeReason}
          actionBusy={actionBusy}
          downloadingPdf={downloadingPdf}
          onClose={() => setPreviewCard(null)}
          onOpenVerify={handleOpenVerifyTest}
          onDownloadPdf={(c) => void handleDownloadSinglePdf(c)}
          onEmailAndSyncCard={handleEmailAndSyncCard}
          onPrintBoth={(c) => {
            setSelectedKeys(new Set([c.cardKey]));
            handleBulkPrint('both');
          }}
          onRevoke={(c) => void handleRevokeCard(c)}
          onReissue={(c) => void handleReissueCard(c)}
        />
      )}

      {/* Live Gate Camera QR Scanner Modal */}
      {showScanner && (
        <QrScannerModal
          verifyBaseUrl={safeVerifyOrigin}
          onClose={() => setShowScanner(false)}
          onScanComplete={() => void loadScanLogs(true)}
        />
      )}

      {/* Gate Scan Verification Audit Log Modal */}
      {showScanLog && (
        <IdCardScanLogModal loading={loadingLogs} logs={scanLogs} onClose={() => setShowScanLog(false)} />
      )}

      {/* Hidden A4 Bulk Print Sheet with Crop Marks */}
      <IdCardPrintSheet
        sheetRef={sheetRef}
        printSheetMode={printSheetMode}
        cardsToPrint={cardsToPrint}
        school={school}
        orientation={orientation}
        themePreset={themePreset}
        showFullCnic={showFullCnic && canRevealFullCnic}
        verifyBaseUrl={safeVerifyOrigin}
      />
    </div>
  );
};
