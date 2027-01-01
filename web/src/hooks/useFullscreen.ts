import { useCallback, useEffect, useState } from 'react';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'landscape-primary' | 'portrait') => Promise<void>;
};

function readFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

async function lockLandscapeIfMobile(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
  if (!isTouch) return false;
  try {
    const orientation = window.screen?.orientation as LockableOrientation | undefined;
    if (orientation?.lock) {
      await orientation.lock('landscape');
      return true;
    }
  } catch {
    // Some browsers (e.g. iOS Safari or restricted iframes) disallow orientation lock
  }
  return false;
}

export function useFullscreen() {
  const showToast = useGameStore((s) => s.showToast);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(readFullscreenElement()));

  useEffect(() => {
    const sync = () => {
      setIsFullscreen(Boolean(readFullscreenElement()));
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  const enterFullscreen = useCallback(async (): Promise<boolean> => {
    const root = document.documentElement as FullscreenElement;
    if (root.requestFullscreen) {
      try {
        await root.requestFullscreen({ navigationUI: 'hide' });
      } catch {
        await root.requestFullscreen();
      }
      await lockLandscapeIfMobile();
      return true;
    }
    if (root.webkitRequestFullscreen) {
      await root.webkitRequestFullscreen();
      await lockLandscapeIfMobile();
      return true;
    }
    return false;
  }, []);

  const toggleFullscreen = useCallback(async () => {
    audioEngine.unlock();
    audioEngine.playSfx('pop');

    const doc = document as FullscreenDocument;

    try {
      if (readFullscreenElement()) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        return;
      }

      const ok = await enterFullscreen();
      if (!ok) {
        showToast('Layar penuh tidak didukung di browser ini.');
      }
    } catch {
      showToast('Layar penuh tidak diizinkan di jendela ini.');
    }
  }, [enterFullscreen, showToast]);

  const enterLandscapeFullscreen = useCallback(async (): Promise<boolean> => {
    audioEngine.unlock();
    audioEngine.playSfx('pop');
    try {
      if (!readFullscreenElement()) {
        await enterFullscreen();
      } else {
        await lockLandscapeIfMobile();
      }
      return window.innerWidth > window.innerHeight;
    } catch {
      return false;
    }
  }, [enterFullscreen]);

  return { isFullscreen, toggleFullscreen, enterLandscapeFullscreen };
}
