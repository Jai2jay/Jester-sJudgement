import { useEffect, useRef } from 'react';

const BUFFER_RESET_MS = 2000;

/**
 * Listens for a rolling case-insensitive letter sequence while `enabled` is true.
 * Ignores keystrokes inside inputs/textareas and resets the buffer after 2s of inactivity.
 */
export function useCheatCode(
  secretCode: string,
  enabled: boolean,
  onToggle: () => void,
): void {
  const bufferRef = useRef<string>('');
  const timeoutRef = useRef<number | null>(null);
  const onToggleRef = useRef(onToggle);
  onToggleRef.current = onToggle;

  useEffect(() => {
    const clearBuffer = () => {
      bufferRef.current = '';
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };

    if (!enabled) {
      clearBuffer();
      return;
    }

    const normalizedSecret = secretCode.toLowerCase();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key.length !== 1 || !/^[a-z]$/i.test(event.key)) {
        return;
      }

      const nextBuffer = (bufferRef.current + event.key.toLowerCase()).slice(
        -normalizedSecret.length,
      );
      bufferRef.current = nextBuffer;

      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => {
        bufferRef.current = '';
        timeoutRef.current = null;
      }, BUFFER_RESET_MS);

      if (nextBuffer === normalizedSecret) {
        clearBuffer();
        onToggleRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearBuffer();
    };
  }, [secretCode, enabled]);
}
