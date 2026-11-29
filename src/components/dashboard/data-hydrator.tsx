'use client';

import { useEffect, useRef } from 'react';
import { useAppStore } from '@/lib/store';
import { hydrateSnapshot } from '@/lib/data-sync';

/**
 * DataHydrator — invisible component that syncs the Zustand store
 * with the server database once per page load.
 *
 * The server DB is treated as the source of truth for students,
 * teachers, classes, exams and announcements. Entities whose API
 * fetch fails are left untouched so offline/local data survives.
 *
 * Place once in the app root (page.tsx).
 */
export default function DataHydrator() {
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    // Wait one tick so zustand persist finishes rehydrating from
    // localStorage; then let the server overwrite stale local data.
    const timer = setTimeout(async () => {
      const store = useAppStore.getState();
      const snap = await hydrateSnapshot();

      const patch: Partial<ReturnType<typeof useAppStore.getState>> = {};

      if (snap.fetchedStudents) patch.students = snap.students;
      if (snap.fetchedTeachers) patch.teachers = snap.teachers;
      if (snap.fetchedClasses) patch.classes = snap.classes;
      if (snap.fetchedExams) patch.exams = snap.exams;
      if (snap.fetchedAnnouncements) patch.announcements = snap.announcements;

      if (Object.keys(patch).length > 0) {
        store.setStudents(patch.students ?? store.students);
        store.setTeachers(patch.teachers ?? store.teachers);
        store.setClasses(patch.classes ?? store.classes);
        store.setExams(patch.exams ?? store.exams);
        store.setAnnouncements(patch.announcements ?? store.announcements);
      }
    }, 120);

    return () => clearTimeout(timer);
  }, []);

  return null;
}
