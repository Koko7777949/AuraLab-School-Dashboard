'use client';

import { useEffect } from 'react';

/**
 * BodyPointerEventsGuard
 *
 * Defensive fix for a rare Radix/react-remove-scroll leak: when a modal
 * layer (dialog, dropdown, select) closes abnormally — e.g. its trigger
 * unmounts mid-close during a section switch — the `pointer-events: none`
 * inline style it applies to <body> can survive after the layer is gone,
 * leaving the entire page unclickable.
 *
 * This guard watches <body>'s style attribute and restores pointer events
 * whenever the lock is present while NO modal layer is actually open.
 * It is a no-op during normal modal usage (the lock legitimately exists
 * while a dialog/menu is open).
 */
export default function BodyPointerEventsGuard() {
  useEffect(() => {
    const hasOpenLayer = () =>
      // Radix dialog / alert-dialog / dropdown-menu / select / popover
      !!document.querySelector(
        [
          '[role="dialog"][data-state="open"]',
          '[role="alertdialog"][data-state="open"]',
          '[role="menu"][data-state="open"]',
          '[role="listbox"][data-state="open"]',
          '[data-radix-popper-content-wrapper]',
        ].join(', ')
      );

    const restoreIfLeaked = () => {
      const body = document.body;
      if (!body) return;
      if (body.style.pointerEvents === 'none' && !hasOpenLayer()) {
        body.style.pointerEvents = '';
      }
    };

    // Watch inline style changes on <body> (what react-remove-scroll mutates)
    const observer = new MutationObserver(restoreIfLeaked);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });

    // Belt-and-braces: also check on visibility changes / interval drift
    const interval = window.setInterval(restoreIfLeaked, 1000);

    return () => {
      observer.disconnect();
      window.clearInterval(interval);
    };
  }, []);

  return null;
}
