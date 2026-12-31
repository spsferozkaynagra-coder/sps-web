import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  X,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Loader2,
  QrCode
} from 'lucide-react';
import { api } from '../../services/api';
import { OFFICIAL_SCHOOL_DOMAIN, sanitizeVerifyOrigin } from './SchoolIdCard';

interface QrScannerModalProps {
  onClose: () => void;
  onScanComplete?: () => void;
  verifyBaseUrl?: string;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({ onClose, onScanComplete, verifyBaseUrl }) => {
  const activeOrigin = sanitizeVerifyOrigin(verifyBaseUrl || OFFICIAL_SCHOOL_DOMAIN);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [detectorSupported, setDetectorSupported] = useState(true);
  const [manualInput, setManualInput] = useState('');
  const [redirectOnScan, setRedirectOnScan] = useState(false);
  const [scannedVerifyUrl, setScannedVerifyUrl] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.verifyPublicCard>> | null>(null);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window;
    setDetectorSupported(supported);
    return () => stopCamera();
  }, []);

  const parseAndVerify = async (rawValue: string) => {
    const trimmed = rawValue.trim();
    if (!trimmed) return;
    let card = '';
    let sig = '';
    let v: string | undefined;

    try {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `${activeOrigin}/${trimmed.replace(/^\//, '')}`);
      const pathMatch = url.pathname.match(/^\/verify\/(student|teacher|staff|principal)\/([^/]+)\/([a-f0-9]{32})(?:\/v(\d+))?\/?$/i);
      if (pathMatch) {
        card = `${pathMatch[1].toLowerCase()}:${decodeURIComponent(pathMatch[2])}`;
        sig = pathMatch[3].toLowerCase();
        v = pathMatch[4] || undefined;
      } else {
        card = url.searchParams.get('verify_card') || url.searchParams.get('card') || '';
        sig = url.searchParams.get('sig') || '';
        v = url.searchParams.get('v') || undefined;
      }
    } catch {
      const params = new URLSearchParams(trimmed.replace(/^\?/, ''));
      card = params.get('verify_card') || params.get('card') || '';
      sig = params.get('sig') || '';
      v = params.get('v') || undefined;
    }

    if (!card || !sig) {
      setScannedVerifyUrl('');
      setResult({
        valid: false,
        reason: 'INVALID_FORMAT',
        message: 'Could not find a valid signed verification link in that QR code.'
      });
      return;
    }

    const [cType, ...rest] = card.split(':');
    const cId = rest.join(':');
    const vSuffix = v && Number(v) > 1 ? `/v${Math.floor(Number(v))}` : '';
    const targetUrl = `${activeOrigin}/verify/${encodeURIComponent(cType)}/${encodeURIComponent(cId)}/${encodeURIComponent(sig)}${vSuffix}`;
    setScannedVerifyUrl(targetUrl);

    if (redirectOnScan && typeof window !== 'undefined') {
      window.location.assign(targetUrl);
      return;
    }

    setVerifying(true);
    try {
      const res = await api.verifyPublicCard(card, sig, v);
      setResult(res);
      onScanComplete?.();
    } catch {
      setResult({
        valid: false,
        reason: 'NETWORK_ERROR',
        message: 'Verification request failed. Please check your connection.'
      });
    } finally {
      setVerifying(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setResult(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Paste the scanned link below instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      if ('BarcodeDetector' in window) {
        const DetectorClass = (window as any).BarcodeDetector;
        const detector = new DetectorClass({ formats: ['qr_code'] });

        const tick = async () => {
          if (!videoRef.current || !streamRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes && codes.length > 0 && codes[0].rawValue) {
              stopCamera();
              void parseAndVerify(codes[0].rawValue);
              return;
            }
          } catch {
            // Continue scanning next frame
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDetectorSupported(false);
      }
    } catch {
      setCameraError('Camera permission denied or unavailable. You can paste a scanned QR verification URL below.');
    }
  };

  const isActiveValid = Boolean(result?.valid && result?.isActive && !result?.isRevoked && !result?.isSuperseded);
  const isRevoked = Boolean(result?.isRevoked);
  const isSuperseded = Boolean(result?.isSuperseded);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      onClick={() => {
        stopCamera();
        onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-slate-900 border border-white/10 shadow-2xl p-6 space-y-5 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Live Gate QR Card Scanner</h3>
              <p className="text-xs text-slate-400">Scan a printed ID card or paste its verification link.</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Preview */}
        <div className="rounded-xl bg-slate-950 border border-white/10 overflow-hidden relative aspect-video flex items-center justify-center">
          <video
            ref={videoRef}
            muted
            playsInline
            className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
          />
          {cameraActive && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-40 h-40 border-2 border-emerald-400/80 rounded-2xl shadow-[0_0_0_999px_rgba(2,6,23,0.45)]" />
            </div>
          )}
          {!cameraActive && (
            <div className="text-center p-6 space-y-3">
              <Camera className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">
                {detectorSupported
                  ? 'Point the camera at any School ID Card QR code to verify immediately.'
                  : 'This browser does not support automatic QR frame detection. Paste the scanned link below.'}
              </p>
              <button
                onClick={startCamera}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Start Camera Scanner</span>
              </button>
            </div>
          )}
          {cameraActive && (
            <button
              onClick={stopCamera}
              className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-white/20 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <CameraOff className="w-3.5 h-3.5" />
              <span>Stop</span>
            </button>
          )}
        </div>

        {cameraError && (
          <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
            {cameraError}
          </div>
        )}

        {/* Manual Paste Fallback */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void parseAndVerify(manualInput);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder={`Or paste QR link (${activeOrigin}/verify/...)`}
            className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={verifying || !manualInput.trim()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Check'}
          </button>
        </form>

        <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300 bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 cursor-pointer">
          <span>
            Auto-redirect to <code className="text-emerald-400 font-mono">{activeOrigin}</code> after scan
          </span>
          <input
            type="checkbox"
            checked={redirectOnScan}
            onChange={(e) => setRedirectOnScan(e.target.checked)}
            className="accent-emerald-500 w-4 h-4"
          />
        </label>

        {/* Live Result Card */}
        {verifying && (
          <div className="p-4 rounded-xl bg-slate-950/70 border border-white/10 flex items-center gap-3 text-xs text-slate-300">
            <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
            <span>Verifying card signature with school registry...</span>
          </div>
        )}

        {!verifying && result && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-2 ${
              isActiveValid
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : isRevoked || !result.valid
                ? 'bg-rose-500/10 border-rose-500/30'
                : 'bg-amber-500/10 border-amber-500/30'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {isActiveValid ? (
                <>
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span className="text-emerald-300">Verified Authentic Member</span>
                </>
              ) : isRevoked ? (
                <>
                  <ShieldAlert className="w-5 h-5 text-rose-400" />
                  <span className="text-rose-300">REVOKED / LOST CARD — DO NOT ACCEPT</span>
                </>
              ) : isSuperseded ? (
                <>
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <span className="text-amber-300">OLD CARD REPLACED (v{result.cardVersion} → v{result.currentVersion})</span>
                </>
              ) : !result.valid ? (
                <>
                  <ShieldAlert className="w-5 h-5 text-rose-400" />
                  <span className="text-rose-300">Invalid / Forged QR Code</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <span className="text-amber-300">Inactive Status ({result.status})</span>
                </>
              )}
            </div>

            {result.fullName && (
              <div className="text-slate-200 flex items-center justify-between gap-2 pt-1">
                <span>
                  <strong className="text-white">{result.fullName}</strong> · {result.roleLabel}
                  {result.className ? ` · ${result.className}` : ''}
                </span>
                <span className="font-mono text-[11px] text-slate-300">{result.cardCode}</span>
              </div>
            )}
            {(result.revokedReason || result.message) && (
              <p className="text-slate-300 text-[11px] leading-relaxed">
                {result.revokedReason || result.message}
              </p>
            )}
            {scannedVerifyUrl && (
              <a
                href={scannedVerifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center justify-center w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors"
              >
                Open Verification Page ({activeOrigin.replace(/^https?:\/\//i, '')})
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
