'use client';

import { useAppStore } from '@/lib/store';
import { t } from '@/lib/i18n';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { ChevronLeft, Home } from 'lucide-react';
import type { ActiveSection } from '@/lib/types';
import type { Locale } from '@/lib/i18n';

/** i18n key per section — mirrors the sidebar navigation labels. */
const SECTION_KEYS: Record<ActiveSection, string> = {
  dashboard: 'nav.dashboard',
  students: 'nav.students',
  teachers: 'nav.teachers',
  classes: 'nav.classes',
  exams: 'nav.exams',
  sessions: 'nav.sessions',
  attendance: 'nav.attendance',
  grades: 'nav.grades',
  messages: 'nav.messages',
  analytics: 'nav.analytics',
  reports: 'nav.reports',
  announcements: 'nav.announcements',
  notifications: 'nav.notifications',
  trash: 'nav.trash',
  settings: 'nav.settings',
  'ai-assistant': 'nav.ai',
  behavior: 'nav.behavior',
  timetable: 'nav.timetable',
  library: 'nav.library',
  fees: 'nav.fees',
  camera: 'nav.camera',
};

export default function BreadcrumbNav() {
  const { activeSection, setActiveSection, locale } = useAppStore();

  return (
    <nav dir={locale === 'en' ? 'ltr' : 'rtl'} className="mb-4" aria-label={t('breadcrumb.nav', locale)}>
      <Breadcrumb>
        <BreadcrumbList className="text-sm">
          <BreadcrumbItem>
            <BreadcrumbLink
              asChild
              className="cursor-pointer text-muted-foreground hover:text-[#D4A574] transition-colors"
            >
              <button
                onClick={() => setActiveSection('dashboard')}
                className="flex items-center gap-1.5"
              >
                <Home className="h-3.5 w-3.5" />
                {t('nav.main', locale as Locale)}
              </button>
            </BreadcrumbLink>
          </BreadcrumbItem>

          {activeSection !== 'dashboard' && (
            <>
              <BreadcrumbSeparator>
                <ChevronLeft className="h-3 w-3 text-muted-foreground/40" />
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbPage className="text-[#D4A574] font-medium">
                  {t(SECTION_KEYS[activeSection], locale as Locale) || activeSection}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
    </nav>
  );
}
