import { Info, LogOut, User as UserIcon, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { ActiveView, StudentProfile } from '../types';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  user: User | null;
  authLoading: boolean;
  activeStudent: StudentProfile | null;
  studentsCount: number;
  onOpenStudents: () => void;
  onOpenAbout: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'grades', label: 'الصفوف' },
  { id: 'bank', label: 'بنك الأسئلة' },
  { id: 'exams', label: 'الاختبارات' },
  { id: 'progress', label: 'المتابعة' },
];

export function Header({
  activeView,
  onNavigate,
  user,
  authLoading,
  activeStudent,
  studentsCount,
  onOpenStudents,
  onOpenAbout,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const parentFirstName = user?.displayName?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || 'ولي الأمر';
  const activeLabel = activeStudent ? activeStudent.name.trim().split(/\s+/)[0] : parentFirstName;
  const showAccountMenu = Boolean(user || activeStudent || studentsCount > 0);

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-border-hairline">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#15489E] hover:text-[#103982] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          سؤال وجواب - الإدريسي
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-7">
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

        {/* Zone 3: 1 primary action */}
        <div className="relative flex items-center shrink-0" ref={menuRef}>
          {authLoading ? (
            <div className="h-9 w-24 rounded-lg bg-surface-muted animate-pulse" aria-hidden="true" />
          ) : showAccountMenu ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent-soft text-accent text-sm font-semibold hover:bg-accent hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-expanded={menuOpen}
              >
                <UserIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="max-w-[110px] truncate">{activeLabel}</span>
              </button>
              {menuOpen && (
                <div className="absolute left-0 top-12 w-60 bg-surface border border-border-hairline rounded-xl shadow-lg p-2 z-50">
                  <div className="px-3 py-2 border-b border-border-hairline mb-1">
                    <p className="text-sm font-semibold text-ink truncate">
                      {activeStudent ? activeStudent.name : user?.displayName || parentFirstName}
                    </p>
                    <p className="text-xs text-ink-muted truncate" dir={user && !activeStudent ? 'ltr' : 'rtl'}>
                      {activeStudent
                        ? 'ملف الطالب النشط'
                        : user?.email || 'حساب محلي على الجهاز'}
                    </p>
                  </div>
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
                      تسجيل دخول ولي الأمر (حفظ سحابي)
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              تسجيل الدخول
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile nav row */}
      <nav
        aria-label="التنقل على الهاتف"
        className="flex md:hidden items-center justify-around border-t border-border-hairline px-2 h-11 bg-surface"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active ? 'text-accent bg-accent-soft' : 'text-ink-muted'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
