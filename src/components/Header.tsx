import {
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Home,
  Info,
  LogOut,
  Monitor,
  MonitorSmartphone,
  Moon,
  Smartphone,
  Sparkles,
  Sun,
  User as UserIcon,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { SOUND_MUTE_EVENT, isSoundMuted, setSoundMuted } from '../lib/soundEffects';
import type {
  DeviceFitMode,
  DisplayPrefs,
  EducationTrackPref,
  FontScale,
  ReadingTheme,
  ReligionTrack,
} from '../lib/displayPrefs';
import type { StudentShowcaseSnapshot } from '../lib/studentBadgeShowcase';
import type { ActiveView, StudentProfile } from '../types';
import { StudentBadgeHalo } from './StudentBadgeHalo';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  user: User | null;
  authLoading: boolean;
  activeStudent: StudentProfile | null;
  studentsCount: number;
  displayPrefs: DisplayPrefs;
  onChangeDisplayPrefs: (next: DisplayPrefs) => void;
  onOpenStudents: () => void;
  onOpenShowcase?: () => void;
  onOpenAbout: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  showcaseSnapshot?: StudentShowcaseSnapshot | null;
}

const NAV_ITEMS: { id: ActiveView; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: 'home', label: 'الرئيسية', shortLabel: 'الرئيسية', icon: Home },
  { id: 'grades', label: 'الصفوف', shortLabel: 'الصفوف', icon: GraduationCap },
  { id: 'studybook', label: 'ذاكرلي', shortLabel: 'ذاكرلي', icon: BookMarked },
  { id: 'bank', label: 'بنك الأسئلة', shortLabel: 'الأسئلة', icon: BookOpen },
  { id: 'exams', label: 'الاختبارات', shortLabel: 'الاختبارات', icon: ClipboardCheck },
  { id: 'progress', label: 'المتابعة', shortLabel: 'المتابعة', icon: BarChart3 },
];

