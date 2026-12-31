import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Download,
  Share2,
  PlusSquare,
  MoreVertical,
  CheckCircle2,
  X,
  Sparkles,
  ExternalLink,
  Laptop,
  Check,
  QrCode
} from 'lucide-react';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({ isOpen, onClose }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [activeTab, setActiveTab] = useState<'auto' | 'android' | 'ios'>('auto');

  useEffect(() => {
    // Check if running as standalone app already
    const isStandaloneApp = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
    setIsStandalone(isStandaloneApp);

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(iosDevice);
    if (iosDevice) {
      setActiveTab('ios');
    } else {
      setActiveTab('auto');
    }

    // Listen for Chrome / Android beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      // Fallback instruction trigger
      alert("Click on your browser's menu (3 dots or share button) and select 'Add to Home Screen' or 'Install App'.");
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-purple-500/30 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl shadow-purple-950/50 relative overflow-hidden backdrop-blur-xl max-h-[90vh] flex flex-col my-auto">
        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-purple-500 to-indigo-500" />

        {/* Close Button */}
        <button
          id="pwa-install-modal-close-btn"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3.5 pr-8 shrink-0 pb-3 border-b border-white/10">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-indigo-500/20 text-purple-300 border border-purple-500/30 shadow-inner shrink-0">
            <Smartphone className="w-6 h-6 text-emerald-400 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">Install SPS Mobile App</h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-[11px] uppercase tracking-wider">
                Mobile Shortcut
              </span>
            </div>
            <p className="text-xs text-slate-400">Supreme Public School ERP & Portal Home Screen App</p>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar py-4 space-y-4 text-xs">
          {/* Status Badge */}
          {isStandalone || isInstalled ? (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-3 text-emerald-300">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <p className="font-bold text-sm text-emerald-200">App Successfully Installed!</p>
                <p className="text-xs text-emerald-300/80">You are accessing the portal via mobile app mode or home screen shortcut.</p>
              </div>
            </div>
          ) : (
            <>
              {/* Feature Highlights */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-2xl bg-slate-950/80 border border-white/10 flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <p className="font-bold text-slate-200 text-[11px]">Instant Access</p>
                    <p className="text-[11px] text-slate-400">1-Tap from Home Screen</p>
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-950/80 border border-white/10 flex items-center gap-2.5">
                  <Smartphone className="w-4 h-4 text-purple-400 shrink-0" />
                  <div>
                    <p className="font-bold text-slate-200 text-[11px]">Fullscreen Mode</p>
                    <p className="text-[11px] text-slate-400">App-like experience</p>
                  </div>
                </div>
              </div>

              {/* Direct One-Click Install Button (if deferredPrompt available) */}
              {deferredPrompt && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border border-purple-500/40 text-center space-y-3">
                  <p className="font-bold text-sm text-purple-200">Ready for 1-Click Direct Installation!</p>
                  <button
                    id="pwa-direct-install-now-btn"
                    onClick={handleInstallClick}
                    className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-600 to-indigo-600 hover:from-emerald-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Download className="w-4 h-4 text-amber-300" />
                    <span>Install App on Mobile / PC Now</span>
                  </button>
                </div>
              )}

              {/* Operating System Guide Tabs */}
              <div className="space-y-3">
                <div className="flex rounded-xl bg-slate-950 p-1 border border-white/10 text-xs font-semibold">
                  <button
                    onClick={() => setActiveTab('android')}
                    className={`flex-1 py-1.5 rounded-lg transition-all ${activeTab === 'android' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                  >
                    Android / Chrome
                  </button>
                  <button
                    onClick={() => setActiveTab('ios')}
                    className={`flex-1 py-1.5 rounded-lg transition-all ${activeTab === 'ios' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                  >
                    iPhone / iOS Safari
                  </button>
                </div>

                {/* Android Steps */}
                {activeTab === 'android' && (
                  <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-950/90 border border-white/10">
                    <p className="font-bold text-purple-300 flex items-center gap-2">
                      <MoreVertical className="w-4 h-4 text-amber-400" />
                      How to add on Android (Chrome / Edge):
                    </p>
                    <ol className="space-y-2 text-slate-300 pl-2">
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">1</span>
                        <span>Open browser menu by tapping the <strong>3 dots (⋮)</strong> in top-right corner.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">2</span>
                        <span>Tap <strong>"Add to Home screen"</strong> or <strong>"Install app"</strong>.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">3</span>
                        <span>Tap <strong>"Add"</strong> — SPS icon will instantly appear on your phone home screen!</span>
                      </li>
                    </ol>
                  </div>
                )}

                {/* iOS Steps */}
                {activeTab === 'ios' && (
                  <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-950/90 border border-white/10">
                    <p className="font-bold text-purple-300 flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-emerald-400" />
                      How to add on iPhone / iPad (Safari):
                    </p>
                    <ol className="space-y-2 text-slate-300 pl-2">
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">1</span>
                        <span>Tap the <strong>Share button</strong> <Share2 className="w-3.5 h-3.5 inline text-emerald-400" /> at the bottom of Safari screen.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">2</span>
                        <span>Scroll down and tap <strong className="text-amber-300">"Add to Home Screen"</strong> <PlusSquare className="w-3.5 h-3.5 inline text-amber-300" />.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">3</span>
                        <span>Tap <strong>"Add"</strong> in top right corner. Done!</span>
                      </li>
                    </ol>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-400">Supreme Public School Official Web App</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold text-xs transition-colors"
          >
            Got It, Close
          </button>
        </div>
      </div>
    </div>
  );
};
