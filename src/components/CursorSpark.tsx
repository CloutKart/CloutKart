import { useEffect, useRef } from 'react';

// The browser handles pointer movement. Only the brief click accent needs JS.
export default function CursorSpark() {
  const spark = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const element = spark.current!;
    const motion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
    let burst: Animation | undefined;

    function onPress(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || event.button !== 0 || !motion.matches) return;
      if (!(event.target instanceof Element)) return;
      const control = event.target.closest('a[href], button:enabled, summary, [role="button"]');
      if (!control || control.matches('.fg-tile.is-selected, [aria-disabled="true"]')) return;

      burst?.cancel();
      element.style.left = `${event.clientX}px`;
      element.style.top = `${event.clientY}px`;
      burst = element.animate([
        { transform: 'scale(.45) rotate(-16deg)', opacity: 0 },
        { opacity: 1, offset: .25 },
        { transform: 'scale(1) rotate(8deg)', opacity: 0 },
      ], { duration: 340, easing: 'ease-out' });
    }

    window.addEventListener('pointerdown', onPress, true);
    return () => {
      window.removeEventListener('pointerdown', onPress, true);
      burst?.cancel();
    };
  }, []);

  return (
    <svg ref={spark} className="cursor-spark" width="72" height="72" viewBox="-36 -36 72 72" aria-hidden="true">
      <g stroke="#21182d" strokeLinejoin="round">
        {[0, 90, 180, 270].map((angle) => (
          <path
            key={angle}
            fill={angle % 180 === 0 ? '#c4a2ff' : '#fff9ed'}
            transform={`rotate(${angle})`}
            d="M0 -34 Q1 -27 7 -26 Q1 -25 0 -18 Q-1 -25 -7 -26 Q-1 -27 0 -34Z"
          />
        ))}
      </g>
    </svg>
  );
}
