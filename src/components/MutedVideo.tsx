import { useCallback, useEffect, useRef } from 'react';

export default function MutedVideo({
  src,
  poster,
  label,
  paused,
  registerRef,
}: {
  src: string;
  poster?: string;
  label: string;
  paused: boolean;
  registerRef?: (el: HTMLVideoElement | null) => void;
}) {
  const localRef = useRef<HTMLVideoElement | null>(null);

  const setRef = useCallback(
    (el: HTMLVideoElement | null) => {
      localRef.current = el;
      registerRef?.(el);
    },
    [registerRef],
  );

  useEffect(() => {
    const video = localRef.current;
    if (!video) return;
    video.defaultMuted = true;
    video.muted = true;
    video.volume = 0;
  }, [src]);

  useEffect(() => {
    const video = localRef.current;
    if (!video) return;
    if (paused) {
      video.pause();
    } else {
      const promise = video.play();
      if (promise) promise.catch(() => { /* Autoplay may be blocked by browser policy. */ });
    }
  }, [paused, src]);

  return (
    <video
      ref={setRef}
      src={src}
      poster={poster}
      muted
      autoPlay={!paused}
      loop
      playsInline
      preload="metadata"
      draggable={false}
      aria-label={label}
    />
  );
}