export function Header({
  activeView,
  onNavigate,
  user,
  authLoading,
  activeStudent,
  studentsCount,
  displayPrefs,
  onChangeDisplayPrefs,
  onOpenStudents,
  onOpenShowcase,
  onOpenAbout,
  onSignIn,
  onSignOut,
  showcaseSnapshot,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const [soundMuted, setSoundMutedState] = useState<boolean>(() => isSoundMuted());
  const menuRef = useRef<HTMLDivElement>(null);
  const displayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMuteChange = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      setSoundMutedState(typeof detail === 'boolean' ? detail : isSoundMuted());
    };
    window.addEventListener(SOUND_MUTE_EVENT, onMuteChange);
    return () => window.removeEventListener(SOUND_MUTE_EVENT, onMuteChange);
  }, []);

  const toggleGlobalSound = () => {
    const next = !soundMuted;
    setSoundMutedState(next);
    setSoundMuted(next);
  };

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (displayRef.current && !displayRef.current.contains(e.target as Node)) {
        setDisplayOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const parentFirstName =
    user?.displayName?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || 'ولي الأمر';
  const activeLabel = activeStudent ? activeStudent.name.trim().split(/\s+/)[0] : parentFirstName;
  const showAccountMenu = Boolean(user || activeStudent || studentsCount > 0);
  const forceMobile = displayPrefs.deviceFit === 'mobile';

  const setFit = (deviceFit: DeviceFitMode) =>
    onChangeDisplayPrefs({ ...displayPrefs, deviceFit });
  const setTheme = (theme: ReadingTheme) =>
    onChangeDisplayPrefs({ ...displayPrefs, theme });
  const setFontScale = (fontScale: FontScale) =>
    onChangeDisplayPrefs({ ...displayPrefs, fontScale });
  const setReligionTrack = (religionTrack: ReligionTrack) =>
    onChangeDisplayPrefs({ ...displayPrefs, religionTrack });
  const setEducationTrack = (educationTrack: EducationTrackPref) =>
    onChangeDisplayPrefs({
      ...displayPrefs,
      educationTrack,
      ...(educationTrack === 'azhar' ? { religionTrack: 'islam' as const } : {}),
    });

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-border-hairline no-print">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Brand logo (opens About & updates) + wordmark (goes Home) */}
          <div className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 md:flex-initial">
            <button
              type="button"
              onClick={onOpenAbout}
              aria-label="عن التطبيق والمطور والتحديثات"
              title="عن البرنامج ومعلومات المطور والتحديثات"
              className="rounded-lg p-0.5 hover:ring-2 hover:ring-accent/35 hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0 focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <img
                src="/pwa-192x192.png"
                alt="أيقونة سؤال وجواب - الإدريسي"
                width={32}
                height={32}
                referrerPolicy="no-referrer"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover block shadow-xs"
              />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-sm sm:text-xl font-extrabold tracking-tight text-[#15489E] hover:opacity-90 transition-opacity truncate min-w-0 cursor-pointer text-right"
            >
              <span className="sm:hidden">الإدريسي · سؤال وجواب</span>
              <span className="hidden sm:inline">سؤال وجواب - الإدريسي</span>
            </button>
          </div>

          {/* Zone 2: Desktop Nav (hidden in forced mobile mode) */}
          {!forceMobile && (
            <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-6 lg:gap-7">
              {NAV_ITEMS.map((item) => {
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink'
                    }`}
                    aria-current={active ? 'page' : undefined}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="block h-0.5 bg-accent rounded-full absolute -bottom-1 right-0 left-0"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Sound Toggle + Display Fit Popover + Account */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleGlobalSound}
              aria-label={soundMuted ? 'تشغيل المؤثرات والتصفيق' : 'كتم المؤثرات والتصفيق'}
              title={soundMuted ? 'تشغيل صوت التصفيق والتشجيع' : 'كتم صوت التصفيق والتشجيع'}
              className={`p-1.5 sm:p-2 rounded-lg border transition-colors cursor-pointer ${
                soundMuted
                  ? 'bg-danger-soft/70 border-danger/30 text-danger'
                  : 'bg-canvas border-border-hairline text-accent hover:border-accent/40'
              }`}
            >
              {soundMuted ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {/* Compact Display Fit / Font / Eye-Care Menu */}
            <div className="relative" ref={displayRef}>
              <button
                type="button"
                onClick={() => {
                  setDisplayOpen((prev) => !prev);
                  setMenuOpen(false);
                }}
                aria-label="ملاءمة العرض والمظهر"
                title="ملاءمة العرض (موبايل / كمبيوتر / ليلي / حجم الخط)"
                aria-expanded={displayOpen}
                className={`p-1.5 sm:p-2 rounded-lg border transition-colors cursor-pointer ${
                  displayOpen || displayPrefs.theme !== 'light' || displayPrefs.deviceFit !== 'auto'
                    ? 'bg-accent-soft border-accent/30 text-accent'
                    : 'bg-canvas border-border-hairline text-ink-muted hover:text-ink hover:border-accent/40'
                }`}
              >
                <MonitorSmartphone className="w-4 h-4" aria-hidden="true" />
              </button>

              {displayOpen && (
                <div className="fixed sm:absolute left-3 sm:left-0 top-15 sm:top-12 w-[calc(100vw-24px)] sm:w-72 bg-surface border border-border-hairline rounded-2xl shadow-xl p-4 space-y-3.5 z-50">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-ink-muted">ملاءمة حجم الشاشة</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'auto' as const, label: 'تلقائي', icon: MonitorSmartphone },
                        { id: 'mobile' as const, label: 'موبايل', icon: Smartphone },
                        { id: 'desktop' as const, label: 'كمبيوتر', icon: Monitor },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = displayPrefs.deviceFit === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFit(opt.id)}
                            className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-accent text-white border-accent'
                                : 'bg-canvas border-border-hairline text-ink-muted hover:text-ink'
                            }`}
                          >
                            <Icon className="w-4 h-4" aria-hidden="true" />
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-ink-muted">إضاءة القراءة والمظهر</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { id: 'light' as const, label: 'فاتح', icon: Sun },
                        { id: 'warm' as const, label: 'دافئ', icon: BookOpen },
                        { id: 'dark' as const, label: 'ليلي', icon: Moon },
                        { id: 'kids' as const, label: 'للأطفال', icon: Sparkles },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = displayPrefs.theme === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTheme(opt.id)}
                            className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? opt.id === 'kids'
                                  ? 'bg-[#0284C7] text-white border-[#0284C7]'
                                  : 'bg-[#15489E] text-white border-[#15489E]'
                                : 'bg-canvas border-border-hairline text-ink-muted hover:text-ink'
                            }`}
                          >
                            <Icon className="w-4 h-4" aria-hidden="true" />
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-ink-muted">حجم الخط للراحة البصرية</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'normal' as const, label: 'عادي' },
                        { id: 'large' as const, label: 'كبير' },
                        { id: 'xlarge' as const, label: 'كبير جداً' },
                      ].map((opt) => {
                        const active = displayPrefs.fontScale === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFontScale(opt.id)}
                            className={`py-2 px-1 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-accent-soft text-accent border-accent/40'
                                : 'bg-canvas border-border-hairline text-ink-muted hover:text-ink'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-border-hairline pt-3">
                    <p className="text-[11px] font-bold text-ink-muted">مادة التربية الدينية</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'both' as const, label: 'الكل' },
                        { id: 'islam' as const, label: 'إسلامي' },
                        { id: 'christian' as const, label: 'مسيحي' },
                      ].map((opt) => {
                        const active = displayPrefs.religionTrack === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setReligionTrack(opt.id)}
                            className={`py-2 px-1 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? opt.id === 'christian'
                                  ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                                  : opt.id === 'islam'
                                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                                    : 'bg-[#15489E] text-white border-[#15489E]'
                                : 'bg-canvas border-border-hairline text-ink-muted hover:text-ink'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-border-hairline">
                    <p className="text-[11px] font-bold text-ink-muted">نظام التعليم (عام / أزهري)</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'general' as const, label: 'تعليم عام' },
                        { id: 'azhar' as const, label: 'تعليم أزهري' },
                      ].map((opt) => {
                        const active = displayPrefs.educationTrack === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setEducationTrack(opt.id)}
                            className={`py-2 px-1 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? opt.id === 'azhar'
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-[#15489E] text-white border-[#15489E]'
                                : 'bg-canvas border-border-hairline text-ink-muted hover:text-ink'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Account / Students Trigger */}
            <div className="relative" ref={menuRef}>
              {authLoading ? (
                <div className="h-9 w-20 rounded-lg bg-surface-muted animate-pulse" aria-hidden="true" />
              ) : showAccountMenu ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen((prev) => !prev);
                      setDisplayOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 pl-2.5 pr-1 sm:pl-3 sm:pr-1.5 py-1 rounded-full bg-accent-soft/90 border border-accent/20 text-accent text-xs sm:text-sm font-semibold hover:border-accent/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    aria-expanded={menuOpen}
                  >
                    {showcaseSnapshot && activeStudent ? (
                      <StudentBadgeHalo
                        studentName={activeStudent.name}
                        snapshot={showcaseSnapshot}
                        size="xs"
                      />
                    ) : (
                      <UserIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 mr-1" aria-hidden="true" />
                    )}
                    <span className="max-w-[58px] sm:max-w-[115px] truncate">{activeLabel}</span>
                  </button>
                  {menuOpen && (
                    <div className="absolute left-0 top-12 w-64 bg-surface border border-border-hairline rounded-xl shadow-lg p-2 z-50">
                      <div className="px-2.5 py-2 border-b border-border-hairline mb-1 flex items-center gap-2.5">
                        {showcaseSnapshot && activeStudent && (
                          <StudentBadgeHalo
                            studentName={activeStudent.name}
                            snapshot={showcaseSnapshot}
                            size="xs"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {activeStudent ? activeStudent.name : user?.displayName || parentFirstName}
                          </p>
                          <p
                            className="text-xs text-ink-muted truncate"
                            dir={user && !activeStudent ? 'ltr' : 'rtl'}
                          >
                            {activeStudent
                              ? showcaseSnapshot
                                ? `${showcaseSnapshot.displayTitle} · ${showcaseSnapshot.unlockedBadges.length} وسام`
                                : activeStudent.educationTrack === 'azhar'
                                  ? 'طالب أزهري · نشط'
                                  : 'طالب تعليم عام · نشط'
                              : user?.email || 'حساب محلي على الجهاز'}
                          </p>
                        </div>
                      </div>
                      {onOpenShowcase && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenShowcase();
                          }}
                          className="w-full flex items-center gap-2 text-right px-3 py-2 rounded-lg text-sm font-semibold text-gold hover:bg-gold-soft/70 transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                          صورة البطل وهالة الأوسمة
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenStudents();
                        }}
                        className="w-full flex items-center gap-2 text-right px-3 py-2 rounded-lg text-sm text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                      >
                        <Users className="w-4 h-4 shrink-0 text-accent" aria-hidden="true" />
                        تبديل الطالب / ملفات الأبناء
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate('progress');
                        }}
                        className="w-full text-right px-3 py-2 rounded-lg text-sm text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                      >
                        لوحة متابعة ولي الأمر
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenAbout();
                        }}
                        className="w-full flex items-center gap-2 text-right px-3 py-2 rounded-lg text-sm text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                      >
                        <Info className="w-4 h-4 shrink-0 text-ink-muted" aria-hidden="true" />
                        عن التطبيق والمطور
                      </button>
                      <div className="border-t border-border-hairline my-1" />
                      {user ? (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onSignOut();
                          }}
                          className="w-full flex items-center gap-2 text-right px-3 py-2 rounded-lg text-sm text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                        >
                          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                          تسجيل الخروج
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onSignIn();
                          }}
                          className="w-full text-right px-3 py-2 rounded-lg text-sm font-semibold text-accent hover:bg-accent-soft transition-colors cursor-pointer"
                        >
                          مزامنة سحابية عبر Google
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenStudents}
                  aria-label="ملفات الأبناء"
                  className="inline-flex items-center gap-1 px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 sm:hidden" aria-hidden="true" />
                  <span className="sm:hidden">الأبناء</span>
                  <span className="hidden sm:inline">ملفات الأبناء</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Native-like Thumb-Friendly Bottom Bar for Mobile & Forced Mobile Mode */}
      <nav
        aria-label="التنقل السفلي"
        className={`fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border-hairline no-print pb-[env(safe-area-inset-bottom)] ${
          forceMobile ? 'flex max-w-[440px] mx-auto shadow-lg' : 'flex md:hidden'
        } items-stretch justify-around h-16`}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                active ? 'text-accent' : 'text-ink-muted hover:text-ink'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <span
                className={`p-1 rounded-lg transition-colors ${
                  active ? 'bg-accent-soft' : ''
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
