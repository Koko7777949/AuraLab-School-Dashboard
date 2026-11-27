'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from '@/components/ui/command';
import { useAppStore } from '@/lib/store';
import { t } from '@/lib/i18n';
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  BookOpen,
  FileText,
  Timer,
  ClipboardCheck,
  BarChart3,
  Bell,
  Bot,
  Trash2,
  Settings,
  UserPlus,
  CalendarPlus,
  ClipboardList,
  MessageSquare,
  BookMarked,
  CreditCard,
  Megaphone,
  Brain,
  Calendar,
} from 'lucide-react';
import type { ActiveSection } from '@/lib/types';

// ---------------------------------------------------------------------------
// Navigation items (i18n keys resolved at render time)
// ---------------------------------------------------------------------------

interface NavItem {
  id: ActiveSection;
  labelKey: string;
  icon: React.ElementType;
  shortcut?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard, shortcut: 'D' },
  { id: 'students', labelKey: 'nav.students', icon: GraduationCap, shortcut: 'S' },
  { id: 'teachers', labelKey: 'nav.teachers', icon: Users, shortcut: 'T' },
  { id: 'classes', labelKey: 'nav.classes', icon: BookOpen, shortcut: 'C' },
  { id: 'exams', labelKey: 'nav.exams', icon: FileText, shortcut: 'E' },
  { id: 'sessions', labelKey: 'nav.sessions', icon: Timer },
  { id: 'attendance', labelKey: 'nav.attendance', icon: ClipboardCheck },
  { id: 'grades', labelKey: 'nav.grades', icon: BarChart3 },
  { id: 'behavior', labelKey: 'nav.behavior', icon: Brain },
  { id: 'timetable', labelKey: 'nav.timetable', icon: Calendar },
  { id: 'analytics', labelKey: 'nav.analytics', icon: BarChart3 },
  { id: 'reports', labelKey: 'nav.reports', icon: BookMarked },
  { id: 'announcements', labelKey: 'nav.announcements', icon: Megaphone },
  { id: 'messages', labelKey: 'nav.messages', icon: MessageSquare },
  { id: 'notifications', labelKey: 'nav.notifications', icon: Bell, shortcut: 'N' },
  { id: 'library', labelKey: 'nav.library', icon: BookOpen },
  { id: 'fees', labelKey: 'nav.fees', icon: CreditCard },
  { id: 'ai-assistant', labelKey: 'nav.ai', icon: Bot, shortcut: 'A' },
  { id: 'trash', labelKey: 'nav.trash', icon: Trash2 },
  { id: 'settings', labelKey: 'nav.settings', icon: Settings },
];

// ---------------------------------------------------------------------------
// Quick Actions
// ---------------------------------------------------------------------------

interface QuickAction {
  labelKey: string;
  icon: React.ElementType;
  section: ActiveSection;
}

const QUICK_ACTIONS: QuickAction[] = [
  { labelKey: 'actions.addStudent', icon: UserPlus, section: 'students' },
  { labelKey: 'actions.createExam', icon: CalendarPlus, section: 'exams' },
  { labelKey: 'actions.recordAttendance', icon: ClipboardList, section: 'attendance' },
  { labelKey: 'actions.sendNotification', icon: Bell, section: 'notifications' },
  { labelKey: 'actions.viewReports', icon: BarChart3, section: 'analytics' },
];

// ---------------------------------------------------------------------------
// Command Palette Component
// ---------------------------------------------------------------------------

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const { setActiveSection, students, teachers, locale } = useAppStore();

  // ── Keyboard shortcut: Ctrl+K (or Cmd+K on Mac) ──
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only open with Cmd/Ctrl+K when no other input is focused
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        // Don't interfere if a dialog is already open or input focused
        const tag = document.activeElement?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavigate = useCallback((section: ActiveSection) => {
    setActiveSection(section);
    setOpen(false);
  }, [setActiveSection]);

  // Translated labels (recomputed on locale change)
  const navItems = useMemo(
    () => NAV_ITEMS.map((item) => ({ ...item, label: t(item.labelKey, locale) })),
    [locale],
  );
  const quickActions = useMemo(
    () => QUICK_ACTIONS.map((action) => ({ ...action, label: t(action.labelKey, locale) })),
    [locale],
  );
  const dir = locale === 'en' ? 'ltr' : 'rtl';

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title={t('palette.title', locale)}
      description={t('palette.description', locale)}
      className="sm:max-w-lg"
    >
      <div dir={dir}>
        <CommandInput placeholder={t('palette.placeholder', locale)} />
        <CommandList className="max-h-[350px]">
          <CommandEmpty>{t('palette.empty', locale)}</CommandEmpty>

          {/* ── Quick Actions ── */}
          <CommandGroup heading={t('palette.quickActions', locale)}>
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <CommandItem
                  key={action.labelKey}
                  onSelect={() => handleNavigate(action.section)}
                  className="flex items-center gap-3 cursor-pointer rounded-lg px-3 py-2
                    transition-all duration-200
                    data-[selected=true]:bg-[#D4A574]/10 data-[selected=true]:text-[#D4A574]"
                >
                  <Icon className="h-4 w-4 text-[#D4A574]" />
                  <span className="text-sm">{action.label}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>

          {/* ── Navigation ── */}
          <CommandGroup heading={t('palette.navigation', locale)}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.id}
                  onSelect={() => handleNavigate(item.id)}
                  className="flex items-center gap-3 cursor-pointer rounded-lg px-3 py-2
                    transition-all duration-200
                    data-[selected=true]:bg-[#D4A574]/10 data-[selected=true]:text-[#D4A574]"
                >
                  <Icon className="h-4 w-4 text-slate-400" />
                  <span className="text-sm">{item.label}</span>
                  {item.shortcut && (
                    <CommandShortcut className="text-[10px] text-slate-500 bg-white/[0.06] px-1.5 py-0.5 rounded font-bold">
                      {item.shortcut}
                    </CommandShortcut>
                  )}
                </CommandItem>
              );
            })}
          </CommandGroup>

          {/* ── Search Students ── */}
          {students.length > 0 && (
            <CommandGroup heading={t('nav.students', locale)}>
              {students.slice(0, 5).map((student) => (
                <CommandItem
                  key={student.id}
                  onSelect={() => handleNavigate('students')}
                  className="flex items-center gap-3 cursor-pointer rounded-lg px-3 py-2
                    transition-all duration-200
                    data-[selected=true]:bg-[#D4A574]/10 data-[selected=true]:text-[#D4A574]"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D4A574]/10 text-xs font-bold text-[#D4A574]">
                    {student.name.charAt(0)}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm">{student.name}</span>
                    <span className="text-[10px] text-slate-500">{student.className || student.studentId}</span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {/* ── Search Teachers ── */}
          {teachers.length > 0 && (
            <CommandGroup heading={t('nav.teachers', locale)}>
              {teachers.slice(0, 5).map((teacher) => (
                <CommandItem
                  key={teacher.id}
                  onSelect={() => handleNavigate('teachers')}
                  className="flex items-center gap-3 cursor-pointer rounded-lg px-3 py-2
                    transition-all duration-200
                    data-[selected=true]:bg-[#D4A574]/10 data-[selected=true]:text-[#D4A574]"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/10 text-xs font-bold text-emerald-400">
                    {teacher.name.charAt(0)}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm">{teacher.name}</span>
                    <span className="text-[10px] text-slate-500">{teacher.subject}</span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </div>
    </CommandDialog>
  );
}
