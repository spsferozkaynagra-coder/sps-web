import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export type CardTheme = 'role_auto' | 'navy' | 'emerald' | 'gold' | 'slate';
export type CardOrientation = 'portrait' | 'landscape';

export interface IdCardData {
  id: string;
  cardKey: string;
  sig: string;
  verifyPath: string;
  cardType: 'student' | 'teacher' | 'staff' | 'principal';
  roleLabel: string;
  cardCode: string;
  fullName: string;
  fatherName?: string;
  photo?: string;
  classId?: string;
  className?: string;
  sectionId?: string;
  sectionName?: string;
  rollNumber?: string;
  department?: string;
  designation?: string;
  qualification?: string;
  academicSessionId?: string;
  batchName: string;
  cnicMasked: string;
  cnicFull?: string;
  dob?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  status: string;
  isActive: boolean;
  cardVersion?: number;
  isRevoked?: boolean;
  revokedReason?: string;
  revokedAt?: string;
}

export interface IdCardSchoolMeta {
  id: string;
  name: string;
  logo: string;
  address: string;
  contactNumber: string;
  email: string;
  website: string;
  verificationDomain?: string;
  regNumber: string;
  principalName: string;
  principalSignature?: string;
  motto: string;
}

interface SchoolIdCardProps {
  card: IdCardData;
  school: IdCardSchoolMeta | null;
  side: 'front' | 'back';
  orientation?: CardOrientation;
  themePreset?: CardTheme;
  showFullCnic?: boolean;
  verifyBaseUrl?: string;
  printMode?: boolean;
  id?: string;
}

const qrCache = new Map<string, string>();

const PALETTES = {
  student: {
    headerBg: 'linear-gradient(135deg, #0b1f47 0%, #1d4ed8 100%)',
    accent: '#1d4ed8',
    accentLight: '#eff6ff',
    stripe: '#60a5fa'
  },
  principal: {
    headerBg: 'linear-gradient(135deg, #1c1917 0%, #92400e 100%)',
    accent: '#b45309',
    accentLight: '#fffbeb',
    stripe: '#f59e0b'
  },
  teacher: {
    headerBg: 'linear-gradient(135deg, #064e3b 0%, #059669 100%)',
    accent: '#047857',
    accentLight: '#ecfdf5',
    stripe: '#34d399'
  },
  staff: {
    headerBg: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
    accent: '#334155',
    accentLight: '#f1f5f9',
    stripe: '#94a3b8'
  }
} as const;

const ROLE_LABELS = {
  student: 'STUDENT ID CARD',
  principal: 'PRINCIPAL ID CARD',
  teacher: 'FACULTY ID CARD',
  staff: 'STAFF ID CARD'
} as const;

const THEME_MAP: Record<Exclude<CardTheme, 'role_auto'>, keyof typeof PALETTES> = {
  navy: 'student',
  gold: 'principal',
  emerald: 'teacher',
  slate: 'staff'
};

const getInitials = (name: string) =>
  (name || 'S')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('');

export const OFFICIAL_SCHOOL_DOMAIN = 'https://www.supremepublicschool.online';

const ALLOWED_LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

export function sanitizeVerifyOrigin(raw?: string): string {
  const candidate = (raw || '').trim().replace(/\/+$/, '');
  if (!candidate) return OFFICIAL_SCHOOL_DOMAIN;
  try {
    const parsed = new URL(candidate);
    const isHttps = parsed.protocol === 'https:';
    const isLocalHttp = parsed.protocol === 'http:' && ALLOWED_LOCAL_HOSTS.has(parsed.hostname);
    if (!isHttps && !isLocalHttp) return OFFICIAL_SCHOOL_DOMAIN;
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return OFFICIAL_SCHOOL_DOMAIN;
  }
}

export function getVerifyUrl(verifyPath: string, customBaseUrl?: string): string {
  const base = sanitizeVerifyOrigin(customBaseUrl || OFFICIAL_SCHOOL_DOMAIN);
  const safePath = verifyPath.startsWith('/') ? verifyPath : `/${verifyPath}`;
  return `${base}${safePath}`;
}

const SchoolIdCardInner: React.FC<SchoolIdCardProps> = ({
  card,
  school,
  side,
  orientation = 'portrait',
  themePreset = 'role_auto',
  showFullCnic = false,
  verifyBaseUrl,
  printMode = false,
  id
}) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [imgFailed, setImgFailed] = useState(false);
  const [sigFailed, setSigFailed] = useState(false);

  const fullVerifyUrl = getVerifyUrl(card.verifyPath, verifyBaseUrl || school?.verificationDomain || school?.website);
  const displayDomain = sanitizeVerifyOrigin(verifyBaseUrl || school?.verificationDomain || school?.website)
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const paletteKey = themePreset === 'role_auto' ? card.cardType : THEME_MAP[themePreset];
  const palette = PALETTES[paletteKey] || PALETTES.student;
  const roleTitle = ROLE_LABELS[card.cardType] || ROLE_LABELS.student;
  const schoolName = school?.name || 'Supreme Public School';
  const schoolLogo = school?.logo || '/logo.jpg';
  const cnicDisplay = showFullCnic && card.cnicFull ? card.cnicFull : card.cnicMasked;
  const classLine = card.sectionName ? `${card.className} — ${card.sectionName}` : (card.className || 'N/A');
  const versionLabel = `v${card.cardVersion || 1}`;
  const isLandscape = orientation === 'landscape';

