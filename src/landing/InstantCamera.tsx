import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { photos } from './photos';
import type { mountCamera } from './scene/render';

function loadImage(url: string) {
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img);
}

export function InstantCamera({ index, onShoot }: { index: number; onShoot: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof mountCamera>>(undefined);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();
  const src = photos[index].src;
  useEffect(() => {
    const host = canvas.current;
    if (!host || reduced || !window.WebGL2RenderingContext) return;
    let cancelled = false;
    Promise.all([import('./scene/render'), loadImage(src)])
      .then(([{ mountCamera }, image]) => {
        if (cancelled) return;
        if (!renderer.current) renderer.current = mountCamera(host, image, setReady);
        else renderer.current.shoot(image);
      })
      .catch(() => {
        if (!cancelled) setReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [src, reduced]);
  useEffect(
    () => () => {
      renderer.current?.dispose();
      renderer.current = undefined;
      setReady(false);
    },
    [reduced],
  );
  return (
    <div className="ia-camera">
      <button
        className="ia-shutter"
        type="button"
        onClick={onShoot}
        aria-label="Take the next sample photo"
        onPointerMove={(event) => {
          if (event.pointerType !== 'mouse' || !renderer.current) return;
          const rect = event.currentTarget.getBoundingClientRect();
          renderer.current.point(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            ((event.clientY - rect.top) / rect.height) * 2 - 1,
          );
        }}
        onPointerLeave={() => renderer.current?.point(0, 0)}
      >
        {(!ready || reduced) && (
          <img src={photos[index].poster} alt="" width="1080" height="1000" draggable={false} />
        )}
        <canvas ref={canvas} aria-hidden="true" data-ready={ready} />
      </button>
      <span className="ia-hint" aria-hidden="true">
        Tap to shoot
        <svg
          width="71"
          height="46"
          viewBox="0 0 71 46"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 3C1 24 35 17 32 7C30 1 17 4 18 13C19 30 42 39 65 34M56 28L66 34L58 42" />
        </svg>
      </span>
      <span className="sr-only" role="status">
        {photos[index].alt}
      </span>
    </div>
  );
}
