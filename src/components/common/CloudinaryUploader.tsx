import React, { useState, useRef, useEffect } from 'react';
import { api } from '../../services/api';
import { CloudinaryUploadResult, CloudinaryConfig } from '../../types';
import {
  UploadCloud,
  Image as ImageIcon,
  CheckCircle2,
  X,
  RefreshCw,
  Camera,
  ExternalLink,
  Sparkles,
  Link,
  User,
  AlertCircle,
  Check
} from 'lucide-react';

interface CloudinaryUploaderProps {
  label?: string;
  folder?: string;
  currentUrl?: string;
  onUploadSuccess: (url: string, result: CloudinaryUploadResult) => void;
  aspectRatio?: 'square' | 'document' | 'banner' | 'auto';
  helperText?: string;
  allowCamera?: boolean;
  compact?: boolean;
  className?: string;
  category?: string;
}

// Preset fast student avatars for instant 1-click selection
const PRESET_AVATARS = [
  { label: 'Boy 1', url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80' },
  { label: 'Boy 2', url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=200&auto=format&fit=crop&q=80' },
  { label: 'Girl 1', url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80' },
  { label: 'Girl 2', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80' },
];

/**
 * Client-side ultra-fast image compressor using HTML5 Canvas
 * Resizes large smartphone camera photos (10-20MB) down to crisp ~250KB Web JPEGs
 */
const compressImage = (file: File, maxWidth = 1000, maxHeight = 1000, quality = 0.85): Promise<string> => {
  return new Promise((resolve, reject) => {
    // If it's a PDF or non-image, fallback to raw base64
    if (!file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(readerEvent.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => resolve(readerEvent.target?.result as string);
      img.src = readerEvent.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const CloudinaryUploader: React.FC<CloudinaryUploaderProps> = ({
  label = 'Upload Image (تصویر اپلوڈ کریں)',
  folder = 'supremepublicschool/students',
  currentUrl,
  onUploadSuccess,
  aspectRatio = 'square',
  helperText = 'JPG, PNG, WebP or Camera snap',
  allowCamera = true,
  compact = false,
  className = ''
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>(currentUrl || '');
  const [uploadStatus, setUploadStatus] = useState<CloudinaryUploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [activeInputMode, setActiveInputMode] = useState<'upload' | 'url' | 'presets'>('upload');
  const [customUrlInput, setCustomUrlInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (currentUrl) {
      setPreviewUrl(currentUrl);
    }
  }, [currentUrl]);

  const handleFile = async (file: File) => {
    if (!file) return;

    setError(null);
    setIsUploading(true);

    try {
      // 1. High speed client-side compression to prevent 413 Payload Too Large & long waits
      const compressedDataUrl = await compressImage(file, 1000, 1000, 0.88);
      
      // Immediate local preview so user sees instant response
      setPreviewUrl(compressedDataUrl);

      // 2. Upload to server proxy / Cloudinary CDN
      const result = await api.uploadToCloudinary(compressedDataUrl, folder);
      setUploadStatus(result);
      
      const finalUrl = result.secure_url || result.url || compressedDataUrl;
      setPreviewUrl(finalUrl);
      onUploadSuccess(finalUrl, result);
    } catch (err: any) {
      console.error('Photo upload error:', err);
      // Even if network fails, keep the local compressed preview active so user form isn't empty
      try {
        const localData = await compressImage(file, 800, 800, 0.8);
        setPreviewUrl(localData);
        onUploadSuccess(localData, {
          url: localData,
          secure_url: localData,
          public_id: `local_${Date.now()}`,
          provider: 'local_fallback'
        });
      } catch {
        setError(err.message || 'Image processing failed. Please select another photo.');
      }
    } finally {
      setIsUploading(false);
      // Reset input values so selecting same file works
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreviewUrl('');
    setUploadStatus(null);
    onUploadSuccess('', {
      url: '',
      secure_url: '',
      public_id: '',
      provider: 'local_fallback'
    });
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrlInput.trim()) return;
    setPreviewUrl(customUrlInput.trim());
    onUploadSuccess(customUrlInput.trim(), {
      url: customUrlInput.trim(),
      secure_url: customUrlInput.trim(),
      public_id: `url_${Date.now()}`,
      provider: 'local_fallback'
    });
    setCustomUrlInput('');
  };

  const handleSelectPreset = (presetUrl: string) => {
    setPreviewUrl(presetUrl);
    onUploadSuccess(presetUrl, {
      url: presetUrl,
      secure_url: presetUrl,
      public_id: `preset_${Date.now()}`,
      provider: 'local_fallback'
    });
  };

  const getAspectClass = () => {
    switch (aspectRatio) {
      case 'square':
        return 'w-24 h-24 sm:w-28 sm:h-28 rounded-2xl';
      case 'document':
        return 'w-full h-36 rounded-xl';
      case 'banner':
        return 'w-full h-28 rounded-xl';
      default:
        return 'w-24 h-24 rounded-2xl';
    }
  };

  if (compact) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          accept="image/*"
          className="hidden"
        />
        <div
          onClick={() => fileInputRef.current?.click()}
          className="relative group cursor-pointer w-12 h-12 rounded-xl bg-slate-900 border border-white/20 flex items-center justify-center overflow-hidden hover:border-emerald-400 transition-all shrink-0"
        >
          {previewUrl ? (
            <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
          ) : (
            <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-emerald-400" />
          )}
          {isUploading && (
            <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center">
              <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin" />
            </div>
          )}
        </div>
        <div className="text-left flex-1 min-w-0">
          <span className="text-xs font-semibold text-white block truncate">{label}</span>
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Photo Upload Ready
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* Header with Mode Switches */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
          <span>{label}</span>
        </label>
        
        {/* Toggle Mode (File / Web Link / Presets) */}
        <div className="flex items-center bg-slate-950/60 p-0.5 rounded-lg border border-white/10 text-[11px]">
          <button
            type="button"
            onClick={() => setActiveInputMode('upload')}
            className={`px-2 py-0.5 rounded font-medium transition-all ${
              activeInputMode === 'upload' ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Upload / Snap
          </button>
          <button
            type="button"
            onClick={() => setActiveInputMode('url')}
            className={`px-2 py-0.5 rounded font-medium transition-all ${
              activeInputMode === 'url' ? 'bg-blue-500/20 text-blue-300 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            URL
          </button>
          <button
            type="button"
            onClick={() => setActiveInputMode('presets')}
            className={`px-2 py-0.5 rounded font-medium transition-all ${
              activeInputMode === 'presets' ? 'bg-purple-500/20 text-purple-300 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Avatars
          </button>
        </div>
      </div>

      {/* Hidden Native File Inputs */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        accept="image/*"
        className="hidden"
      />

      {allowCamera && (
        <input
          type="file"
          ref={cameraInputRef}
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          accept="image/*"
          capture="user"
          className="hidden"
        />
      )}

      {/* Mode 1: Drag & Drop / File Browser / Camera */}
      {activeInputMode === 'upload' && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative border-2 border-dashed rounded-2xl transition-all overflow-hidden p-4 flex flex-col items-center justify-center text-center ${
            isDragging
              ? 'border-emerald-400 bg-emerald-500/10 scale-[1.01]'
              : previewUrl
              ? 'border-emerald-500/40 bg-slate-950/60'
              : 'border-white/15 bg-slate-950/40 hover:border-white/30 hover:bg-white/5'
          }`}
        >
          {previewUrl ? (
            <div className="relative group w-full flex flex-col items-center">
              <div className={`relative overflow-hidden border-2 border-emerald-400/50 shadow-lg shadow-black/40 ${getAspectClass()}`}>
                <img
                  src={previewUrl}
                  alt="Uploaded student picture"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Change Picture"
                    className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all shadow-md"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRemove}
                    title="Remove Picture"
                    className="p-2 rounded-xl bg-red-500/80 hover:bg-red-600 text-white transition-all shadow-md"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-2 text-[11px]">
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Photo Ready</span>
                </span>
                <span className="text-slate-500">•</span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-cyan-300 hover:text-cyan-200 text-[11px] font-semibold underline"
                >
                  Change Photo
                </button>
              </div>

              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 bg-white/10 hover:bg-white/15 text-slate-200 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors"
                >
                  <UploadCloud className="w-3 h-3 text-cyan-400" />
                  <span>Select from Computer/Phone</span>
                </button>
                {allowCamera && (
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors"
                  >
                    <Camera className="w-3 h-3" />
                    <span>Camera Snap</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="py-2 flex flex-col items-center w-full">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-2.5 shadow-inner cursor-pointer hover:scale-105 transition-transform"
              >
                {isUploading ? (
                  <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
                ) : (
                  <UploadCloud className="w-6 h-6" />
                )}
              </div>

              <p className="text-xs font-bold text-white">
                {isUploading ? 'Compressing & Processing Photo...' : 'Click to select photo or drag here'}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 max-w-xs">
                {helperText}
              </p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Browse File</span>
                </button>

                {allowCamera && !isUploading && (
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-[11px] font-semibold flex items-center gap-1.5 transition-all border border-white/10"
                  >
                    <Camera className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Live Camera</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {isUploading && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 z-10">
              <RefreshCw className="w-7 h-7 text-cyan-400 animate-spin mb-2" />
              <p className="text-xs font-bold text-white">Processing Image...</p>
              <p className="text-[11px] text-cyan-300 mt-0.5">Auto-optimizing resolution & generating secure link</p>
            </div>
          )}
        </div>
      )}

      {/* Mode 2: Direct URL Input */}
      {activeInputMode === 'url' && (
        <form onSubmit={handleApplyCustomUrl} className="p-3.5 bg-slate-950/60 border border-white/10 rounded-2xl space-y-2.5">
          <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1">
            <Link className="w-3 h-3 text-blue-400" />
            <span>Paste Direct Image URL:</span>
          </span>
          <div className="flex items-center gap-2">
            <input
              type="url"
              placeholder="https://example.com/student-photo.jpg"
              value={customUrlInput}
              onChange={(e) => setCustomUrlInput(e.target.value)}
              className="flex-1 px-3 py-1.5 bg-slate-900 border border-white/15 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shrink-0"
            >
              Apply
            </button>
          </div>
        </form>
      )}

      {/* Mode 3: Quick Preset Student Avatars */}
      {activeInputMode === 'presets' && (
        <div className="p-3 bg-slate-950/60 border border-white/10 rounded-2xl space-y-2">
          <span className="text-[11px] text-slate-400 block font-medium">Click any sample student avatar to assign instantly:</span>
          <div className="grid grid-cols-4 gap-2">
            {PRESET_AVATARS.map((av, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectPreset(av.url)}
                className={`relative group rounded-xl overflow-hidden border-2 transition-all p-0.5 ${
                  previewUrl === av.url ? 'border-emerald-400 bg-emerald-500/20' : 'border-white/10 hover:border-cyan-400'
                }`}
              >
                <img src={av.url} alt={av.label} className="w-full h-12 object-cover rounded-lg" />
                <span className="text-[11px] text-slate-300 block text-center mt-0.5">{av.label}</span>
                {previewUrl === av.url && (
                  <div className="absolute top-1 right-1 bg-emerald-500 text-white rounded-full p-0.5">
                    <Check className="w-2.5 h-2.5" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-[11px] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

export default CloudinaryUploader;

