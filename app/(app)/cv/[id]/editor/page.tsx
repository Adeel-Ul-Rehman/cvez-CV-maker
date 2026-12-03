'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ImproveSummaryModal } from '@/components/features/ai/improve-summary-modal';
import { ImproveBulletsModal } from '@/components/features/ai/improve-bullets-modal';
import { ImproveSkillsModal } from '@/components/features/ai/improve-skills-modal';
import { SuggestStrengthsModal } from '@/components/features/ai/suggest-strengths-modal';
import { JobMatchModal } from '@/components/features/ai/job-match-modal';
import { BulletLibraryModal } from '@/components/features/cv/bullet-library-modal';
import { CvStrengthMeter } from '@/components/features/cv/cv-strength-meter';
import { ShareCvModal } from '@/components/features/cv/share-cv-modal';
import {
  MobileDesignStudio,
  CV_FONT_OPTIONS,
  CV_COLOR_SWATCHES,
} from '@/components/features/cv/mobile-design-studio';
import { optimizeForOnePage } from '@/lib/cv/one-page-optimizer';
import { sharePdfFileViaNativeSheet } from '@/lib/mobile-share';
import { AtsCheckModal } from '@/components/features/ai/ats-check-modal';
import { TemplateRecommendModal } from '@/components/features/ai/template-recommend-modal';
import { PasteResumeModal, type ParsedResumePayload } from '@/components/features/ai/paste-resume-modal';
import { LiveCvCanvas } from '@/components/features/cv/live-cv-canvas';
import { TemplateSwitcherModal } from '@/components/features/cv/template-switcher-modal';
import { SkillsSectionEditor, InterestsSectionEditor } from '@/components/features/cv/skills-interests-editors';
import {
  ExperienceSectionEditor,
  EducationSectionEditor,
  ProjectsSectionEditor,
  CredentialsSectionEditor,
  LanguagesSectionEditor,
  StrengthsSectionEditor,
  CustomSectionEditor,
  ReferencesSectionEditor,
} from '@/components/features/cv/structured-section-editors';
import { buildCvContext } from '@/lib/ai/build-cv-context';
import type { CvConfig, SectionDisplayStyle } from '@/lib/cv/schema';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient, triggerBlobDownload } from '@/lib/api-client';
import { compressImageTo100KB } from '@/lib/image-compressor';
import { templateSupportsPhoto, getTemplate, TEMPLATES } from '@/templates/registry';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Download,
  Share2,
  Sparkles,
  History,
  Eye,
  EyeOff,
  GripVertical,
  Trash2,
  Plus,
  Palette,
  FileText,
  Check,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  Save,
  Camera,
  UploadCloud,
  User,
  Target,
  BookOpen,
  Undo2,
  Redo2,
  LayoutGrid,
  MoreVertical,
} from 'lucide-react';
import { useAppSelector } from '@/store/hooks';