const formatDob = (raw?: string): string => {
  if (!raw) return 'Not Provided';
  const clean = String(raw).trim();
  if (!clean) return 'Not Provided';
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const year = isoMatch[1];
    const monthIdx = Math.max(0, Math.min(11, Number(isoMatch[2]) - 1));
    const day = isoMatch[3];
    return `${day} ${months[monthIdx]} ${year}`;
  }
  return clean;
};

  const sigFingerprint = (card.sig || '').replace(/[^a-fA-F0-9]/g, '').slice(0, 8).toUpperCase() || 'SIGNED';
  const dobDisplay = formatDob(card.dob);

  useEffect(() => {
    setImgFailed(false);
  }, [card.photo]);

  useEffect(() => {
    setSigFailed(false);
  }, [school?.principalSignature]);

  useEffect(() => {
    let active = true;
    const cached = qrCache.get(fullVerifyUrl);
    if (cached) {
      setQrUrl(cached);
      return;
    }
    QRCode.toDataURL(fullVerifyUrl, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 320,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then((dataUrl) => {
        qrCache.set(fullVerifyUrl, dataUrl);
        if (active) setQrUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [fullVerifyUrl]);

  const s = (px: number, mm: number) => (printMode ? `${mm}mm` : `${px}px`);

  // Physical CR80 dimensions: Portrait 54mm x 85.6mm | Landscape 85.6mm x 54mm
  const cardStyle: React.CSSProperties = printMode
    ? {
        width: isLandscape ? '85.6mm' : '54mm',
        height: isLandscape ? '54mm' : '85.6mm',
        backgroundColor: '#ffffff',
        color: '#0f172a',
        boxSizing: 'border-box',
        borderRadius: '3mm',
        overflow: 'hidden',
        border: '0.35mm solid #cbd5e1',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact'
      }
    : {
        width: isLandscape ? '396px' : '250px',
        height: isLandscape ? '250px' : '396px',
        backgroundColor: '#ffffff',
        color: '#0f172a',
        boxSizing: 'border-box',
        borderRadius: '14px',
        overflow: 'hidden',
        border: '1px solid #cbd5e1',
        boxShadow: '0 16px 40px -14px rgba(2, 6, 23, 0.6)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
      };

  // Subtle geometric security guilloché line overlay
  const securityHeaderOverlay: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    backgroundImage:
      'repeating-linear-gradient(120deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 7px)',
    pointerEvents: 'none'
  };

  // Faint centered watermark crest behind card body (exact horizontal & vertical center)
  const renderWatermark = () => (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 0
      }}
    >
      <img
        src={schoolLogo}
        alt=""
        referrerPolicy="no-referrer"
        style={{
          width: isLandscape ? s(140, 30) : s(150, 32),
          height: isLandscape ? s(140, 30) : s(150, 32),
          objectFit: 'contain',
          objectPosition: 'center',
          display: 'block',
          opacity: 0.055
        }}
      />
    </div>
  );

  // Diagonal Revoked Stamp Overlay
  const renderRevokedOverlay = () =>
    card.isRevoked ? (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.14)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          zIndex: 20
        }}
      >
        <div
          style={{
            border: `${s(3, 0.65)} solid #be123c`,
            color: '#be123c',
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            padding: `${s(4, 0.9)} ${s(14, 3)}`,
            fontSize: s(16, 3.5),
            fontWeight: 900,
            letterSpacing: '0.18em',
            transform: 'rotate(-20deg)',
            borderRadius: s(4, 0.9)
          }}
        >
          REVOKED
        </div>
      </div>
    ) : null;

  // Sleek Digital Verification Credential Strip (replaces decorative barcode lines with real card metadata)
  const renderCredentialStrip = () => (
    <div
      style={{
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: s(5, 1.05),
        backgroundColor: 'rgba(248, 250, 252, 0.96)',
        border: '1px solid #cbd5e1',
        borderLeft: `${s(2.8, 0.6)} solid ${palette.accent}`,
        borderRadius: s(4.5, 0.95),
        padding: `${s(3.8, 0.8)} ${s(5.5, 1.2)}`
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: s(5, 1.1), minWidth: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span
            style={{
              fontSize: s(4.7, 1.02),
              fontWeight: 800,
              color: '#64748b',
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              lineHeight: 1.05
            }}
          >
            Verified ID
          </span>
          <span
            style={{
              fontSize: s(6.6, 1.42),
              fontWeight: 900,
              fontFamily: 'monospace',
              color: '#0f172a',
              letterSpacing: '0.04em',
              lineHeight: 1.15,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {card.cardCode}
          </span>
        </div>

        <span
          aria-hidden="true"
          style={{
            width: '1px',
            height: s(14, 3),
            backgroundColor: '#cbd5e1',
            flexShrink: 0
          }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
          <span
            style={{
              fontSize: s(4.7, 1.02),
              fontWeight: 800,
              color: '#64748b',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              lineHeight: 1.05
            }}
          >
            Issue
          </span>
          <span
            style={{
              fontSize: s(6.6, 1.42),
              fontWeight: 900,
              fontFamily: 'monospace',
              color: palette.accent,
              lineHeight: 1.15
            }}
          >
            {versionLabel}
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: s(3, 0.65),
          backgroundColor: '#0f172a',
          color: '#f8fafc',
          borderRadius: s(3.5, 0.75),
          padding: `${s(2.8, 0.6)} ${s(4.8, 1.05)}`,
          flexShrink: 0
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: s(3.5, 0.75),
            height: s(3.5, 0.75),
            borderRadius: '50%',
            backgroundColor: card.isRevoked ? '#f43f5e' : palette.stripe,
            display: 'inline-block',
            flexShrink: 0
          }}
        />
        <span
          style={{
            fontSize: s(5.6, 1.2),
            fontWeight: 700,
            fontFamily: 'monospace',
            letterSpacing: '0.06em',
            lineHeight: 1,
            whiteSpace: 'nowrap'
          }}
        >
          SIG · {sigFingerprint}
        </span>
      </div>
    </div>
  );

  // Renders uploaded Principal Signature cleanly above the signature line (with multiply blend for white-paper scans)
  const renderPrincipalSignatureLine = (emptyHeightPx: number, emptyHeightMm: number, imgHeightPx: number, imgHeightMm: number) => {
    const hasSig = Boolean(school?.principalSignature && !sigFailed);
    return (
      <div
        style={{
          height: hasSig ? s(imgHeightPx, imgHeightMm) : s(emptyHeightPx, emptyHeightMm),
          borderBottom: '1px solid #0f172a',
          marginBottom: s(2, 0.4),
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          overflow: 'visible',
          position: 'relative'
        }}
      >
        {hasSig && (
          <img
            src={school!.principalSignature}
            alt="Principal Signature"
            referrerPolicy="no-referrer"
            onError={() => setSigFailed(true)}
            style={{
              maxHeight: s(imgHeightPx + 4, imgHeightMm + 0.85),
              maxWidth: '94%',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              objectPosition: 'center bottom',
              display: 'block',
              mixBlendMode: 'multiply',
              filter: 'contrast(1.12)',
              marginBottom: s(-1.5, -0.32),
              pointerEvents: 'none'
            }}
          />
        )}
      </div>
    );
  };

  // =========================================================================
  // LANDSCAPE LAYOUT (85.6mm x 54mm)
  // =========================================================================
  if (isLandscape) {
    if (side === 'back') {
      const schoolMotto = school?.motto || 'Inspiring Minds. Shaping Futures.';
      return (
        <div id={id} className="cr80-card cr80-card-landscape" style={cardStyle}>
          {renderWatermark()}
          {renderRevokedOverlay()}

          {/* Branded Header Band */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              background: palette.headerBg,
              color: '#ffffff',
              padding: `${s(6, 1.3)} ${s(12, 2.6)}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: s(8, 1.7),
              borderBottom: `${s(2, 0.45)} solid ${palette.stripe}`
            }}
          >
            <div style={securityHeaderOverlay} />
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: s(7, 1.5), minWidth: 0 }}>
              <div
                style={{
                  boxSizing: 'border-box',
                  width: s(24, 5.2),
                  height: s(24, 5.2),
                  borderRadius: s(5, 1.1),
                  backgroundColor: '#ffffff',
                  padding: s(1.5, 0.32),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  overflow: 'hidden'
                }}
              >
                <img src={schoolLogo} alt="Logo" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain', objectPosition: 'center' }} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: s(9.5, 2.05), fontWeight: 900, letterSpacing: '0.04em', textTransform: 'uppercase', lineHeight: 1.08, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {schoolName}
                </div>
                <div style={{ fontSize: s(6.2, 1.32), color: '#e2e8f0', fontStyle: 'italic', marginTop: s(1, 0.22), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {schoolMotto}
                </div>
              </div>
            </div>
            <div style={{ position: 'relative', textAlign: 'right', flexShrink: 0 }}>
              <div style={{ fontSize: s(6.5, 1.4), fontWeight: 700, color: '#ffffff', opacity: 0.95 }}>
                {displayDomain}
              </div>
              {school?.regNumber && (
                <div style={{ fontSize: s(5.8, 1.24), color: '#cbd5e1', marginTop: s(0.8, 0.16) }}>
                  Reg #: {school.regNumber}
                </div>
              )}
            </div>
          </div>

          {/* Sleek Magnetic Security Strip */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              backgroundColor: '#0f172a',
              color: '#94a3b8',
              padding: `${s(3, 0.62)} ${s(12, 2.6)}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: s(5.5, 1.18),
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase'
            }}
          >
            <span>Official Campus Pass · Non-Transferable</span>
            <span style={{ color: palette.stripe, fontFamily: 'monospace' }}>Session {card.batchName} · {versionLabel}</span>
          </div>

          {/* Engaging 2-Column Body */}
          <div style={{ flex: 1, padding: `${s(8, 1.7)} ${s(12, 2.6)} ${s(7, 1.45)}`, display: 'flex', gap: s(11, 2.4), position: 'relative', zIndex: 1 }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: s(5, 1.05), minWidth: 0 }}>
              {/* Emergency & Blood Group Callout */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'stretch',
                  gap: s(6, 1.3)
                }}
              >
                <div
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(248, 250, 252, 0.96)',
                    border: '1px solid #cbd5e1',
                    borderLeft: `${s(3, 0.65)} solid ${palette.accent}`,
                    borderRadius: s(5, 1.1),
                    padding: `${s(4, 0.85)} ${s(7, 1.5)}`
                  }}
                >
                  <div style={{ fontSize: s(5.6, 1.2), fontWeight: 800, color: palette.accent, letterSpacing: '0.09em', textTransform: 'uppercase' }}>
                    Emergency Helpline
                  </div>
                  <div style={{ fontSize: s(9.2, 2), fontWeight: 900, color: '#0f172a', fontFamily: 'monospace', marginTop: s(1, 0.22) }}>
                    {card.emergencyContact || school?.contactNumber || '—'}
                  </div>
                </div>
                {card.bloodGroup && (
                  <div
                    style={{
                      minWidth: s(48, 10.4),
                      backgroundColor: '#fff1f2',
                      border: '1px solid #fecdd3',
                      borderRadius: s(5, 1.1),
                      padding: `${s(4, 0.85)} ${s(6, 1.3)}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <div style={{ fontSize: s(5.2, 1.1), fontWeight: 800, color: '#e11d48', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                      Blood
                    </div>
                    <div style={{ fontSize: s(10, 2.15), fontWeight: 900, color: '#be123c', lineHeight: 1.05 }}>
                      {card.bloodGroup}
                    </div>
                  </div>
                )}
              </div>

              {/* Campus Guidelines + Return Address */}
              <div
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid #e2e8f0',
                  borderRadius: s(6, 1.3),
                  padding: `${s(5, 1.05)} ${s(7, 1.5)}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: s(2.5, 0.54)
                }}
              >
                <div style={{ fontSize: s(6.2, 1.32), fontWeight: 800, color: palette.accent, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  Card Guidelines & Return Notice
                </div>
                <div style={{ fontSize: s(6.4, 1.38), color: '#334155', lineHeight: 1.32 }}>
                  <div><strong style={{ color: '#0f172a' }}>1.</strong> Display visibly during school hours & campus entry.</div>
                  <div><strong style={{ color: '#0f172a' }}>2.</strong> Property of {schoolName} — strictly non-transferable.</div>
                  <div><strong style={{ color: '#0f172a' }}>3.</strong> If found, kindly return to: <strong>{school?.address || 'School Admin Office'}</strong>{school?.contactNumber ? ` (${school.contactNumber})` : ''}.</div>
                </div>
              </div>

              {/* Digital Verification Credential Strip */}
              <div style={{ paddingTop: s(1.5, 0.32) }}>{renderCredentialStrip()}</div>
            </div>

            {/* Right QR Verification & Principal Signature Dock */}
            <div
              style={{
                width: s(108, 23.4),
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderLeft: '1px dashed #cbd5e1',
                paddingLeft: s(10, 2.2),
                flexShrink: 0
              }}
            >
              <div
                style={{
                  width: '100%',
                  backgroundColor: palette.accentLight,
                  border: `1.5px solid ${palette.accent}40`,
                  borderRadius: s(7, 1.5),
                  padding: `${s(4.5, 0.95)} ${s(4, 0.85)}`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: s(2.5, 0.52)
                }}
              >
                <div style={{ fontSize: s(5.6, 1.2), fontWeight: 900, color: palette.accent, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  Live Verify QR
                </div>
                {qrUrl && (
                  <img
                    src={qrUrl}
                    alt="Verify QR"
                    style={{ width: s(64, 13.8), height: s(64, 13.8), backgroundColor: '#ffffff', padding: s(1.5, 0.3), borderRadius: s(4, 0.85), border: '1px solid #cbd5e1', imageRendering: 'pixelated' }}
                  />
                )}
                <div style={{ fontSize: s(5.4, 1.15), color: '#475569', textAlign: 'center', fontWeight: 600 }}>
                  Scan for instant status
                </div>
              </div>

              <div style={{ textAlign: 'center', width: '100%' }}>
                {renderPrincipalSignatureLine(10, 2.2, 22, 4.7)}
                <div style={{ fontSize: s(6.3, 1.36), fontWeight: 800, color: '#0f172a' }}>
                  Principal Signature
                </div>
                {school?.principalName && (
                  <div style={{ fontSize: s(5.6, 1.2), color: '#64748b' }}>{school.principalName}</div>
                )}
              </div>
            </div>
          </div>

          <div style={{ height: s(4.5, 1), background: palette.headerBg }} />
        </div>
      );
    }

    // LANDSCAPE FRONT
    return (
      <div id={id} className="cr80-card cr80-card-landscape" style={cardStyle}>
        {renderWatermark()}
        {renderRevokedOverlay()}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            background: palette.headerBg,
            color: '#ffffff',
            padding: `${s(7, 1.5)} ${s(12, 2.6)}`,
            display: 'flex',
            alignItems: 'center',
            gap: s(9, 2),
            borderBottom: `${s(2.5, 0.55)} solid ${palette.stripe}`
          }}
        >
          <div style={securityHeaderOverlay} />
          <div style={{ position: 'relative', boxSizing: 'border-box', width: s(32, 7), height: s(32, 7), borderRadius: s(7, 1.5), backgroundColor: '#ffffff', padding: s(2, 0.4), flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <img src={schoolLogo} alt="Logo" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain', objectPosition: 'center' }} />
          </div>
          <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: s(11.5, 2.45), fontWeight: 900, letterSpacing: '0.02em', textTransform: 'uppercase', lineHeight: 1.1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {schoolName}
            </div>
            <div style={{ fontSize: s(7, 1.5), fontWeight: 700, letterSpacing: '0.12em', color: '#e2e8f0', marginTop: s(1.5, 0.35) }}>
              {roleTitle} · {card.batchName}
            </div>
          </div>
          <div style={{ position: 'relative', fontSize: s(7, 1.5), fontFamily: 'monospace', fontWeight: 700, color: '#ffffff', opacity: 0.9 }}>
            {versionLabel}
          </div>
        </div>

        <div style={{ flex: 1, padding: `${s(9, 2)} ${s(12, 2.6)}`, display: 'flex', alignItems: 'center', gap: s(11, 2.4), position: 'relative', zIndex: 1 }}>
          {/* Photo */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: s(4, 0.9), flexShrink: 0, position: 'relative', zIndex: 1 }}>
            <div
              style={{
                width: s(76, 16.5),
                height: s(88, 19),
                borderRadius: s(10, 2.2),
                border: `${s(2, 0.45)} solid ${palette.accent}45`,
                backgroundColor: palette.accentLight,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {card.photo && !imgFailed ? (
                <img src={card.photo} alt={card.fullName} referrerPolicy="no-referrer" onError={() => setImgFailed(true)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: s(22, 4.8), fontWeight: 900, color: palette.accent }}>{getInitials(card.fullName)}</span>
              )}
            </div>
            <div style={{ fontSize: s(6.5, 1.4), fontWeight: 800, color: card.isRevoked ? '#be123c' : card.isActive ? '#047857' : '#b45309', textTransform: 'uppercase' }}>
              {card.isRevoked ? '● Revoked' : card.isActive ? '● Active' : `● ${card.status}`}
            </div>
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: s(3.5, 0.78), position: 'relative', zIndex: 1 }}>
            <div>
              <div style={{ fontSize: s(13, 2.8), fontWeight: 900, color: '#0f172a', lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {card.fullName}
              </div>
              <div style={{ fontSize: s(8.2, 1.78), fontWeight: 800, color: palette.accent, textTransform: 'uppercase', letterSpacing: '0.04em', marginTop: s(1, 0.2) }}>
                {card.cardType === 'student' ? classLine : (card.designation || card.roleLabel)}
              </div>
            </div>

            <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: s(6, 1.3), padding: `${s(4.5, 0.95)} ${s(7, 1.5)}`, fontSize: s(7.3, 1.58), display: 'flex', flexDirection: 'column', gap: s(2.2, 0.48) }}>
              {card.cardType === 'student' ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}><span style={{ color: '#64748b' }}>Roll No</span><strong style={{ color: '#0f172a' }}>{card.rollNumber || '—'}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}><span style={{ color: '#64748b' }}>Batch</span><strong style={{ color: palette.accent }}>{card.batchName}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}><span style={{ color: '#64748b' }}>Date of Birth</span><strong style={{ color: '#0f172a' }}>{dobDisplay}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}><span style={{ color: '#64748b' }}>CNIC</span><strong style={{ fontFamily: 'monospace', fontSize: s(6.8, 1.46), color: '#0f172a' }}>{cnicDisplay}</strong></div>
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}><span style={{ color: '#64748b' }}>ID Code</span><strong style={{ fontFamily: 'monospace', color: '#0f172a' }}>{card.cardCode}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}><span style={{ color: '#64748b' }}>Dept</span><strong style={{ color: '#0f172a' }}>{card.department || 'Campus'}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}><span style={{ color: '#64748b' }}>Date of Birth</span><strong style={{ color: '#0f172a' }}>{dobDisplay}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}><span style={{ color: '#64748b' }}>CNIC</span><strong style={{ fontFamily: 'monospace', fontSize: s(6.8, 1.46), color: '#0f172a' }}>{cnicDisplay}</strong></div>
                </>
              )}
            </div>
          </div>

          {/* QR */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: s(3, 0.6), flexShrink: 0, position: 'relative', zIndex: 1 }}>
            <div style={{ padding: s(2.5, 0.55), backgroundColor: '#ffffff', border: `1.5px solid ${palette.accent}40`, borderRadius: s(6, 1.3), width: s(74, 16), height: s(74, 16), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {qrUrl ? (
                <img src={qrUrl} alt="QR Verify" style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }} />
              ) : (
                <span style={{ fontSize: s(7, 1.5), color: '#64748b' }}>QR...</span>
              )}
            </div>
            <div style={{ fontSize: s(6.2, 1.32), fontWeight: 800, color: palette.accent, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Scan to Verify
            </div>
            <div style={{ fontSize: s(6.2, 1.32), fontFamily: 'monospace', color: '#475569' }}>
              {card.cardCode}
            </div>
          </div>
        </div>

        <div style={{ height: s(5, 1.1), background: palette.headerBg }} />
      </div>
    );
  }

  // =========================================================================
  // PORTRAIT LAYOUT (54mm x 85.6mm)
  // =========================================================================
  if (side === 'back') {
    const schoolMotto = school?.motto || 'Inspiring Minds. Shaping Futures.';
    return (
      <div id={id} className="cr80-card cr80-card-portrait" style={cardStyle}>
        {renderWatermark()}
        {renderRevokedOverlay()}

        {/* Branded Crest Header */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            background: palette.headerBg,
            color: '#ffffff',
            padding: `${s(8, 1.75)} ${s(11, 2.4)} ${s(7, 1.5)}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: s(3, 0.65),
            textAlign: 'center',
            borderBottom: `${s(2.5, 0.55)} solid ${palette.stripe}`
          }}
        >
          <div style={securityHeaderOverlay} />
          <div
            style={{
              position: 'relative',
              boxSizing: 'border-box',
              width: s(28, 6.1),
              height: s(28, 6.1),
              borderRadius: s(6, 1.3),
              backgroundColor: '#ffffff',
              padding: s(2, 0.42),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              boxShadow: '0 2px 6px rgba(0,0,0,0.22)'
            }}
          >
            <img src={schoolLogo} alt="School Logo" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain', objectPosition: 'center' }} />
          </div>
          <div style={{ position: 'relative', fontSize: s(9.8, 2.12), fontWeight: 900, letterSpacing: '0.05em', textTransform: 'uppercase', lineHeight: 1.1 }}>
            {schoolName}
          </div>
          <div style={{ position: 'relative', fontSize: s(6.5, 1.4), color: '#e2e8f0', fontStyle: 'italic' }}>
            {schoolMotto}
          </div>
        </div>

        {/* Sleek Magnetic Security Strip */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            backgroundColor: '#0f172a',
            color: '#cbd5e1',
            padding: `${s(3, 0.65)} ${s(10, 2.2)}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: s(5.6, 1.2),
            fontWeight: 800,
            letterSpacing: '0.1em',
            textTransform: 'uppercase'
          }}
        >
          <span>Official Verified Pass</span>
          <span style={{ color: palette.stripe, fontFamily: 'monospace' }}>{versionLabel}</span>
        </div>

        {/* Engaging Main Body */}
        <div
          style={{
            flex: 1,
            padding: `${s(8, 1.75)} ${s(11, 2.4)} ${s(7, 1.5)}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: s(6, 1.28),
            position: 'relative',
            zIndex: 1
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: s(6, 1.28) }}>
            {/* Emergency & Blood Group Split Callout */}
            <div style={{ display: 'flex', alignItems: 'stretch', gap: s(5.5, 1.2) }}>
              <div
                style={{
                  flex: 1,
                  backgroundColor: 'rgba(248, 250, 252, 0.96)',
                  border: '1px solid #cbd5e1',
                  borderLeft: `${s(3, 0.65)} solid ${palette.accent}`,
                  borderRadius: s(6, 1.3),
                  padding: `${s(4.5, 0.98)} ${s(7, 1.5)}`
                }}
              >
                <div style={{ fontSize: s(5.6, 1.2), fontWeight: 800, color: palette.accent, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Emergency Helpline
                </div>
                <div style={{ fontSize: s(9.2, 1.98), fontWeight: 900, color: '#0f172a', fontFamily: 'monospace', marginTop: s(1, 0.22) }}>
                  {card.emergencyContact || school?.contactNumber || '—'}
                </div>
              </div>
              {card.bloodGroup && (
                <div
                  style={{
                    minWidth: s(48, 10.4),
                    backgroundColor: '#fff1f2',
                    border: '1px solid #fecdd3',
                    borderRadius: s(6, 1.3),
                    padding: `${s(4, 0.85)} ${s(5, 1.1)}`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <div style={{ fontSize: s(5.2, 1.1), fontWeight: 800, color: '#e11d48', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Blood
                  </div>
                  <div style={{ fontSize: s(10, 2.15), fontWeight: 900, color: '#be123c', lineHeight: 1.05 }}>
                    {card.bloodGroup}
                  </div>
                </div>
              )}
            </div>

            {/* Numbered Campus Guidelines */}
            <div
              style={{
                backgroundColor: palette.accentLight,
                border: `1px solid ${palette.stripe}55`,
                borderRadius: s(7, 1.5),
                padding: `${s(6, 1.3)} ${s(8, 1.75)}`,
                display: 'flex',
                flexDirection: 'column',
                gap: s(3, 0.64)
              }}
            >
              <div style={{ fontSize: s(6.5, 1.4), fontWeight: 900, color: palette.accent, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Card Terms & Guidelines
              </div>
              <div style={{ fontSize: s(6.7, 1.44), color: '#334155', lineHeight: 1.32, display: 'flex', flexDirection: 'column', gap: s(1.8, 0.38) }}>
                <div><strong style={{ color: '#0f172a' }}>1.</strong> Must be worn visibly inside the campus.</div>
                <div><strong style={{ color: '#0f172a' }}>2.</strong> Non-transferable official identity document.</div>
                <div><strong style={{ color: '#0f172a' }}>3.</strong> If found, kindly return to school office.</div>
              </div>
            </div>

            {/* Return Address & Session Card */}
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.92)',
                border: '1px solid #e2e8f0',
                borderRadius: s(6, 1.3),
                padding: `${s(5.5, 1.2)} ${s(8, 1.75)}`,
                display: 'flex',
                flexDirection: 'column',
                gap: s(2.5, 0.54),
                fontSize: s(6.9, 1.48)
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dashed #e2e8f0', paddingBottom: s(2.5, 0.52) }}>
                <span style={{ color: '#64748b', fontWeight: 700, fontSize: s(6.2, 1.32), textTransform: 'uppercase' }}>Valid Session</span>
                <span style={{ color: palette.accent, fontWeight: 900 }}>{card.batchName}</span>
              </div>
              <div>
                <div style={{ color: '#64748b', fontWeight: 700, fontSize: s(6, 1.28), textTransform: 'uppercase' }}>Return Campus Address</div>
                <div style={{ color: '#0f172a', fontWeight: 600, fontSize: s(6.9, 1.48), lineHeight: 1.28, marginTop: s(1, 0.22) }}>
                  {school?.address || 'Supreme Public School Campus'}
                </div>
                {school?.contactNumber && (
                  <div style={{ color: '#475569', fontSize: s(6.5, 1.38), fontFamily: 'monospace', marginTop: s(1, 0.22) }}>
                    Tel: {school.contactNumber}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Verification Dock & Signature */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: s(5.5, 1.18) }}>
            <div
              style={{
                backgroundColor: 'rgba(248, 250, 252, 0.96)',
                border: '1px solid #cbd5e1',
                borderRadius: s(7, 1.5),
                padding: `${s(5, 1.05)} ${s(7, 1.5)}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: s(7, 1.5)
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: s(6.2, 1.34), fontWeight: 900, color: palette.accent, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  Scan to Verify Live
                </div>
                <div style={{ fontSize: s(6.2, 1.32), color: '#475569', lineHeight: 1.26, marginTop: s(1.5, 0.3) }}>
                  Check authenticity at
                  <div style={{ color: '#0f172a', fontWeight: 800, fontSize: s(6.1, 1.3) }}>{displayDomain}</div>
                </div>
              </div>
              {qrUrl && (
                <img
                  src={qrUrl}
                  alt="Verify QR"
                  style={{ width: s(42, 9.1), height: s(42, 9.1), backgroundColor: '#ffffff', padding: s(1.5, 0.3), border: '1px solid #cbd5e1', borderRadius: s(4.5, 0.95), imageRendering: 'pixelated', flexShrink: 0 }}
                />
              )}
            </div>

            {renderCredentialStrip()}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: s(4, 0.85), borderTop: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: s(6, 1.28), color: '#64748b' }}>
                {school?.regNumber ? `Reg #: ${school.regNumber}` : `Issue ${versionLabel}`}
              </div>
              <div style={{ textAlign: 'center', minWidth: s(92, 20) }}>
                {renderPrincipalSignatureLine(8, 1.75, 20, 4.3)}
                <div style={{ fontSize: s(6.6, 1.42), fontWeight: 800, color: '#0f172a' }}>
                  Principal Signature
                </div>
                {school?.principalName && (
                  <div style={{ fontSize: s(5.8, 1.24), color: '#64748b' }}>{school.principalName}</div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div style={{ height: s(5, 1.1), background: palette.headerBg }} />
      </div>
    );
  }

  // PORTRAIT FRONT
  return (
    <div id={id} className="cr80-card cr80-card-portrait" style={cardStyle}>
      {renderWatermark()}
      {renderRevokedOverlay()}
      {/* Header Band with Guilloché Security Pattern */}
      <div
        style={{
          background: palette.headerBg,
          color: '#ffffff',
          padding: `${s(9, 2)} ${s(10, 2.2)} ${s(26, 5.6)}`,
          display: 'flex',
          alignItems: 'center',
          gap: s(8, 1.8),
          position: 'relative',
          zIndex: 2,
          borderBottom: `${s(2.5, 0.55)} solid ${palette.stripe}`
        }}
      >
        <div style={securityHeaderOverlay} />
        <div
          style={{
            position: 'relative',
            boxSizing: 'border-box',
            width: s(32, 7.2),
            height: s(32, 7.2),
            borderRadius: s(7, 1.6),
            backgroundColor: '#ffffff',
            padding: s(2, 0.4),
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
          }}
        >
          <img src={schoolLogo} alt="School Logo" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain', objectPosition: 'center' }} />
        </div>
        <div style={{ position: 'relative', minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: s(10.5, 2.25),
              fontWeight: 900,
              lineHeight: 1.12,
              letterSpacing: '0.02em',
              textTransform: 'uppercase',
              color: '#ffffff',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {schoolName}
          </div>
          <div style={{ fontSize: s(7, 1.5), fontWeight: 700, letterSpacing: '0.11em', marginTop: s(2, 0.45), color: '#e2e8f0' }}>
            {roleTitle}
          </div>
        </div>
        <div
          style={{
            position: 'relative',
            fontSize: s(6.5, 1.4),
            fontFamily: 'monospace',
            fontWeight: 800,
            color: '#ffffff',
            opacity: 0.85,
            alignSelf: 'flex-start'
          }}
        >
          {versionLabel}
        </div>
      </div>

      {/* Overlapping Photo */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginTop: s(-22, -4.8),
          position: 'relative',
          zIndex: 2,
          padding: `0 ${s(10, 2.2)}`
        }}
      >
        <div
          style={{
            width: s(76, 16.8),
            height: s(76, 16.8),
            borderRadius: s(12, 2.6),
            border: `${s(3, 0.65)} solid #ffffff`,
            backgroundColor: palette.accentLight,
            boxShadow: '0 6px 14px rgba(15, 23, 42, 0.22)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {card.photo && !imgFailed ? (
            <img src={card.photo} alt={card.fullName} referrerPolicy="no-referrer" onError={() => setImgFailed(true)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span style={{ fontSize: s(24, 5.2), fontWeight: 900, color: palette.accent }}>{getInitials(card.fullName)}</span>
          )}
        </div>

        <div style={{ textAlign: 'center', marginTop: s(6, 1.3), width: '100%' }}>
          <div style={{ fontSize: s(12.5, 2.7), fontWeight: 900, color: '#0f172a', lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {card.fullName}
          </div>
          <div style={{ fontSize: s(8.5, 1.85), fontWeight: 800, color: palette.accent, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: s(2, 0.4), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {card.cardType === 'student' ? classLine : (card.designation || card.roleLabel)}
          </div>
        </div>
      </div>

      {/* Structured Data Box */}
      <div
        style={{
          margin: `${s(6, 1.3)} ${s(12, 2.6)} 0`,
          padding: `${s(5, 1.1)} ${s(8, 1.8)}`,
          backgroundColor: 'rgba(248, 250, 252, 0.92)',
          border: '1px solid #e2e8f0',
          borderRadius: s(8, 1.8),
          display: 'flex',
          flexDirection: 'column',
          gap: s(2.8, 0.62),
          fontSize: s(7.9, 1.7),
          position: 'relative',
          zIndex: 1
        }}
      >
        {card.cardType === 'student' ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Roll No</span>
              <span style={{ color: '#0f172a', fontWeight: 800 }}>{card.rollNumber || '—'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Class</span>
              <span style={{ color: '#0f172a', fontWeight: 700, textAlign: 'right' }}>{classLine}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Batch</span>
              <span style={{ color: palette.accent, fontWeight: 800 }}>{card.batchName}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Date of Birth</span>
              <span style={{ color: '#0f172a', fontWeight: 800 }}>{dobDisplay}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>CNIC / B-Form</span>
              <span style={{ color: '#0f172a', fontWeight: 800, fontFamily: 'monospace', fontSize: s(7.3, 1.56) }}>{cnicDisplay}</span>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>ID Code</span>
              <span style={{ color: '#0f172a', fontWeight: 800, fontFamily: 'monospace' }}>{card.cardCode}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Department</span>
              <span style={{ color: '#0f172a', fontWeight: 700, textAlign: 'right' }}>{card.department || 'Campus'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Session</span>
              <span style={{ color: palette.accent, fontWeight: 800 }}>{card.batchName}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Date of Birth</span>
              <span style={{ color: '#0f172a', fontWeight: 800 }}>{dobDisplay}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: s(4, 0.8) }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>CNIC</span>
              <span style={{ color: '#0f172a', fontWeight: 800, fontFamily: 'monospace', fontSize: s(7.3, 1.56) }}>{cnicDisplay}</span>
            </div>
          </>
        )}
      </div>

      {/* Real Scannable QR Verification Footer */}
      <div
        style={{
          marginTop: 'auto',
          padding: `${s(7, 1.4)} ${s(12, 2.6)} ${s(8, 1.7)}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: s(8, 1.8),
          position: 'relative',
          zIndex: 1
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: s(2.5, 0.55), minWidth: 0 }}>
          <div style={{ fontSize: s(7.4, 1.58), fontWeight: 800, color: palette.accent, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
            Scan to Verify
          </div>
          <div style={{ fontSize: s(7.5, 1.62), fontWeight: 700, fontFamily: 'monospace', color: '#0f172a' }}>
            {card.cardCode}
          </div>
          <div style={{ fontSize: s(6.5, 1.4), color: '#64748b', lineHeight: 1.22 }}>
            {displayDomain}
          </div>
          <div
            style={{
              fontSize: s(6.8, 1.45),
              fontWeight: 800,
              color: card.isRevoked ? '#be123c' : card.isActive ? '#047857' : '#b45309',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}
          >
            {card.isRevoked ? '● Revoked' : card.isActive ? '● Active' : `● ${card.status}`}
          </div>
        </div>

        <div
          style={{
            padding: s(2.5, 0.55),
            backgroundColor: '#ffffff',
            border: `1.5px solid ${palette.accent}40`,
            borderRadius: s(6, 1.3),
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: s(72, 16.5),
            height: s(72, 16.5)
          }}
        >
          {qrUrl ? (
            <img src={qrUrl} alt={`QR Code for ${card.fullName}`} style={{ width: '100%', height: '100%', display: 'block', imageRendering: 'pixelated' }} />
          ) : (
            <div style={{ fontSize: s(7, 1.5), color: '#64748b', textAlign: 'center' }}>QR...</div>
          )}
        </div>
      </div>

      <div style={{ height: s(6, 1.3), background: palette.headerBg }} />
    </div>
  );
};

export const SchoolIdCard = React.memo(SchoolIdCardInner);
