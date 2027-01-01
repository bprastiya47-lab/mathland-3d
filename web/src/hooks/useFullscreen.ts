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

function readFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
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

  const toggleFullscreen = useCallback(async () => {
    audioEngine.unlock();
    audioEngine.playSfx('pop');

    const doc = document as FullscreenDocument;
    const root = document.documentElement as FullscreenElement;

    try {
      if (readFullscreenElement()) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        return;
      }

      if (root.requestFullscreen) {
        try {
          await root.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await root.requestFullscreen();
        }
      } else if (root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
      } else {
        showToast('Layar penuh tidak didukung di browser ini.');
      }
    } catch {
      showToast('Layar penuh tidak diizinkan di jendela ini.');
    }
  }, [showToast]);

  return { isFullscreen, toggleFullscreen };
}
