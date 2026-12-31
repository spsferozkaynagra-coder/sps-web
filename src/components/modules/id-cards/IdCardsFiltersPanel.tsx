import React from 'react';
import { Eye, EyeOff, PenTool, Upload, Loader2, Trash2, Search, CheckSquare, Square, ImageOff, Ban } from 'lucide-react';
import type { CardOrientation, CardTheme, IdCardSchoolMeta } from '../../common/SchoolIdCard';

type RoleFilter = 'all' | 'student' | 'principal' | 'teacher' | 'staff';
type CardSideView = 'front' | 'back' | 'both';

interface IdCardsFiltersPanelProps {
  role: string;
  roleTabs: { id: RoleFilter; label: string; show: boolean }[];
  roleFilter: RoleFilter;
  setRoleFilter: (r: RoleFilter) => void;
  setSelectedKeys: (s: Set<string>) => void;
  orientation: CardOrientation;
  setOrientation: (o: CardOrientation) => void;
  sideView: CardSideView;
  setSideView: (v: CardSideView) => void;
  canRevealFullCnic: boolean;
  showFullCnic: boolean;
  setShowFullCnic: React.Dispatch<React.SetStateAction<boolean>>;
  themeOptions: { id: CardTheme; label: string; dot: string }[];
  themePreset: CardTheme;
  setThemePreset: (t: CardTheme) => void;
  canManageSecurity: boolean;
  sigInputRef: React.RefObject<HTMLInputElement | null>;
  school: IdCardSchoolMeta | null;
  uploadingSignature: boolean;
  onUploadSignature: (file: File) => void;
  onRemoveSignature: () => void;
  search: string;
  setSearch: (s: string) => void;
  sessionFilter: string;
  setSessionFilter: (s: string) => void;
  sessions: { id: string; name: string; isCurrent: boolean }[];
  classFilter: string;
  setClassFilter: (c: string) => void;
  classes: { id: string; name: string }[];
  sectionFilter: string;
  setSectionFilter: (s: string) => void;
  availableSections: { id: string; classId: string; name: string }[];
  isAllFilteredSelected: boolean;
  toggleSelectAllFiltered: () => void;
  filteredCount: number;
  selectedCount: number;
  onlyMissingPhoto: boolean;
  setOnlyMissingPhoto: React.Dispatch<React.SetStateAction<boolean>>;
  missingPhotoCount: number;
  onlyRevoked: boolean;
  setOnlyRevoked: React.Dispatch<React.SetStateAction<boolean>>;
  revokedCount: number;
}

