"use client";

import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]';

interface UseDialogA11yOptions<T extends HTMLElement> {
  panelRef: RefObject<T | null>;
  onClose: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Shared dialog behaviour: moves focus into the dialog, keeps Tab inside it,
 * closes on Escape, and restores focus to the previously focused element.
 *
 * Focus is only restored when the dialog was the last focus context; this
 * avoids stealing focus when a palette action immediately opens another dialog.
 */
export function useDialogA11y<T extends HTMLElement>({
  panelRef,
  onClose,
  initialFocusRef,
}: UseDialogA11yOptions<T>) {
  const onCloseRef = useRef(onClose);
  const latestPanelRef = useRef<T | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Keep the latest dialog node available to the cleanup without reading a
  // possibly-null ref during unmount.
  useEffect(() => {
    latestPanelRef.current = panelRef.current;
  });

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;

    const getFocusable = (): HTMLElement[] => {
      const root = panelRef.current;
      if (!root) return [];
      return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) =>
          !element.hasAttribute('disabled') &&
          element.tabIndex >= 0 &&
          element.getAttribute('aria-hidden') !== 'true' &&
          (element.offsetWidth > 0 || element.offsetHeight > 0 || element.getClientRects().length > 0)
      );
    };

    const focusInitial = () => {
      const target = initialFocusRef?.current ?? getFocusable()[0] ?? panel;
      target?.focus();
    };

    const frame = requestAnimationFrame(focusInitial);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab') return;

      const root = panelRef.current;
      if (!root) return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (!root.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && (active === first || active === root)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);

      const active = document.activeElement;
      const closingPanel = latestPanelRef.current ?? panel;
      const focusMovedElsewhere =
        active instanceof HTMLElement &&
        active !== document.body &&
        active.isConnected &&
        !closingPanel?.contains(active);

      // Restore focus unless another live control/dialog has already claimed it.
      if (!focusMovedElsewhere) {
        previouslyFocused?.focus();
      }
    };
  }, [initialFocusRef, panelRef]);
}