// Draggable Sortable Item Component for Sections
function SortableSectionItem({
  section,
  children,
  onToggleVisible,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  section: any;
  children: React.ReactNode;
  onToggleVisible: () => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const [expanded, setExpanded] = useState(true);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-2xl border transition-all bg-white dark:bg-slate-900 overflow-hidden ${
        section.visible === false
          ? 'border-dashed border-slate-300 dark:border-slate-800 opacity-60'
          : 'border-slate-200 dark:border-slate-800 shadow-xs'
      }`}
    >
      <div className="p-3.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing p-1 text-slate-400 hover:text-slate-600 rounded shrink-0"
            title="Drag to reorder"
          >
            <GripVertical className="h-4 w-4" />
          </button>
          {onMoveUp && (
            <button
              type="button"
              onClick={onMoveUp}
              disabled={!canMoveUp}
              className={`p-1 rounded shrink-0 transition-colors ${
                canMoveUp
                  ? 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700'
                  : 'text-slate-200 dark:text-slate-800 cursor-not-allowed'
              }`}
              title="Move section up"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          )}
          {onMoveDown && (
            <button
              type="button"
              onClick={onMoveDown}
              disabled={!canMoveDown}
              className={`p-1 rounded shrink-0 transition-colors ${
                canMoveDown
                  ? 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700'
                  : 'text-slate-200 dark:text-slate-800 cursor-not-allowed'
              }`}
              title="Move section down"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="text-left font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200 hover:text-primary-600 flex items-center gap-1.5 truncate"
          >
            <span className="truncate">{section.title}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleVisible}
            className="p-1 text-slate-400 hover:text-slate-600 rounded"
            title={section.visible === false ? 'Hidden from CV' : 'Visible on CV'}
          >
            {section.visible === false ? (
              <EyeOff className="h-4 w-4 text-amber-500" />
            ) : (
              <Eye className="h-4 w-4 text-slate-500" />
            )}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-1 text-slate-400 hover:text-rose-500 rounded"
            title="Delete section"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {expanded && <div className="p-4 sm:p-5">{children}</div>}
    </div>
  );
}

export default function CvEditorPage() {
  const params = useParams();
  const router = useRouter();
  const cvId = params.id as string;
  const authUser = useAppSelector((state) => state.auth.user);

  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [savingAndExiting, setSavingAndExiting] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<'content' | 'style'>('content');
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  // Sync initial tab with ?tab=design when coming from Step Wizard
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('tab');
      if (param === 'design' || param === 'style') {
        setActiveTab('style');
      }
    }
  }, []);

  // Zoom & Preview scaling state
  const [zoomMode, setZoomMode] = useState<'fit-page' | 'fit-width' | 'custom'>('fit-page');
  const [scale, setScale] = useState<number>(0.65);
  const previewScrollRef = useRef<HTMLDivElement>(null);

  const updateZoomScale = useCallback(() => {
    const el = previewScrollRef.current;
    if (!el) return;

    const availableWidth = el.clientWidth - 48;
    const availableHeight = el.clientHeight - 48;
    if (availableWidth <= 0 || availableHeight <= 0) return;

    const A4_WIDTH = 794;
    const A4_HEIGHT = 1123;

    if (zoomMode === 'fit-page') {
      const fitScale = Math.min(availableWidth / A4_WIDTH, availableHeight / A4_HEIGHT);
      setScale(Math.max(0.35, Math.min(1.25, Number(fitScale.toFixed(3)))));
    } else if (zoomMode === 'fit-width') {
      const fitScale = availableWidth / A4_WIDTH;
      setScale(Math.max(0.35, Math.min(1.5, Number(fitScale.toFixed(3)))));
    }
  }, [zoomMode]);

  useEffect(() => {
    updateZoomScale();
    const el = previewScrollRef.current;
    if (!el) return;

    const ro = new ResizeObserver(() => {
      updateZoomScale();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateZoomScale, activeTab]);

  const handleZoomIn = () => {
    setZoomMode('custom');
    setScale((prev) => Math.min(1.75, Number((prev + 0.1).toFixed(2))));
  };

  const handleZoomOut = () => {
    setZoomMode('custom');
    setScale((prev) => Math.max(0.35, Number((prev - 0.1).toFixed(2))));
  };

  const handleSetFitPage = () => {
    setZoomMode('fit-page');
  };

  const handleSetFitWidth = () => {
    setZoomMode('fit-width');
  };

  const handleSet100 = () => {
    setZoomMode('custom');
    setScale(1.0);
  };

  // Core CV document state
  const [title, setTitle] = useState('');
  const [templateKey, setTemplateKey] = useState('jobhire-chronological');
  const [supportsPhoto, setSupportsPhoto] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [publicSlug, setPublicSlug] = useState<string | null>(null);

  const [basics, setBasics] = useState<any>({
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    summary: '',
    photoUrl: '',
  });

  const [sections, setSections] = useState<any[]>([]);

  const [config, setConfig] = useState<CvConfig>({
    fontFamily: 'Inter',
    fontSizePt: 10,
    primaryColor: '#2563EB',
    spacingScale: 1.0,
    showPhoto: true,
    pageSize: 'A4',
  });

  // Modals state
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [aiMenuOpen, setAiMenuOpen] = useState(false);
  const [exportingFmt, setExportingFmt] = useState<string | null>(null);

  // AI Feature Modals
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [bulletsModalOpen, setBulletsModalOpen] = useState(false);
  const [activeBulletTarget, setActiveBulletTarget] = useState<{
    sectionId: string;
    itemIndex: number;
    role?: string;
    company?: string;
    description: string;
  } | null>(null);
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);
  const [strengthsModalOpen, setStrengthsModalOpen] = useState(false);
  const [jobMatchModalOpen, setJobMatchModalOpen] = useState(false);
  const [bulletLibraryOpen, setBulletLibraryOpen] = useState(false);
  const [bulletLibraryTarget, setBulletLibraryTarget] = useState<{
    secIdx: number;
    itemIdx: number;
    role?: string;
  } | null>(null);
  const [atsModalOpen, setAtsModalOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateSwitcherOpen, setTemplateSwitcherOpen] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);

  // Undo / Redo History Stack (up to 25 snapshots)
  const [undoStack, setUndoStack] = useState<any[]>([]);
  const [redoStack, setRedoStack] = useState<any[]>([]);
  const historyAnchorRef = useRef<any>(null);
  const lastHistoryAtRef = useRef<number>(0);

  // Confirm delete section dialog
  const [sectionToDelete, setSectionToDelete] = useState<string | null>(null);

  // Drag and Drop sensor setup
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Save Debounce Timer
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoadRef = useRef(true);

  // Load CV Data
  useEffect(() => {
    async function loadCv() {
      try {
        const res = await apiClient.get<{ cv: any }>(`/api/cv/${cvId}`);
        if (res.data?.cv) {
          const cv = res.data.cv;
          setTitle(cv.title || 'Untitled CV');
          setTemplateKey(cv.template_key);
          setSupportsPhoto(
            cv.supportsPhoto !== undefined
              ? Boolean(cv.supportsPhoto)
              : templateSupportsPhoto(cv.template_key)
          );
          setIsPublic(Boolean(cv.is_public));
          setPublicSlug(cv.public_slug || null);

          const initialBasics = cv.data?.basics
            ? {
                ...cv.data.basics,
                headline: cv.data.basics.headline || cv.data.basics.title || '',
              }
            : basics;
          const initialSections = cv.data?.sections || [];
          const initialConfig = cv.config || config;

          if (cv.data?.basics) setBasics(initialBasics);
          if (cv.data?.sections) setSections(initialSections);
          if (cv.config) setConfig(initialConfig);

          historyAnchorRef.current = JSON.parse(
            JSON.stringify({
              templateKey: cv.template_key,
              basics: initialBasics,
              sections: initialSections,
              config: initialConfig,
            })
          );

          setTimeout(() => {
            isInitialLoadRef.current = false;
          }, 500);
        }
      } catch (err: any) {
        toastError('Failed to load CV', err.message);
      } finally {
        setLoading(false);
      }
    }
    loadCv();
  }, [cvId]);

  // Autosave function (with automatic Undo/Redo history tracking)
  const triggerAutosave = useCallback(
    (
      newTitle?: string,
      newTemplate?: string,
      newBasics?: any,
      newSections?: any[],
      newConfig?: any,
      skipHistory = false,
      instantHistory = false
    ) => {
      if (isInitialLoadRef.current) return;

      const nextSnapshot = {
        templateKey: newTemplate !== undefined ? newTemplate : templateKey,
        basics: newBasics || basics,
        sections: newSections || sections,
        config: newConfig || config,
      };

      if (!skipHistory && historyAnchorRef.current) {
        const now = Date.now();
        if (instantHistory || now - lastHistoryAtRef.current > 450) {
          const prevSnap = historyAnchorRef.current;
          setUndoStack((prev) => [...prev.slice(-24), prevSnap]);
          setRedoStack([]);
          lastHistoryAtRef.current = now;
        }
      }
      historyAnchorRef.current = JSON.parse(JSON.stringify(nextSnapshot));

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setSaveStatus('saving');

      saveTimerRef.current = setTimeout(async () => {
        try {
          await apiClient.patch(`/api/cv/${cvId}`, {
            title: newTitle !== undefined ? newTitle : title,
            templateKey: nextSnapshot.templateKey,
            data: {
              basics: nextSnapshot.basics,
              sections: nextSnapshot.sections,
            },
            config: nextSnapshot.config,
          });

          setSaveStatus('saved');
          setTimeout(() => setSaveStatus('idle'), 2000);
        } catch (err: any) {
          toastError('Auto-save error', err.message);
          setSaveStatus('idle');
        }
      }, 500);
    },
    [cvId, title, templateKey, basics, sections, config]
  );

  const applyHistorySnapshot = (snap: any) => {
    const cloned = JSON.parse(JSON.stringify(snap));
    setTemplateKey(cloned.templateKey);
    setSupportsPhoto(
      cloned.config?.showPhoto !== undefined
        ? Boolean(cloned.config.showPhoto) || templateSupportsPhoto(cloned.templateKey)
        : templateSupportsPhoto(cloned.templateKey)
    );
    setBasics(cloned.basics);
    setSections(cloned.sections);
    setConfig(cloned.config);
    historyAnchorRef.current = cloned;
    triggerAutosave(
      undefined,
      cloned.templateKey,
      cloned.basics,
      cloned.sections,
      cloned.config,
      true
    );
  };

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prevSnap = undoStack[undoStack.length - 1];
    const currentSnap = JSON.parse(JSON.stringify({ templateKey, basics, sections, config }));
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s.slice(-24), currentSnap]);
    applyHistorySnapshot(prevSnap);
  }, [undoStack, templateKey, basics, sections, config]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextSnap = redoStack[redoStack.length - 1];
    const currentSnap = JSON.parse(JSON.stringify({ templateKey, basics, sections, config }));
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s.slice(-24), currentSnap]);
    applyHistorySnapshot(nextSnap);
  }, [redoStack, templateKey, basics, sections, config]);

  // Global keyboard shortcuts (Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isEditable) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Update handlers
  const handleBasicsChange = (field: string, val: any) => {
    const updated = { ...basics, [field]: val };
    setBasics(updated);
    triggerAutosave(undefined, undefined, updated, undefined, undefined);
  };

  const handleConfigChange = (field: keyof CvConfig, val: any, instantHistory = true) => {
    const updated = { ...config, [field]: val };
    setConfig(updated);
    triggerAutosave(undefined, undefined, undefined, undefined, updated, false, instantHistory);
  };

  // Section reorder via Dnd
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = sections.findIndex((s) => s.id === active.id);
      const newIndex = sections.findIndex((s) => s.id === over.id);
      const reordered = arrayMove(sections, oldIndex, newIndex);
      setSections(reordered);
      triggerAutosave(undefined, undefined, undefined, reordered, undefined);
    }
  };

  // 1-Click Move Section Up / Down (Mobile & Desktop Friendly)
  const handleMoveSection = (secIdx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? secIdx - 1 : secIdx + 1;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    const updated = [...sections];
    const [moved] = updated.splice(secIdx, 1);
    updated.splice(targetIdx, 0, moved);
    setSections(updated);
    triggerAutosave(undefined, undefined, undefined, updated, undefined);
  };

  // 1-Click Move Item Up / Down within any section
  const handleMoveItem = (secIdx: number, itemIdx: number, direction: 'up' | 'down') => {
    const items = [...(sections[secIdx].items || [])];
    const targetIdx = direction === 'up' ? itemIdx - 1 : itemIdx + 1;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const [moved] = items.splice(itemIdx, 1);
    items.splice(targetIdx, 0, moved);
    const updated = [...sections];
    updated[secIdx] = { ...updated[secIdx], items };
    setSections(updated);
    triggerAutosave(undefined, undefined, undefined, updated, undefined);
  };

  // 1-Click Duplicate Item within any section
  const handleDuplicateItem = (secIdx: number, itemIdx: number) => {
    const items = [...(sections[secIdx].items || [])];
    const itemToClone = items[itemIdx];
    if (!itemToClone) return;
    const cloned = JSON.parse(JSON.stringify(itemToClone));
    items.splice(itemIdx + 1, 0, cloned);
    const updated = [...sections];
    updated[secIdx] = { ...updated[secIdx], items };
    setSections(updated);
    triggerAutosave(undefined, undefined, undefined, updated, undefined);
    toastSuccess('Item duplicated');
  };

  // Toggle Section Visibility
  const toggleSectionVisibility = (secId: string) => {
    const updated = sections.map((s) =>
      s.id === secId ? { ...s, visible: s.visible === false ? true : false } : s
    );
    setSections(updated);
    triggerAutosave(undefined, undefined, undefined, updated, undefined);
  };

  // Delete Section
  const confirmDeleteSection = () => {
    if (!sectionToDelete) return;
    const updated = sections.filter((s) => s.id !== sectionToDelete);
    setSections(updated);
    triggerAutosave(undefined, undefined, undefined, updated, undefined);
    setSectionToDelete(null);
    toastSuccess('Section removed');
  };

  // Add Section
  const handleAddSection = (type: string) => {
    const newId = `sec-${Date.now()}`;
    let newSec: any = {
      id: newId,
      type,
      title: type.charAt(0).toUpperCase() + type.slice(1),
      visible: true,
      items: [],
    };

    if (type === 'experience') {
      newSec.title = 'Work Experience';
      newSec.items = [
        {
          company: '',
          role: '',
          startDate: '',
          endDate: '',
          current: false,
          location: '',
          description: '',
        },
      ];
    } else if (type === 'education') {
      newSec.title = 'Education';
      newSec.items = [
        {
          institution: '',
          degree: '',
          field: '',
          startDate: '',
          endDate: '',
          current: false,
          location: '',
          description: '',
        },
      ];
    } else if (type === 'skills') {
      newSec.title = 'Skills';
      newSec.items = [{ name: 'New Skill', level: 'intermediate' }];
    } else if (type === 'strengths') {
      newSec.title = 'Strengths';
      newSec.items = [{ title: 'Problem Solving & Architecture', description: 'Methodical troubleshooting and scalable systems design.' }];
    } else if (type === 'projects') {
      newSec.title = 'Projects';
      newSec.items = [{ name: 'Project 1', url: '', description: '' }];
    } else if (type === 'certifications') {
      newSec.title = 'Certifications';
      newSec.items = [{ name: 'Certification Name', issuer: '', date: '' }];
    } else if (type === 'languages') {
      newSec.title = 'Languages';
      newSec.items = [{ name: 'Language', proficiency: 'fluent' }];
    } else if (type === 'interests') {
      newSec.title = 'Interests';
      newSec.items = [{ name: 'Artificial Intelligence & Robotics', description: '' }];
    } else if (type === 'references') {
      newSec.title = 'References';
      newSec.items = [{ name: 'Reference Name', relationship: 'Former Manager', company: 'Tech Inc', email: 'ref@example.com', phone: '+1 555-0199' }];
    } else if (type === 'awards') {
      newSec.title = 'Honors & Awards';
      newSec.items = [{ title: 'Best Innovator Award', issuer: 'Enterprise Summit', date: '2023', description: '' }];
    } else if (type === 'custom') {
      newSec.title = 'Custom Section';
      newSec.items = [{ title: 'Item Title', description: '' }];
    }

    const updated = [...sections, newSec];
    setSections(updated);
    triggerAutosave(undefined, undefined, undefined, updated, undefined);
    toastSuccess(`Added ${newSec.title}`);
  };

  // 1-Click Fit to 1 Page Optimizer
  const handleFitToOnePage = () => {
    const result = optimizeForOnePage(config, basics, sections);
    const updatedConfig = { ...config, ...result.optimizedConfig };
    setConfig(updatedConfig);
    triggerAutosave(undefined, undefined, undefined, undefined, updatedConfig, false, true);
    toastSuccess('Layout Optimized for 1 Page', result.explanation);
  };

  // Apply AI-parsed resume text (Merge or Replace)
  const handleApplyParsedResume = (parsed: ParsedResumePayload, mode: 'merge' | 'replace') => {
    const nextBasics =
      mode === 'replace'
        ? {
            ...basics,
            fullName: parsed.basics.fullName || basics.fullName,
            headline: parsed.basics.headline || '',
            email: parsed.basics.email || '',
            phone: parsed.basics.phone || '',
            location: parsed.basics.location || '',
            website: parsed.basics.website || '',
            linkedin: parsed.basics.linkedin || '',
            summary: parsed.basics.summary || '',
          }
        : {
            ...basics,
            fullName: basics.fullName && basics.fullName !== 'Your Name' ? basics.fullName : parsed.basics.fullName || basics.fullName,
            headline: basics.headline || parsed.basics.headline || '',
            email: basics.email || parsed.basics.email || '',
            phone: basics.phone || parsed.basics.phone || '',
            location: basics.location || parsed.basics.location || '',
            website: basics.website || parsed.basics.website || '',
            linkedin: basics.linkedin || parsed.basics.linkedin || '',
            summary: basics.summary || parsed.basics.summary || '',
          };

    const mergeSec = (list: any[], type: string, defaultTitle: string, items: any[]) => {
      if (!items || items.length === 0) return list;
      const idx = list.findIndex((s) => s.type === type);
      if (idx === -1) {
        return [
          ...list,
          { id: `${type}-${Date.now()}`, type, title: defaultTitle, visible: true, items },
        ];
      }
      const nextList = [...list];
      if (mode === 'replace') {
        nextList[idx] = { ...nextList[idx], items };
      } else if (type === 'skills') {
        const seen = new Set((nextList[idx].items || []).map((i: any) => (i.name || '').toLowerCase()));
        const extra = items.filter((i: any) => !seen.has((i.name || '').toLowerCase()));
        nextList[idx] = { ...nextList[idx], items: [...(nextList[idx].items || []), ...extra] };
      } else {
        nextList[idx] = { ...nextList[idx], items: [...(nextList[idx].items || []), ...items] };
      }
      return nextList;
    };

    let nextSecs = mode === 'replace' ? [] : [...sections];
    nextSecs = mergeSec(nextSecs, 'experience', 'Work Experience', parsed.experience);
    nextSecs = mergeSec(nextSecs, 'education', 'Education', parsed.education);
    nextSecs = mergeSec(nextSecs, 'skills', 'Skills & Proficiencies', parsed.skills);
    nextSecs = mergeSec(nextSecs, 'projects', 'Projects & Initiatives', parsed.projects);
    nextSecs = mergeSec(nextSecs, 'certifications', 'Certifications', parsed.certifications);
    nextSecs = mergeSec(nextSecs, 'languages', 'Languages', parsed.languages);
    nextSecs = mergeSec(nextSecs, 'interests', 'Interests & Activities', parsed.interests);

    setBasics(nextBasics);
    setSections(nextSecs);
    triggerAutosave(undefined, undefined, nextBasics, nextSecs, undefined);
    toastSuccess(mode === 'replace' ? 'Replaced CV draft with extracted details' : 'Merged extracted resume details');
  };

  // Insert bullet from Library into target item
  const handleApplyBulletFromLibrary = (bulletText: string) => {
    if (!bulletLibraryTarget) return;
    const { secIdx, itemIdx } = bulletLibraryTarget;
    const updated = [...sections];
    if (updated[secIdx]?.items?.[itemIdx]) {
      const cur = updated[secIdx].items[itemIdx].description || '';
      updated[secIdx].items[itemIdx].description = cur
        ? `${cur}\n• ${bulletText}`
        : `• ${bulletText}`;
      setSections(updated);
      triggerAutosave(undefined, undefined, undefined, updated, undefined);
    }
  };

  // Export Download Trigger
  const handleExport = async (fmt: string) => {
    setExportingFmt(fmt);
    setExportDropdownOpen(false);
    try {
      const blob = await apiClient.downloadBlob(`/api/cv/${cvId}/export/${fmt}`, 'POST');
      triggerBlobDownload(
        blob,
        `${(title || 'resume').toLowerCase().replace(/[^a-z0-9_-]/gi, '_')}.${fmt}`
      );
      toastSuccess(`Exported ${fmt.toUpperCase()} successfully`);
    } catch (err: any) {
      toastError(`Failed to export ${fmt.toUpperCase()}`, err.message);
    } finally {
      setExportingFmt(null);
    }
  };

  // Photo upload handler: accepts up to 600 KB and auto-compresses to < 100 KB
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    try {
      // Auto-compress and scale to strictly < 100 KB
      const { file: compressedFile, dataUrl, originalSizeKB, compressedSizeKB } =
        await compressImageTo100KB(rawFile);

      const updatedBasics = { ...basics, photoUrl: dataUrl };
      const updatedConfig = { ...config, showPhoto: true };
      setBasics(updatedBasics);
      setConfig(updatedConfig);
      triggerAutosave(undefined, undefined, updatedBasics, undefined, updatedConfig);
      toastSuccess(
        'Profile photo updated',
        originalSizeKB > 95
          ? `Optimized from ${originalSizeKB} KB to ${compressedSizeKB} KB`
          : undefined
      );

      // Upload to Cloudinary/storage in background
      try {
        const formData = new FormData();
        formData.append('file', compressedFile);
        const res = await fetch('/api/upload/photo', {
          method: 'POST',
          body: formData,
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.data?.photoUrl) {
            const cdnBasics = { ...basics, photoUrl: json.data.photoUrl };
            setBasics(cdnBasics);
            triggerAutosave(undefined, undefined, cdnBasics, undefined, undefined);
          }
        }
      } catch {
        // Local base64 dataUrl is already safely saved in state and DB
      }
    } catch (err: any) {
      toastError('Photo upload failed', err.message || 'Please select an image under 600 KB.');
    } finally {
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = () => {
    const updatedBasics = { ...basics, photoUrl: '' };
    setBasics(updatedBasics);
    triggerAutosave(undefined, undefined, updatedBasics, undefined, undefined);
    toastSuccess('Photo removed from CV');
  };

  // Save and Exit (redirect to My CVs / dashboard)
  const handleSaveAndExit = async () => {
    try {
      setSavingAndExiting(true);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      await apiClient.patch(`/api/cv/${cvId}`, {
        title,
        templateKey,
        data: {
          basics,
          sections,
        },
        config,
      });
      setSaveStatus('saved');
      toastSuccess('CV Saved', 'Your CV was saved successfully.');
      router.push('/dashboard');
    } catch (err: any) {
      toastError('Failed to save CV', err.message);
      setSavingAndExiting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <Spinner size="lg" className="text-primary-600" />
        <p className="text-sm font-medium text-slate-500">Loading CV Studio...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-3 sm:-m-6 lg:-m-8 bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Editor Top Navigation Bar */}
      <header className="h-14 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl px-2.5 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-30">
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
          <Link href="/dashboard" className="shrink-0">
            <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} className="px-2 sm:px-3">
              <span className="hidden sm:inline">Dashboard</span>
            </Button>
          </Link>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block shrink-0" />

          {/* Editable Document Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              triggerAutosave(e.target.value, undefined, undefined, undefined, undefined);
            }}
            placeholder="CV Title..."
            className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 bg-transparent border-0 border-b border-transparent hover:border-slate-300 focus:border-primary-500 focus:outline-none px-1 py-0.5 min-w-0 max-w-[130px] sm:max-w-xs truncate"
          />

          {/* Save Status Indicator */}
          {saveStatus === 'saving' && (
            <span className="hidden sm:flex text-xs text-slate-400 items-center gap-1 font-medium shrink-0">
              <Spinner size="sm" /> Saving...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="hidden sm:flex text-xs text-emerald-600 dark:text-emerald-400 items-center gap-1 font-medium shrink-0">
              <Check className="h-3.5 w-3.5 stroke-[3]" /> Saved
            </span>
          )}

          {/* Real-Time CV Strength Meter */}
          <div className="hidden md:block shrink-0">
            <CvStrengthMeter basics={basics} sections={sections} />
          </div>
        </div>

        {/* Topbar Action Buttons */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Undo / Redo History Controls (Always Reachable) */}
          <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="px-2 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors flex items-center gap-1 text-xs font-medium"
              title="Undo change (Ctrl+Z)"
              aria-label="Undo change"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="px-2 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 border-l border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1 text-xs font-medium"
              title="Redo change (Ctrl+Y)"
              aria-label="Redo change"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Desktop Quick Shortcuts (Moved into clean More menu on mobile) */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleFitToOnePage}
            leftIcon={<Sparkles className="h-3.5 w-3.5 text-amber-500" />}
            className="hidden lg:inline-flex text-xs font-semibold text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/60 hover:bg-amber-50 dark:hover:bg-amber-950/30"
            title="Auto-tune typography and spacing to fit neatly on 1 page"
          >
            Fit 1 Page
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setJobMatchModalOpen(true)}
            leftIcon={<Target className="h-3.5 w-3.5 text-emerald-600" />}
            className="hidden xl:inline-flex text-xs font-semibold text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
          >
            Match Job
          </Button>

          <Link href={`/cv/${cvId}/wizard`} className="hidden md:inline-flex">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Sparkles className="h-4 w-4 text-primary-600 dark:text-primary-400" />}
              className="text-xs font-semibold text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800 hover:bg-primary-50 dark:hover:bg-primary-950/40"
            >
              Wizard
            </Button>
          </Link>

          <Link href={`/cv/${cvId}/versions`} className="hidden lg:inline-flex">
            <Button variant="ghost" size="sm" leftIcon={<History className="h-4 w-4" />}>
              History
            </Button>
          </Link>

          {/* AI Tools Dropdown (Desktop) */}
          <div className="relative hidden md:block">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAiMenuOpen(!aiMenuOpen)}
              leftIcon={<Sparkles className="h-4 w-4 text-primary-600" />}
              rightIcon={<ChevronDown className="h-3 w-3" />}
            >
              AI Tools
            </Button>

            {aiMenuOpen && (
              <div
                className="absolute right-0 mt-1 w-56 rounded-xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 text-xs"
                onClick={() => setAiMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setJobMatchModalOpen(true)}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold"
                >
                  <Target className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Target Job ATS Match</span>
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => setSummaryModalOpen(true)}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary-500" />
                  <span>Improve Summary</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSkillsModalOpen(true)}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary-500" />
                  <span>Recommend Skills</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStrengthsModalOpen(true)}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary-500" />
                  <span>Suggest Strengths</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAtsModalOpen(true)}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary-500" />
                  <span>Run ATS Check</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateModalOpen(true)}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary-500" />
                  <span>Recommend Template</span>
                </button>
              </div>
            )}
          </div>

          {/* Share Modal Trigger */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShareModalOpen(true)}
            leftIcon={<Share2 className={isPublic ? 'h-4 w-4 text-emerald-500' : 'h-4 w-4'} />}
            className="px-2 sm:px-3"
            aria-label="Share CV"
          >
            <span className="hidden sm:inline">Share</span>
          </Button>

          {/* Export Dropdown */}
          <div className="relative">
            <Button
              variant="primary"
              size="sm"
              onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
              loading={Boolean(exportingFmt)}
              leftIcon={<Download className="h-4 w-4" />}
              rightIcon={<ChevronDown className="h-3 w-3 hidden sm:inline" />}
              className="px-2.5 sm:px-3"
            >
              <span className="hidden sm:inline">Export</span>
            </Button>

            {exportDropdownOpen && (
              <div
                className="absolute right-0 mt-1 w-48 rounded-xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 text-xs font-medium"
                onClick={() => setExportDropdownOpen(false)}
              >
                {['pdf', 'docx', 'png', 'jpg'].map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => handleExport(fmt)}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-300 uppercase"
                  >
                    <span>Download {fmt}</span>
                    <span className="text-[10px] text-slate-400">.{fmt}</span>
                  </button>
                ))}
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={async () => {
                    setExportDropdownOpen(false);
                    const shared = await sharePdfFileViaNativeSheet(cvId, title);
                    if (!shared) {
                      handleExport('pdf');
                    }
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-primary-600 dark:text-primary-400 font-semibold"
                >
                  <span>Share PDF to Apps</span>
                  <Share2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Save & Exit to My CVs Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleSaveAndExit}
            loading={savingAndExiting}
            leftIcon={<Save className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
            className="font-semibold text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-nowrap px-2 sm:px-3"
            title="Save changes and return to My CVs"
          >
            <span className="hidden sm:inline">Save &amp; Close</span>
            <span className="sm:hidden">Save</span>
          </Button>

          {/* Compact More Menu (Mobile & Tablet tools: Wizard, History, AI Tools, ATS Check) */}
          <div className="relative md:hidden">
            <button
              type="button"
              onClick={() => setMobileMoreOpen((v) => !v)}
              aria-label="More tools"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            {mobileMoreOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMobileMoreOpen(false)} />
                <div
                  className="absolute right-0 mt-1 w-56 rounded-xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 text-xs"
                  onClick={() => setMobileMoreOpen(false)}
                >
                  <Link
                    href={`/cv/${cvId}/wizard`}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-primary-600 dark:text-primary-400 font-semibold"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Open Step Wizard</span>
                  </Link>
                  <Link
                    href={`/cv/${cvId}/versions`}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>Version History</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setJobMatchModalOpen(true)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold"
                  >
                    <Target className="h-3.5 w-3.5" />
                    <span>Match Job ATS</span>
                  </button>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    type="button"
                    onClick={() => setAtsModalOpen(true)}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-primary-500" />
                    <span>Run ATS Check</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryModalOpen(true)}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-primary-500" />
                    <span>AI Improve Summary</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Primary 2-Tab Bar (Strictly ONLY 2 Tabs: Content & Sections vs Design & Preview) */}
      <div className="lg:hidden grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('content')}
          className={`py-2.5 px-3 font-bold text-xs uppercase tracking-wider border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
            activeTab === 'content'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400 bg-primary-50/40 dark:bg-primary-950/20'
              : 'border-transparent text-slate-500'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>1. Content &amp; Sections</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('style')}
          className={`py-2.5 px-3 font-bold text-xs uppercase tracking-wider border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
            activeTab === 'style'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400 bg-primary-50/40 dark:bg-primary-950/20'
              : 'border-transparent text-slate-500'
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          <span>2. Design &amp; Preview</span>
        </button>
      </div>

      {/* Mobile Tab 2: Dedicated PicsArt-Style Live Design & Preview Studio */}
      {activeTab === 'style' && (
        <MobileDesignStudio
          config={config}
          templateKey={templateKey}
          templateName={getTemplate(templateKey)?.name || templateKey}
          supportsPhoto={supportsPhoto}
          data={{ basics, sections }}
          onChangeConfig={handleConfigChange}
          onOpenTemplateSwitcher={() => setTemplateSwitcherOpen(true)}
          onFitToOnePage={handleFitToOnePage}
          undoCount={undoStack.length}
          redoCount={redoStack.length}
          onUndo={handleUndo}
          onRedo={handleRedo}
        />
      )}

      {/* Main Editor Workspace (Full Split on Desktop lg:, Content Tab on Mobile) */}
      <div
        className={`flex-1 flex overflow-hidden ${
          activeTab === 'style' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        {/* Left Form Editor Panel (44% on desktop) */}
        <div className="w-full lg:w-[44%] h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
          {/* Desktop 2-Tab Bar: Content & Sections vs Design & Style */}
          <div className="hidden lg:flex border-b border-slate-200 dark:border-slate-800 px-6 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
            <button
              type="button"
              onClick={() => setActiveTab('content')}
              className={`py-3.5 px-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'content'
                  ? 'border-primary-600 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>Content &amp; Sections</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('style')}
              className={`py-3.5 px-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'style'
                  ? 'border-primary-600 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Palette className="h-4 w-4" />
              <span>Design &amp; Preview</span>
            </button>
          </div>

          {/* Form Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {activeTab === 'content' ? (
              <div className="space-y-6">
                {/* Personal Basics Card */}
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Contact &amp; Header Details
                    </h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPasteModalOpen(true)}
                      leftIcon={<Sparkles className="h-3.5 w-3.5 text-primary-600" />}
                      className="text-xs h-7 px-2.5 border-primary-200 dark:border-primary-800 text-primary-700 dark:text-primary-300"
                    >
                      Paste Old CV (AI Auto-Fill)
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Full Name"
                      value={basics.fullName || ''}
                      onChange={(e) => handleBasicsChange('fullName', e.target.value)}
                    />
                    <Input
                      label="Job Title / Headline"
                      placeholder="e.g. Full Stack Developer | Product Designer"
                      value={basics.headline || ''}
                      onChange={(e) => handleBasicsChange('headline', e.target.value)}
                    />
                    <Input
                      label="Email"
                      value={basics.email || ''}
                      onChange={(e) => handleBasicsChange('email', e.target.value)}
                    />
                    <Input
                      label="Phone"
                      value={basics.phone || ''}
                      onChange={(e) => handleBasicsChange('phone', e.target.value)}
                    />
                    <Input
                      label="Location"
                      value={basics.location || ''}
                      onChange={(e) => handleBasicsChange('location', e.target.value)}
                    />
                    <Input
                      label="Website / Portfolio"
                      value={basics.website || ''}
                      onChange={(e) => handleBasicsChange('website', e.target.value)}
                    />
                    <Input
                      label="LinkedIn Profile"
                      value={basics.linkedin || ''}
                      onChange={(e) => handleBasicsChange('linkedin', e.target.value)}
                      className="sm:col-span-2"
                    />
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Professional Summary
                      </label>
                      <button
                        type="button"
                        onClick={() => setSummaryModalOpen(true)}
                        className="text-xs font-medium text-primary-600 dark:text-primary-400 flex items-center gap-1 hover:underline"
                      >
                        <Sparkles className="h-3 w-3" /> AI Improve
                      </button>
                    </div>
                    <Textarea
                      rows={3}
                      value={basics.summary || ''}
                      onChange={(e) => handleBasicsChange('summary', e.target.value)}
                    />
                  </div>
                </div>

                {/* Profile Photo Upload & Positioning Card (Only for Photo Templates) */}
                {supportsPhoto && (
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Camera className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Profile Photo (Optional)
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                      Max 100 KB
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    {/* Photo Thumbnail */}
                    <div className="relative shrink-0">
                      <div
                        className={`w-20 h-20 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden flex items-center justify-center ${
                          (config.photoShape || 'rounded') === 'circle'
                            ? 'rounded-full'
                            : (config.photoShape || 'rounded') === 'square'
                            ? 'rounded-none'
                            : 'rounded-xl'
                        }`}
                      >
                        {basics.photoUrl ? (
                          <img
                            src={basics.photoUrl}
                            alt="Candidate Profile"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                        )}
                      </div>

                      {basics.photoUrl && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          title="Remove photo"
                          className="absolute -top-1 -right-1 p-1 bg-rose-500 text-white rounded-full hover:bg-rose-600 shadow-sm transition-colors"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {/* Upload Controls */}
                    <div className="flex-1 space-y-2 text-center sm:text-left">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => photoInputRef.current?.click()}
                          leftIcon={<UploadCloud className="h-4 w-4 text-primary-600" />}
                          className="text-xs"
                        >
                          {basics.photoUrl ? 'Change Photo' : 'Upload Photo'}
                        </Button>

                        {authUser?.avatarUrl && authUser.avatarUrl !== basics.photoUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              handleBasicsChange('photoUrl', authUser.avatarUrl);
                              handleConfigChange('showPhoto', true);
                              toastSuccess('Applied account avatar to CV');
                            }}
                            className="text-xs text-slate-600 dark:text-slate-400"
                          >
                            Use Account Avatar
                          </Button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        PNG, JPEG, or WebP up to 600 KB (auto-compressed to &lt; 100 KB). Photo automatically adjusts to your chosen position.
                      </p>
                    </div>
                  </div>

                  {/* Positioning & Shape Controls */}
                  {basics.photoUrl && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Photo Position on CV
                        </span>
                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                          {(['left', 'center', 'right'] as const).map((pos) => (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => handleConfigChange('photoPosition', pos)}
                              className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                                (config.photoPosition || 'right') === pos
                                  ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-xs font-semibold'
                                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                              }`}
                            >
                              {pos}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Photo Shape
                        </span>
                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                          {(['circle', 'rounded', 'square'] as const).map((shp) => (
                            <button
                              key={shp}
                              type="button"
                              onClick={() => handleConfigChange('photoShape', shp)}
                              className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                                (config.photoShape || 'rounded') === shp
                                  ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-xs font-semibold'
                                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                              }`}
                            >
                              {shp}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                          Display photo on CV
                        </span>
                        <Switch
                          checked={config.showPhoto}
                          onChange={(checked) => handleConfigChange('showPhoto', checked)}
                        />
                      </div>
                    </div>
                  )}
                </div>
                )}

                {/* Draggable Sections */}
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={sections.map((s) => s.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-4">
                      {sections.map((section, secIdx) => (
                        <SortableSectionItem
                          key={section.id}
                          section={section}
                          onToggleVisible={() => toggleSectionVisibility(section.id)}
                          onDelete={() => setSectionToDelete(section.id)}
                          onMoveUp={() => handleMoveSection(secIdx, 'up')}
                          onMoveDown={() => handleMoveSection(secIdx, 'down')}
                          canMoveUp={secIdx > 0}
                          canMoveDown={secIdx < sections.length - 1}
                        >
                          {(() => {
                            const updateSectionPatch = (patch: Record<string, any>) => {
                              const updatedSecs = [...sections];
                              updatedSecs[secIdx] = { ...updatedSecs[secIdx], ...patch };
                              setSections(updatedSecs);
                              triggerAutosave(undefined, undefined, undefined, updatedSecs, undefined);
                            };
                            const setItems = (nextItems: any[]) => updateSectionPatch({ items: nextItems });
                            const setStyle = (style: SectionDisplayStyle) =>
                              updateSectionPatch({ displayStyle: style });
                            const activeHeadline =
                              (basics as any).headline ||
                              sections.find((s) => s.type === 'experience')?.items?.[0]?.role ||
                              '';

                            return (
                              <div className="space-y-3">
                                {/* Section Heading Rename Bar */}
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                                    Heading:
                                  </span>
                                  <input
                                    type="text"
                                    value={section.title || ''}
                                    onChange={(e) => updateSectionPatch({ title: e.target.value })}
                                    className="flex-1 min-w-0 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                                    placeholder="Section heading..."
                                  />
                                </div>

                                {section.type === 'experience' && (
                                  <ExperienceSectionEditor
                                    items={section.items || []}
                                    onChange={setItems}
                                    displayStyle={section.displayStyle}
                                    onDisplayStyleChange={setStyle}
                                    onOpenBulletLibrary={(itemIdx) => {
                                      setBulletLibraryTarget({
                                        secIdx,
                                        itemIdx,
                                        role: section.items?.[itemIdx]?.role,
                                      });
                                      setBulletLibraryOpen(true);
                                    }}
                                    onOpenAiBullets={(itemIdx) => {
                                      const item = section.items?.[itemIdx];
                                      setActiveBulletTarget({
                                        sectionId: section.id,
                                        itemIndex: itemIdx,
                                        role: item?.role || '',
                                        company: item?.company || '',
                                        description: item?.description || '',
                                      });
                                      setBulletsModalOpen(true);
                                    }}
                                  />
                                )}

                                {section.type === 'education' && (
                                  <EducationSectionEditor
                                    items={section.items || []}
                                    onChange={setItems}
                                    displayStyle={section.displayStyle}
                                    onDisplayStyleChange={setStyle}
                                  />
                                )}

                                {section.type === 'skills' && (
                                  <SkillsSectionEditor
                                    items={section.items || []}
                                    onChange={setItems}
                                    displayStyle={section.displayStyle}
                                    onDisplayStyleChange={setStyle}
                                    showSkillLevels={
                                      config.showSkillLevels !== undefined
                                        ? config.showSkillLevels
                                        : (section.items || []).some((sk: any) => Boolean(sk?.level))
                                    }
                                    onToggleSkillLevels={(show) => handleConfigChange('showSkillLevels', show)}
                                    headline={activeHeadline}
                                    onOpenAiModal={() => setSkillsModalOpen(true)}
                                  />
                                )}

                                {section.type === 'projects' && (
                                  <ProjectsSectionEditor
                                    items={section.items || []}
                                    onChange={setItems}
                                    displayStyle={section.displayStyle}
                                    onDisplayStyleChange={setStyle}
                                    onOpenAiProjectBullets={(itemIdx) => {
                                      const item = section.items?.[itemIdx];
                                      setActiveBulletTarget({
                                        sectionId: section.id,
                                        itemIndex: itemIdx,
                                        role: item?.name || 'Project',
                                        company: 'Project',
                                        description: item?.description || '',
                                      });
                                      setBulletsModalOpen(true);
                                    }}
                                  />
                                )}

                                {(section.type === 'certifications' || section.type === 'awards') && (
                                  <CredentialsSectionEditor
                                    type={section.type}
                                    items={section.items || []}
                                    onChange={setItems}
                                    displayStyle={section.displayStyle}
                                    onDisplayStyleChange={setStyle}
                                  />
                                )}

                                {section.type === 'languages' && (
                                  <LanguagesSectionEditor
                                    items={section.items || []}
                                    onChange={setItems}
                                    displayStyle={section.displayStyle}
                                    onDisplayStyleChange={setStyle}
                                  />
                                )}

                                {section.type === 'strengths' && (
                                  <StrengthsSectionEditor
                                    items={section.items || []}
                                    onChange={setItems}
                                    displayStyle={section.displayStyle}
                                    onDisplayStyleChange={setStyle}
                                    headline={activeHeadline}
                                    onOpenAiModal={() => setStrengthsModalOpen(true)}
                                  />
                                )}

                                {section.type === 'interests' && (
                                  <InterestsSectionEditor
                                    items={section.items || []}
                                    onChange={setItems}
                                    displayStyle={section.displayStyle}
                                    onDisplayStyleChange={setStyle}
                                    headline={activeHeadline}
                                  />
                                )}

                                {section.type === 'references' && (
                                  <ReferencesSectionEditor
                                    items={section.items || []}
                                    onChange={setItems}
                                  />
                                )}

                                {section.type === 'custom' && (
                                  <CustomSectionEditor
                                    title={section.title || ''}
                                    items={section.items || []}
                                    onChange={setItems}
                                    displayStyle={section.displayStyle}
                                    onDisplayStyleChange={setStyle}
                                  />
                                )}
                              </div>
                            );
                          })()}
                        </SortableSectionItem>
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>

                {/* Add Section Buttons Bar */}
                <div className="pt-2">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Insert Additional Section:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'experience',
                      'education',
                      'skills',
                      'strengths',
                      'projects',
                      'certifications',
                      'languages',
                      'interests',
                      'references',
                      'awards',
                      'custom',
                    ].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleAddSection(type)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors capitalize"
                      >
                        + {type}
                      </button>
                    ))}
                  </div>
                </div>
                {/* Mobile Bottom CTA inside Content Tab to jump directly into Design & Preview */}
                <div className="lg:hidden pt-2 pb-4">
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => setActiveTab('style')}
                    leftIcon={<Palette className="h-4 w-4" />}
                    className="w-full"
                  >
                    Open Design &amp; Live Preview
                  </Button>
                </div>
              </div>
            ) : (
              /* STYLE TAB CONTENT (Desktop Split Inspector) */
              <div className="space-y-6">
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Typography &amp; Layout Styles
                  </h3>

                  {/* 1-Click Fit to 1 Page Optimizer Card */}
                  <div className="p-3.5 rounded-xl border border-primary-200 dark:border-primary-900 bg-primary-50/50 dark:bg-primary-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <h4 className="text-xs font-bold text-primary-900 dark:text-primary-100 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-primary-600" />
                        1-Click &quot;Fit to 1 Page&quot; Smart Optimizer
                      </h4>
                      <p className="text-[11px] text-primary-700 dark:text-primary-300">
                        Automatically tunes font size, line-height, and padding scale to compress or balance your CV content onto 1 page.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={handleFitToOnePage}
                      className="shrink-0 text-xs shadow-xs"
                    >
                      Fit to 1 Page
                    </Button>
                  </div>

                  {/* Visual Template Switcher (108+ Designs) */}
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                        Active Resume Design
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate block">
                        {getTemplate(templateKey)?.name || templateKey}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setTemplateSwitcherOpen(true)}
                      leftIcon={<LayoutGrid className="h-3.5 w-3.5 text-primary-600" />}
                      className="text-xs font-semibold shrink-0"
                    >
                      Browse Templates
                    </Button>
                  </div>

                  {/* Font Family (18 Professional Fonts) */}
                  <Select
                    label="Font Family"
                    value={config.fontFamily}
                    onChange={(e) => handleConfigChange('fontFamily', e.target.value, true)}
                    options={CV_FONT_OPTIONS.map((f) => ({ label: f.label, value: f.value }))}
                  />

                  {/* Font Size Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span>Base Font Size</span>
                      <span className="text-primary-600 font-bold">{config.fontSizePt} pt</span>
                    </div>
                    <input
                      type="range"
                      min="8"
                      max="14"
                      step="0.5"
                      value={config.fontSizePt}
                      onChange={(e) => handleConfigChange('fontSizePt', parseFloat(e.target.value), false)}
                      className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary-600"
                    />
                  </div>

                  {/* Primary Color Picker & Swatches */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                      Primary Accent Color
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={config.primaryColor}
                        onChange={(e) => handleConfigChange('primaryColor', e.target.value, false)}
                        className="h-10 w-10 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer p-0.5 bg-transparent"
                      />
                      <Input
                        value={config.primaryColor}
                        onChange={(e) => handleConfigChange('primaryColor', e.target.value, false)}
                        placeholder="#2563EB"
                        className="font-mono text-xs flex-1"
                      />
                    </div>
                    {/* Color Swatch Presets */}
                    <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                      {CV_COLOR_SWATCHES.map((swatch) => (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => handleConfigChange('primaryColor', swatch.hex, true)}
                          className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                            config.primaryColor.toLowerCase() === swatch.hex.toLowerCase()
                              ? 'border-slate-900 dark:border-white ring-2 ring-primary-500 scale-105'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                          title={swatch.label}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Body Text Alignment & Section Heading Style */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                        Body Text Alignment
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { key: 'left', label: 'Left' },
                            { key: 'justify', label: 'Justify' },
                            { key: 'center', label: 'Center' },
                          ] as const
                        ).map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handleConfigChange('textAlign', item.key, true)}
                            className={`py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                              (config.textAlign || 'left') === item.key
                                ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 font-semibold'
                                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                        Section Heading Style
                      </span>
                      <Select
                        value={config.headingStyle || 'uppercase'}
                        onChange={(e) => handleConfigChange('headingStyle', e.target.value, true)}
                        options={[
                          { label: 'UPPERCASE', value: 'uppercase' },
                          { label: 'Title Case', value: 'capitalize' },
                          { label: 'Underlined Accent', value: 'underlined' },
                          { label: 'Left Border Accent', value: 'bordered' },
                        ]}
                      />
                    </div>
                  </div>

                  {/* Document Spacing Scale */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span>Document Spacing Scale</span>
                      <span className="text-primary-600 font-bold">{config.spacingScale}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.8"
                      max="1.2"
                      step="0.05"
                      value={config.spacingScale}
                      onChange={(e) => handleConfigChange('spacingScale', parseFloat(e.target.value), false)}
                      className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary-600"
                    />
                  </div>

                  {/* Line Height / Text Density */}
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                      Text Line Spacing
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'Compact', val: 1.3 },
                        { label: 'Standard', val: 1.45 },
                        { label: 'Relaxed', val: 1.65 },
                      ].map((item) => (
                        <button
                          key={item.val}
                          type="button"
                          onClick={() => handleConfigChange('lineHeight', item.val)}
                          className={`py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                            ((config as any).lineHeight || 1.45) === item.val
                              ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 font-semibold'
                              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Photo Styling Controls (Only for Photo Templates) */}
                  {supportsPhoto && (
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                          Profile Photo Display
                        </span>
                        <span className="text-[11px] text-slate-400 block">
                          Toggle and adjust photo position &amp; shape on document
                        </span>
                      </div>
                      <Switch
                        checked={config.showPhoto}
                        onChange={(checked) => handleConfigChange('showPhoto', checked)}
                      />
                    </div>

                    {config.showPhoto && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block">
                            Position
                          </label>
                          <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                            {(['left', 'center', 'right'] as const).map((pos) => (
                              <button
                                key={pos}
                                type="button"
                                onClick={() => handleConfigChange('photoPosition', pos)}
                                className={`flex-1 py-1 text-xs font-medium rounded capitalize ${
                                  (config.photoPosition || 'right') === pos
                                    ? 'bg-primary-50 dark:bg-primary-950 text-primary-700 dark:text-primary-300 font-semibold'
                                    : 'text-slate-500'
                                }`}
                              >
                                {pos}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block">
                            Shape
                          </label>
                          <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                            {(['circle', 'rounded', 'square'] as const).map((shp) => (
                              <button
                                key={shp}
                                type="button"
                                onClick={() => handleConfigChange('photoShape', shp)}
                                className={`flex-1 py-1 text-xs font-medium rounded capitalize ${
                                  (config.photoShape || 'rounded') === shp
                                    ? 'bg-primary-50 dark:bg-primary-950 text-primary-700 dark:text-primary-300 font-semibold'
                                    : 'text-slate-500'
                                }`}
                              >
                                {shp}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  )}

                  {/* Page Size Radio */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                      Export Page Format
                    </label>
                    <div className="flex gap-4">
                      {['A4', 'LETTER'].map((sz) => (
                        <label key={sz} className="flex items-center gap-2 cursor-pointer text-xs">
                          <input
                            type="radio"
                            name="pageSize"
                            value={sz}
                            checked={config.pageSize === sz}
                            onChange={() => handleConfigChange('pageSize', sz as any)}
                            className="text-primary-600 focus:ring-primary-500"
                          />
                          <span>{sz} Standard</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Live Preview Panel (56% on desktop) */}
        <div className="hidden lg:flex w-full lg:w-[56%] h-full flex-col bg-slate-200/80 dark:bg-slate-950/80 overflow-hidden">
          {/* Preview Toolbar */}
          <div className="h-12 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between shrink-0 select-none z-10">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <FileText className="h-4 w-4 text-primary-600" />
              <span className="hidden sm:inline">Preview:</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {zoomMode === 'fit-page'
                  ? 'Fit Page'
                  : zoomMode === 'fit-width'
                  ? 'Fit Width'
                  : `${Math.round(scale * 100)}%`}
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={handleSetFitPage}
                className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                  zoomMode === 'fit-page'
                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title="Fit whole page in view"
              >
                Fit Page
              </button>

              <button
                type="button"
                onClick={handleSetFitWidth}
                className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                  zoomMode === 'fit-width'
                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title="Fit to pane width"
              >
                Fit Width
              </button>

              <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block" />

              <div className="flex items-center border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={scale <= 0.35}
                  className="p-1.5 sm:px-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  title="Zoom Out"
                  aria-label="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleSet100}
                  className="px-2 text-[11px] font-mono text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-x border-slate-200 dark:border-slate-800"
                  title="Reset to 100%"
                >
                  {Math.round(scale * 100)}%
                </button>

                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={scale >= 1.75}
                  className="p-1.5 sm:px-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  title="Zoom In"
                  aria-label="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block" />

              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveAndExit}
                loading={savingAndExiting}
                leftIcon={<Save className="h-3.5 w-3.5" />}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs whitespace-nowrap shadow-xs h-7 px-2.5 sm:px-3"
                title="Save CV and return to My CVs"
              >
                Save CV
              </Button>
            </div>
          </div>

          {/* Interactive Document Viewport (Instant 60fps Live Renderer) */}
          <div
            ref={previewScrollRef}
            className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center items-start relative scroll-smooth"
          >
            <div className="shadow-2xl rounded-sm overflow-hidden bg-white shrink-0">
              <LiveCvCanvas
                templateKey={templateKey}
                data={{ basics, sections }}
                config={config}
                scale={scale}
                showPageBreakGuide={true}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Share Modal */}
      <ShareCvModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        cv={{
          id: cvId,
          title,
          isPublic,
          publicSlug,
          publicAllowPdf: config.publicAllowPdf,
          publicHideContact: config.publicHideContact,
        }}
        onUpdated={(patch) => {
          setIsPublic(patch.isPublic);
          setPublicSlug(patch.publicSlug);
          if (patch.publicAllowPdf !== undefined || patch.publicHideContact !== undefined) {
            setConfig((prev) => ({
              ...prev,
              ...(patch.publicAllowPdf !== undefined ? { publicAllowPdf: patch.publicAllowPdf } : {}),
              ...(patch.publicHideContact !== undefined ? { publicHideContact: patch.publicHideContact } : {}),
            }));
          }
        }}
      />

      {/* Confirm Delete Section Dialog */}
      <ConfirmDialog
        isOpen={Boolean(sectionToDelete)}
        onClose={() => setSectionToDelete(null)}
        onConfirm={confirmDeleteSection}
        title="Delete this section?"
        description="Are you sure you want to remove this entire section and its entries from your CV?"
        confirmLabel="Delete Section"
        variant="danger"
      />

      {/* AI Modals with Full CV & Template Context */}
      {(() => {
        const editorCvCtx = buildCvContext({ basics, sections, templateKey });
        return (
          <>
            <PasteResumeModal
              isOpen={pasteModalOpen}
              onClose={() => setPasteModalOpen(false)}
              templateKey={templateKey}
              onApply={handleApplyParsedResume}
            />

            <ImproveSummaryModal
              isOpen={summaryModalOpen}
              onClose={() => setSummaryModalOpen(false)}
              currentSummary={basics.summary || ''}
              cvContext={editorCvCtx}
              onApply={(text) => handleBasicsChange('summary', text)}
            />

            {activeBulletTarget && (
              <ImproveBulletsModal
                isOpen={bulletsModalOpen}
                onClose={() => {
                  setBulletsModalOpen(false);
                  setActiveBulletTarget(null);
                }}
                currentDescription={activeBulletTarget.description}
                role={activeBulletTarget.role}
                company={activeBulletTarget.company}
                cvContext={editorCvCtx}
                onApply={(bullet) => {
                  const { sectionId, itemIndex } = activeBulletTarget;
                  const updated = [...sections];
                  const sec = updated.find((s) => s.id === sectionId);
                  if (sec && sec.items[itemIndex]) {
                    const cur = sec.items[itemIndex].description || '';
                    sec.items[itemIndex].description = cur ? `${cur}\n• ${bullet}` : `• ${bullet}`;
                    setSections(updated);
                    triggerAutosave(undefined, undefined, undefined, updated, undefined);
                  }
                }}
              />
            )}

            <ImproveSkillsModal
              isOpen={skillsModalOpen}
              onClose={() => setSkillsModalOpen(false)}
              currentSkills={
                sections.find((s) => s.type === 'skills')?.items?.map((it: any) => it.name) || []
              }
              cvContext={editorCvCtx}
              onAddSkill={(skill) => {
                const updated = [...sections];
                let skillSec = updated.find((s) => s.type === 'skills');
                if (!skillSec) {
                  skillSec = {
                    id: `skills-${Date.now()}`,
                    type: 'skills',
                    title: 'Skills',
                    visible: true,
                    items: [],
                  };
                  updated.push(skillSec);
                }
                if (!skillSec.items.some((i: any) => i.name.toLowerCase() === skill.name.toLowerCase())) {
                  skillSec.items.push({
                    name: skill.name,
                    level: config.showSkillLevels ? skill.level || 'intermediate' : null,
                  });
                  setSections(updated);
                  triggerAutosave(undefined, undefined, undefined, updated, undefined);
                }
              }}
            />

            <SuggestStrengthsModal
              isOpen={strengthsModalOpen}
              onClose={() => setStrengthsModalOpen(false)}
              currentStrengths={
                sections.find((s) => s.type === 'strengths')?.items?.map((st: any) => st.title || st.name) || []
              }
              cvContext={editorCvCtx}
              onAddStrength={(strength) => {
                const updated = [...sections];
                let strSec = updated.find((s) => s.type === 'strengths');
                if (!strSec) {
                  strSec = {
                    id: `strengths-${Date.now()}`,
                    type: 'strengths',
                    title: 'Strengths & Highlights',
                    visible: true,
                    items: [],
                  };
                  updated.push(strSec);
                }
                if (!strSec.items.some((i: any) => (i.title || i.name || '').toLowerCase() === strength.title.toLowerCase())) {
                  strSec.items.push(strength);
                  setSections(updated);
                  triggerAutosave(undefined, undefined, undefined, updated, undefined);
                }
              }}
            />

            <AtsCheckModal
              isOpen={atsModalOpen}
              onClose={() => setAtsModalOpen(false)}
              cvId={cvId}
            />

            <TemplateRecommendModal
              isOpen={templateModalOpen}
              onClose={() => setTemplateModalOpen(false)}
              onSelectTemplate={(key) => {
                const nextSupportsPhoto = templateSupportsPhoto(key);
                const nextConfig = {
                  ...config,
                  showPhoto: nextSupportsPhoto,
                };
                setTemplateKey(key);
                setSupportsPhoto(nextSupportsPhoto);
                setConfig(nextConfig);
                triggerAutosave(undefined, key, undefined, undefined, nextConfig);
                const tplName = getTemplate(key)?.name || key;
                toastSuccess(`Switched to template: ${tplName}`);
              }}
            />

            {/* Target Job ATS Match Scanner */}
            <JobMatchModal
              isOpen={jobMatchModalOpen}
              onClose={() => setJobMatchModalOpen(false)}
              cvContext={editorCvCtx}
              onApplyFix={(sectionLabel, text) => {
                if (/headline|title/i.test(sectionLabel)) {
                  handleBasicsChange('headline', text);
                } else {
                  handleBasicsChange('summary', text);
                }
              }}
              onAddSkill={(skillName) => {
                const updated = [...sections];
                let skillSec = updated.find((s) => s.type === 'skills');
                if (!skillSec) {
                  skillSec = {
                    id: `skills-${Date.now()}`,
                    type: 'skills',
                    title: 'Skills',
                    visible: true,
                    items: [],
                  };
                  updated.push(skillSec);
                }
                if (!skillSec.items.some((i: any) => (i.name || '').toLowerCase() === skillName.toLowerCase())) {
                  skillSec.items.push({ name: skillName, level: null });
                  setSections(updated);
                  triggerAutosave(undefined, undefined, undefined, updated, undefined);
                }
              }}
            />

            {/* Visual Template Switcher Modal */}
            <TemplateSwitcherModal
              isOpen={templateSwitcherOpen}
              onClose={() => setTemplateSwitcherOpen(false)}
              currentTemplateKey={templateKey}
              onSelectTemplate={(key, meta) => {
                const tplDef = getTemplate(key);
                const nextDefaults = meta?.defaultConfig || tplDef?.defaultConfig;
                const nextHints = meta?.layoutHints || tplDef?.layoutHints;
                const nextSupportsPhoto =
                  meta?.supportsPhoto !== undefined
                    ? Boolean(meta.supportsPhoto)
                    : templateSupportsPhoto(key);
                const nextConfig = {
                  ...config,
                  primaryColor: nextDefaults?.primaryColor || config.primaryColor,
                  fontFamily: nextDefaults?.fontFamily || config.fontFamily,
                  ...(nextDefaults?.photoPosition ? { photoPosition: nextDefaults.photoPosition } : {}),
                  ...(nextHints ? { layoutHints: nextHints } : { layoutHints: undefined }),
                  showPhoto: nextSupportsPhoto,
                };
                setTemplateKey(key);
                setSupportsPhoto(nextSupportsPhoto);
                setConfig(nextConfig);
                triggerAutosave(undefined, key, undefined, undefined, nextConfig);
                toastSuccess(`Switched to ${meta?.name || tplDef?.name || key}`);
              }}
            />
          </>
        );
      })()}

      {/* Prewritten Bullet Library Modal */}
      <BulletLibraryModal
        isOpen={bulletLibraryOpen}
        onClose={() => {
          setBulletLibraryOpen(false);
          setBulletLibraryTarget(null);
        }}
        defaultRole={bulletLibraryTarget?.role || (basics as any).headline || ''}
        onSelectBullet={handleApplyBulletFromLibrary}
      />
    </div>
  );
}