export const IdCardsFiltersPanel: React.FC<IdCardsFiltersPanelProps> = (props) => {
  const {
    role, roleTabs, roleFilter, setRoleFilter, setSelectedKeys, orientation, setOrientation,
    sideView, setSideView, canRevealFullCnic, showFullCnic, setShowFullCnic, themeOptions,
    themePreset, setThemePreset, canManageSecurity, sigInputRef, school, uploadingSignature,
    onUploadSignature, onRemoveSignature, search, setSearch, sessionFilter, setSessionFilter,
    sessions, classFilter, setClassFilter, classes, sectionFilter, setSectionFilter,
    availableSections, isAllFilteredSelected, toggleSelectAllFiltered, filteredCount, selectedCount,
    onlyMissingPhoto, setOnlyMissingPhoto, missingPhotoCount, onlyRevoked, setOnlyRevoked, revokedCount
  } = props;

  return (
    <div className="rounded-2xl bg-slate-900/60 border border-white/10 p-4 space-y-4">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {role !== 'student' ? (
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950/70 border border-white/10 rounded-xl">
            {roleTabs.filter((t) => t.show).map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setRoleFilter(tab.id); setSelectedKeys(new Set()); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${roleFilter === tab.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="text-xs text-slate-300 font-semibold">Card Display Options</div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-950/70 border border-white/10 rounded-xl">
            {(['portrait', 'landscape'] as CardOrientation[]).map((ori) => (
              <button key={ori} onClick={() => setOrientation(ori)} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${orientation === ori ? 'bg-blue-600/80 text-white' : 'text-slate-400 hover:text-white'}`}>{ori}</button>
            ))}
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-950/70 border border-white/10 rounded-xl">
            {(['front', 'back', 'both'] as CardSideView[]).map((v) => (
              <button key={v} onClick={() => setSideView(v)} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${sideView === v ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}>{v}</button>
            ))}
          </div>
          {canRevealFullCnic ? (
            <button onClick={() => setShowFullCnic((prev) => !prev)} className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${showFullCnic ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-slate-950/70 border-white/10 text-slate-300 hover:text-white'}`}>
              {showFullCnic ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>CNIC: {showFullCnic ? 'Full' : 'Masked'}</span>
            </button>
          ) : (
            <span className="px-3 py-1.5 rounded-xl bg-slate-950/50 border border-white/10 text-[11px] text-slate-400 flex items-center gap-1.5"><EyeOff className="w-3.5 h-3.5" />CNIC Masked</span>
          )}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-400 font-medium">Card Theme:</span>
          {themeOptions.map((t) => (
            <button key={t.id} onClick={() => setThemePreset(t.id)} className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 font-medium transition-colors cursor-pointer ${themePreset === t.id ? 'bg-white/10 border-white/30 text-white' : 'bg-slate-950/50 border-white/10 text-slate-400 hover:text-white'}`}>
              <span className={`w-2.5 h-2.5 rounded-full ${t.dot}`} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {canManageSecurity && (
          <div className="flex flex-wrap items-center gap-2 p-1.5 pl-2.5 rounded-xl bg-slate-950/70 border border-white/10">
            <input ref={sigInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const file = e.target.files?.[0]; if (file) onUploadSignature(file); }} className="hidden" />
            <span className="flex items-center gap-1.5 text-slate-300 font-semibold whitespace-nowrap"><PenTool className="w-3.5 h-3.5 text-blue-400" /><span>Principal Sign:</span></span>
            {school?.principalSignature ? (
              <div className="h-7 px-2 rounded-lg bg-white border border-slate-300 flex items-center justify-center overflow-hidden">
                <img src={school.principalSignature} alt="Principal Signature Preview" referrerPolicy="no-referrer" className="h-5 w-auto max-w-[90px] object-contain" />
              </div>
            ) : (
              <span className="text-[10px] text-slate-500 italic px-1">Not uploaded</span>
            )}
            <button type="button" onClick={() => sigInputRef.current?.click()} disabled={uploadingSignature} className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60">
              {uploadingSignature ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
              <span>{school?.principalSignature ? 'Change' : 'Upload Sign'}</span>
            </button>
            {school?.principalSignature && (
              <button type="button" onClick={onRemoveSignature} disabled={uploadingSignature} title="Remove Principal Signature" className="p-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 transition-colors cursor-pointer disabled:opacity-60">
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {role !== 'student' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, roll no, class, ID code..." className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
            </div>
            <select value={sessionFilter} onChange={(e) => setSessionFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-blue-500">
              <option value="all">All Batches / Sessions</option>
              {sessions.map((s) => <option key={s.id} value={s.id}>{s.name}{s.isCurrent ? ' (Active)' : ''}</option>)}
            </select>
            <select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setSectionFilter('all'); }} className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-blue-500">
              <option value="all">All Classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-blue-500">
              <option value="all">All Sections</option>
              {availableSections.map((sec) => <option key={sec.id} value={sec.id}>{sec.name}</option>)}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={toggleSelectAllFiltered} className="flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer">
                {isAllFilteredSelected ? <CheckSquare className="w-4 h-4 text-blue-400" /> : <Square className="w-4 h-4 text-slate-500" />}
                <span>{isAllFilteredSelected ? 'Deselect All' : `Select All (${filteredCount})`}</span>
              </button>
              <button onClick={() => setOnlyMissingPhoto((p) => !p)} className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${onlyMissingPhoto ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>
                <ImageOff className="w-3 h-3" /><span>Missing Photo ({missingPhotoCount})</span>
              </button>
              <button onClick={() => setOnlyRevoked((p) => !p)} className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${onlyRevoked ? 'bg-rose-500/15 border-rose-500/40 text-rose-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>
                <Ban className="w-3 h-3" /><span>Revoked ({revokedCount})</span>
              </button>
            </div>
            <span>Showing <strong className="text-white">{filteredCount}</strong> · {orientation === 'landscape' ? '85.6×54mm' : '54×85.6mm'}{selectedCount > 0 && ` · ${selectedCount} selected`}</span>
          </div>
        </>
      )}
    </div>
  );
};
