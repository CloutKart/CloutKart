import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { siteMediaUrl } from '../lib/media';
import './HeroGraph.css';

type GroupId = 'crochet' | 'streetwear' | 'products';
type CreativeKind = 'ad' | 'video';
type TransitionPhase = 'idle' | 'collapsing' | 'emerging';

type Creative = {
  id: string;
  label: string;
  kind: CreativeKind;
  group: GroupId;
  src: string;
  thumbnailSrc?: string;
  previewSrc?: string;
  poster?: string;
  alt: string;
  ratio: number;
};

type SlotPlacement = {
  id: string;
  x: number;
  y: number;
  w: number;
};

type GroupAnchor = {
  id: GroupId;
  title: string;
  x: number;
  y: number;
};

type GraphSet = {
  label: string;
  placements: SlotPlacement[];
};

type CameraState = {
  tx: number;
  ty: number;
  zoom: number;
};

type TileVars = CSSProperties & {
  '--fg-dx': string;
  '--fg-dy-raw': string;
  '--fg-delay': string;
};

type BranchVars = CSSProperties & {
  '--fg-delay': string;
};

const SB = 'https://kgbsnsahrtsecqmevsfy.supabase.co/storage/v1/object/public/portfolio';
const graphThumb = (id: string) => siteMediaUrl(`public/graph-thumbs/${id}.webp`);
const graphVideoPreview = (id: string) => siteMediaUrl(`public/graph-videos/${id}.mp4`);

const SET_INTERVAL_MS = 6000;
const COLLAPSE_MS = 480;
const EMERGE_MS = 680;
const CORE_POS = { x: 50, y: 46 };

const GROUP_ANCHORS: GroupAnchor[] = [
  { id: 'crochet', title: 'Crochet', x: 30, y: 37.5 },
  { id: 'streetwear', title: 'Streetwear', x: 70, y: 43.5 },
  { id: 'products', title: 'Products', x: 44.5, y: 59.5 },
];

/* All 19 creatives (12 static ads + 7 live muted videos) divided cleanly across 2 sets (10 + 9). */
const CREATIVES: Creative[] = [
  // Crochet (5 static)
  { id: 'flowers', label: 'Bloom Crochet', kind: 'ad', group: 'crochet', src: siteMediaUrl('public/Flowers.png'), thumbnailSrc: graphThumb('flowers'), alt: 'Crochet flower product ad', ratio: 0.75 },
  { id: 'fishes', label: 'Ocean Charms', kind: 'ad', group: 'crochet', src: siteMediaUrl('public/Fishes.png'), thumbnailSrc: graphThumb('fishes'), alt: 'Crochet fish bag charm ad', ratio: 1 },
  { id: 'teddy', label: 'Mr Bean’s Teddy', kind: 'ad', group: 'crochet', src: siteMediaUrl('public/teddy.png'), thumbnailSrc: graphThumb('teddy'), alt: 'Handmade crochet teddy ad', ratio: 0.8 },
  { id: 'luffy', label: 'Straw Hat Keychain', kind: 'ad', group: 'crochet', src: siteMediaUrl('public/Luffy.png'), thumbnailSrc: graphThumb('luffy'), alt: 'Straw hat crochet keychain ad', ratio: 0.706 },
  { id: 'patrick', label: 'Studio Plush', kind: 'ad', group: 'crochet', src: siteMediaUrl('public/patrick.png'), thumbnailSrc: graphThumb('patrick'), alt: 'Crochet plush studio ad', ratio: 0.75 },

  // Streetwear (4 static + 4 videos)
  { id: 'vid-campfire-fit', label: 'Campfire Outerwear', kind: 'video', group: 'streetwear', src: siteMediaUrl('public/adsamples/newsamp-motion-01.mp4'), previewSrc: graphVideoPreview('vid-campfire-fit'), poster: graphThumb('vid-campfire-fit'), alt: 'Outdoor activewear video beside a campfire', ratio: 0.5625 },
  { id: 'vid-gymwear-fit', label: 'Gymwear Fit Check', kind: 'video', group: 'streetwear', src: siteMediaUrl('public/adsamples/newsamp-motion-02.mp4'), previewSrc: graphVideoPreview('vid-gymwear-fit'), poster: graphThumb('vid-gymwear-fit'), alt: 'Gymwear fit check video in a training studio', ratio: 0.5625 },
  { id: 'rooftop', label: 'Rooftop Denim', kind: 'ad', group: 'streetwear', src: siteMediaUrl('public/adsamples/rooftop-denim.jpeg'), thumbnailSrc: graphThumb('rooftop'), alt: 'Blue-hour rooftop denim campaign', ratio: 0.805 },
  { id: 'elevator', label: 'Steel Mirror Fit', kind: 'ad', group: 'streetwear', src: siteMediaUrl('public/adsamples/elevator-mirror.jpeg'), thumbnailSrc: graphThumb('elevator'), alt: 'Streetwear elevator editorial', ratio: 0.805 },
  { id: 'crosswalk', label: 'Crosswalk Stride', kind: 'ad', group: 'streetwear', src: siteMediaUrl('public/adsamples/crosswalk-stride.jpeg'), thumbnailSrc: graphThumb('crosswalk'), alt: 'City crosswalk denim campaign', ratio: 0.805 },
  { id: 'vid-reel', label: 'Streetwear Reel', kind: 'video', group: 'streetwear', src: siteMediaUrl('public/WhatsApp Video 2026-12-27 at 13.26.53.mp4'), previewSrc: graphVideoPreview('vid-reel'), poster: graphThumb('vid-reel'), alt: 'Featured streetwear video reel', ratio: 0.5625 },
  { id: 'concrete', label: 'Concrete Wash', kind: 'ad', group: 'streetwear', src: siteMediaUrl('public/adsamples/concrete-denim.jpeg'), thumbnailSrc: graphThumb('concrete'), alt: 'Minimalist concrete wall denim flatlay', ratio: 0.805 },
  { id: 'vid-boots-lifestyle', label: 'Boots by the Ride', kind: 'video', group: 'streetwear', src: siteMediaUrl('public/adsamples/newsamp-motion-03.mp4'), previewSrc: graphVideoPreview('vid-boots-lifestyle'), poster: graphThumb('vid-boots-lifestyle'), alt: 'Leather boots beside a car in a streetwear video', ratio: 0.5625 },

  // Products (3 static + 3 videos — includes Otakawa landscape bottle in the wide bottom anchor)
  { id: 'vid-boom', label: 'BOOM Energy Reel', kind: 'video', group: 'products', src: `${SB}/sections/video-349c0177-8763-44aa-b45c-0696e4e40e20-1786280981762.mp4`, previewSrc: graphVideoPreview('vid-boom'), poster: graphThumb('vid-boom'), alt: 'BOOM cotton candy energy drink video ad', ratio: 0.5625 },
  { id: 'vid-otakawa', label: 'Otakawa Fragrances', kind: 'video', group: 'products', src: `${SB}/sections/video-2e7a4df5-6bec-4c11-9f12-879d2e9d8abe-1786851132582.mp4`, previewSrc: graphVideoPreview('vid-otakawa'), poster: graphThumb('vid-otakawa'), alt: 'Otakawa Fragrances cinematic video ad', ratio: 1.7778 },
  { id: 'boom', label: 'BOOM Static', kind: 'ad', group: 'products', src: `${SB}/sections/1786280969687.png`, thumbnailSrc: graphThumb('boom'), alt: 'BOOM cotton candy energy drink static ad', ratio: 0.568 },
  { id: 'backpack', label: 'Unpack The Adventure', kind: 'ad', group: 'products', src: `${SB}/images/e2c3dc6f-c11d-42f5-acbd-fe3ac62bf75d/1779955494894-0.png`, thumbnailSrc: graphThumb('backpack'), alt: 'Canvas travel backpack flatlay ad', ratio: 1 },
  { id: 'creatine', label: 'Sparkling Creatine', kind: 'ad', group: 'products', src: siteMediaUrl('public/adsamples/sparkling-creatine.jpeg'), thumbnailSrc: graphThumb('creatine'), alt: 'Sparkling berry creatine splash ad', ratio: 0.558 },
  { id: 'vid-sleakco', label: 'SleakCo Skincare', kind: 'video', group: 'products', src: `${SB}/sections/video-0be94310-f109-44ac-a90a-ff02f5f8afc8-1786775058214.mp4`, previewSrc: graphVideoPreview('vid-sleakco'), poster: graphThumb('vid-sleakco'), alt: 'SleakCo Skincare UGC video ad', ratio: 0.5625 },
];

const CREATIVE_BY_ID = new Map(CREATIVES.map((item) => [item.id, item]));
const GROUP_BY_ID = new Map(GROUP_ANCHORS.map((group) => [group.id, group]));

const GRAPH_SETS: GraphSet[] = [
  {
    label: 'Set 01',
    // 10 creatives: 3 Crochet + 4 Streetwear + 3 Products (4 videos, 6 static)
    placements: [
      { id: 'flowers', x: 11.5, y: 20, w: 21.5 },
      { id: 'fishes', x: 35.2, y: 14, w: 18.5 },
      { id: 'teddy', x: 9.8, y: 60.5, w: 19.6 },
      { id: 'vid-campfire-fit', x: 55, y: 17.5, w: 14 },
      { id: 'vid-gymwear-fit', x: 73, y: 18.5, w: 14 },
      { id: 'rooftop', x: 90.5, y: 39, w: 18.2 },
      { id: 'elevator', x: 88, y: 74, w: 18.2 },
      { id: 'vid-boom', x: 27.8, y: 78, w: 14.2 },
      { id: 'vid-otakawa', x: 49, y: 81, w: 26 },
      { id: 'boom', x: 70.2, y: 76, w: 14 },
    ],
  },
  {
    label: 'Set 02',
    // 9 creatives: 2 Crochet + 4 Streetwear + 3 Products (3 videos, 6 static)
    placements: [
      { id: 'luffy', x: 13.2, y: 18.5, w: 20 },
      { id: 'patrick', x: 10.5, y: 61, w: 20.5 },
      { id: 'crosswalk', x: 45.8, y: 16.5, w: 21 },
      { id: 'vid-reel', x: 72, y: 19, w: 15 },
      { id: 'concrete', x: 90.2, y: 40, w: 18.6 },
      { id: 'vid-boots-lifestyle', x: 88, y: 74.5, w: 14.8 },
      { id: 'backpack', x: 32.2, y: 79, w: 21 },
      { id: 'creatine', x: 53.5, y: 79, w: 13.6 },
      { id: 'vid-sleakco', x: 71.8, y: 76, w: 14.4 },
    ],
  },
];

const SET_BY_CREATIVE_ID = new Map<string, number>();
GRAPH_SETS.forEach((set, idx) => {
  set.placements.forEach((slot) => SET_BY_CREATIVE_ID.set(slot.id, idx));
});

const SLOT_BY_CREATIVE_ID = new Map<string, SlotPlacement>();
GRAPH_SETS.forEach((set) => {
  set.placements.forEach((slot) => SLOT_BY_CREATIVE_ID.set(slot.id, slot));
});

function curvePath(ax: number, ay: number, bx: number, by: number): string {
  const cx = (ax + bx) / 2 + (by - ay) * 0.07;
  const cy = (ay + by) / 2 - (bx - ax) * 0.055;
  return `M${ax} ${ay} Q${cx.toFixed(2)} ${cy.toFixed(2)} ${bx} ${by}`;
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

function resolveSetItems(index: number) {
  return GRAPH_SETS[index].placements
    .map((slot) => {
      const creative = CREATIVE_BY_ID.get(slot.id);
      return creative ? { slot, creative } : null;
    })
    .filter((entry): entry is { slot: SlotPlacement; creative: Creative } => entry !== null);
}

function MutedVideo({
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

export default function HeroGraph({ children }: { children?: ReactNode }) {
  const [setIndex, setSetIndex] = useState(0);
  const [phase, setPhase] = useState<TransitionPhase>('idle');
  const [pulseCount, setPulseCount] = useState(0);
  const [transitionKey, setTransitionKey] = useState(0);
  const [hoveredGroup, setHoveredGroup] = useState<GroupId | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedGroup, setPinnedGroup] = useState<GroupId | null>(null);
  const [zoomNodeId, setZoomNodeId] = useState<string | null>(null);
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoPaused, setVideoPaused] = useState(false);
  const [pageHidden, setPageHidden] = useState(() => (typeof document !== 'undefined' ? document.hidden : false));
  const [reducedMotion, setReducedMotion] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const creationVideoRef = useRef<HTMLVideoElement>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const videoElsRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Camera and transition timers stored in refs so updates stay 60fps and StrictMode-safe.
  const camRef = useRef<CameraState>({ tx: 0, ty: 0, zoom: 1 });
  const zoomNodeIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const zoomAnchorRef = useRef<{ x: number; y: number } | null>(null);
  const lastZoomOutRef = useRef<{ id: string; at: number } | null>(null);
  const rafRef = useRef<number>(0);
  const phaseRef = useRef<TransitionPhase>('idle');
  const setIndexRef = useRef<number>(0);
  const pendingSetRef = useRef<number | null>(null);
  const phaseTimerRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(false);

  useEffect(() => {
    zoomNodeIdRef.current = zoomNodeId;
  }, [zoomNodeId]);

  useEffect(() => {
    selectedIdRef.current = selectedMediaId;
  }, [selectedMediaId]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    setIndexRef.current = setIndex;
  }, [setIndex]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const activeItems = useMemo(() => resolveSetItems(setIndex), [setIndex]);
  const activeItem = selectedMediaId ? CREATIVE_BY_ID.get(selectedMediaId) ?? null : null;
  const activeGroup = activeItem
    ? activeItem.group
    : hoveredGroup ?? pinnedGroup;
  const activeFocusId = selectedMediaId ?? zoomNodeId ?? hoveredId;
  const isCameraZoomed = zoomNodeId !== null || selectedMediaId !== null;
  const isInspecting = selectedMediaId !== null;
  const isAutoPaused =
    reducedMotion
    || pageHidden
    || phase !== 'idle'
    || isInspecting
    || zoomNodeId !== null
    || hoveredGroup !== null
    || hoveredId !== null
    || pinnedGroup !== null;

  const getActiveVideo = () => (selectedMediaId ? videoElsRef.current.get(selectedMediaId) ?? null : null);

  const clearPhaseTimer = useCallback(() => {
    if (phaseTimerRef.current) {
      window.clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = 0;
    }
  }, []);

  const computeCameraTarget = useCallback(() => {
    const stage = stageRef.current;
    const gallery = galleryRef.current;
    const frame = frameRef.current;
    if (!stage || !gallery || !frame) {
      return { tx: 0, ty: 0, zoom: 1 };
    }

    const selectedId = selectedIdRef.current;
    const focusId = selectedId ?? zoomNodeIdRef.current;
    if (!focusId) {
      return { tx: 0, ty: 0, zoom: 1 };
    }

    const slot = SLOT_BY_CREATIVE_ID.get(focusId);
    const creative = CREATIVE_BY_ID.get(focusId);
    if (!slot || !creative) {
      return { tx: 0, ty: 0, zoom: 1 };
    }

    const isDesktop = window.innerWidth > 900;
    const stageRect = stage.getBoundingClientRect();
    const galleryRect = gallery.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();
    const mapW = frameRect.width;
    const mapH = frameRect.height;
    if (mapW <= 0 || mapH <= 0) {
      return { tx: 0, ty: 0, zoom: 1 };
    }

    const nx = (slot.x / 100) * mapW;
    const ny = (slot.y / 100) * mapH;
    const cardW = (slot.w / 100) * mapW;
    const cardH = cardW / creative.ratio;

    if (selectedId) {
      const availW = isDesktop ? Math.min(stageRect.width * 0.78, 660) : stageRect.width * 0.88;
      const availH = isDesktop ? stageRect.height * 0.72 : Math.max(240, galleryRect.height * 0.88);
      const targetZoom = Math.max(1.25, Math.min(5.2, availW / cardW, availH / cardH));
      const targetRect = isDesktop ? stageRect : galleryRect;
      const centerInFrameX = (targetRect.left + targetRect.width * 0.5) - frameRect.left;
      const centerInFrameY = (targetRect.top + targetRect.height * 0.5 + (isDesktop ? 22 : -8)) - frameRect.top;
      return {
        tx: centerInFrameX - nx * targetZoom,
        ty: centerInFrameY - ny * targetZoom,
        zoom: targetZoom,
      };
    }

    // Hover zoom: keep the hovered card pinned near its enter anchor, clamped inside the gallery.
    const targetZoom = isDesktop ? 1.54 : 1.28;
    const anchor = zoomAnchorRef.current;
    const desiredX = anchor ? anchor.x : nx;
    const desiredY = anchor ? anchor.y : ny;
    const pad = isDesktop ? 24 : 12;
    const galLeft = galleryRect.left - frameRect.left;
    const galRight = galleryRect.right - frameRect.left;
    const galTop = galleryRect.top - frameRect.top;
    const galBottom = galleryRect.bottom - frameRect.top - (isDesktop ? 50 : 12);
    const halfW = (cardW * targetZoom) * 0.5 + pad;
    const halfH = (cardH * targetZoom) * 0.5 + pad;

    const screenX = halfW * 2 > galRight - galLeft
      ? (galLeft + galRight) * 0.5
      : Math.min(galRight - halfW, Math.max(galLeft + halfW, desiredX));
    const screenY = halfH * 2 > galBottom - galTop
      ? (galTop + galBottom) * 0.5
      : Math.min(galBottom - halfH, Math.max(galTop + halfH, desiredY));

    return {
      tx: screenX - nx * targetZoom,
      ty: screenY - ny * targetZoom,
      zoom: targetZoom,
    };
  }, []);

  const writeCameraTransform = useCallback((cam: CameraState) => {
    const el = cameraRef.current;
    if (!el) return;
    el.style.setProperty('--fg-cam-zoom', cam.zoom.toFixed(4));
    el.style.setProperty('--fg-cam-inv-zoom', (1 / cam.zoom).toFixed(4));
    el.style.transform = `translate3d(${cam.tx.toFixed(2)}px, ${cam.ty.toFixed(2)}px, 0) scale(${cam.zoom.toFixed(4)})`;
  }, []);

  const startCameraLoop = useCallback(() => {
    if (rafRef.current) return;

    const step = () => {
      // Clear rafRef before computing/scheduling so StrictMode unmounts never wedge the loop.
      rafRef.current = 0;
      const target = computeCameraTarget();
      const cam = camRef.current;
      const ease = reducedMotionRef.current ? 1 : 0.12;

      cam.zoom += (target.zoom - cam.zoom) * ease;
      cam.tx += (target.tx - cam.tx) * ease;
      cam.ty += (target.ty - cam.ty) * ease;

      const settled =
        Math.abs(target.zoom - cam.zoom) < 0.001
        && Math.abs(target.tx - cam.tx) < 0.15
        && Math.abs(target.ty - cam.ty) < 0.15;

      if (settled) {
        cam.zoom = target.zoom;
        cam.tx = target.tx;
        cam.ty = target.ty;
      }

      writeCameraTransform(cam);

      if (!settled) {
        rafRef.current = window.requestAnimationFrame(step);
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [computeCameraTarget, writeCameraTransform]);

  useEffect(() => {
    startCameraLoop();
  }, [zoomNodeId, selectedMediaId, setIndex, reducedMotion, startCameraLoop]);

  useEffect(() => {
    const onResize = () => startCameraLoop();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      clearPhaseTimer();
    };
  }, [startCameraLoop, clearPhaseTimer]);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(motion.matches);
    const syncVisibility = () => setPageHidden(document.hidden);
    syncMotion();
    syncVisibility();
    motion.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      motion.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, []);

  useEffect(() => {
    const video = creationVideoRef.current;
    const section = video?.closest('section');
    if (!video || !section) return;
    const sync = (visible: boolean) => {
      if (!visible || reducedMotionRef.current || document.hidden) {
        video.pause();
        return;
      }
      void video.play().catch(() => {});
    };
    const io = new IntersectionObserver(([entry]) => sync(Boolean(entry?.isIntersecting)), { threshold: 0.12 });
    io.observe(section);
    sync(section.getBoundingClientRect().bottom > 0 && section.getBoundingClientRect().top < window.innerHeight);
    return () => io.disconnect();
  }, [reducedMotion, pageHidden]);

  const transitionToSet = useCallback(
    (nextIndex: number) => {
      if (selectedIdRef.current) return;

      if (reducedMotionRef.current) {
        clearPhaseTimer();
        pendingSetRef.current = null;
        if (nextIndex !== setIndexRef.current) {
          setIndexRef.current = nextIndex;
          setSetIndex(nextIndex);
        }
        phaseRef.current = 'idle';
        setPhase('idle');
        setTransitionKey((k) => k + 1);
        return;
      }

      // If already collapsing into the CK logo, just retarget what emerges next.
      if (phaseRef.current === 'collapsing') {
        pendingSetRef.current = nextIndex;
        return;
      }

      if (nextIndex === setIndexRef.current && phaseRef.current === 'idle') return;

      clearPhaseTimer();
      pendingSetRef.current = nextIndex;
      phaseRef.current = 'collapsing';
      setPhase('collapsing');

      phaseTimerRef.current = window.setTimeout(() => {
        const targetIndex = pendingSetRef.current ?? ((setIndexRef.current + 1) % GRAPH_SETS.length);
        pendingSetRef.current = null;
        setIndexRef.current = targetIndex;
        setSetIndex(targetIndex);
        phaseRef.current = 'emerging';
        setPhase('emerging');
        setPulseCount((c) => c + 1);

        phaseTimerRef.current = window.setTimeout(() => {
          phaseTimerRef.current = 0;
          phaseRef.current = 'idle';
          setPhase('idle');
          setTransitionKey((k) => k + 1);
        }, EMERGE_MS);
      }, COLLAPSE_MS);
    },
    [clearPhaseTimer],
  );

  const releaseZoom = useCallback((nodeId?: string) => {
    const id = nodeId ?? zoomNodeIdRef.current;
    if (id) lastZoomOutRef.current = { id, at: performance.now() };
    selectedIdRef.current = null;
    setSelectedMediaId(null);
    zoomNodeIdRef.current = null;
    zoomAnchorRef.current = null;
    setZoomNodeId(null);
    setHoveredId(null);
    setHoveredGroup(null);
    startCameraLoop();
  }, [startCameraLoop]);

  const stepSet = useCallback(
    (delta: number) => {
      releaseZoom();
      setPinnedGroup(null);
      const base = phaseRef.current === 'collapsing' && pendingSetRef.current !== null
        ? pendingSetRef.current
        : setIndexRef.current;
      transitionToSet((base + GRAPH_SETS.length + delta) % GRAPH_SETS.length);
    },
    [releaseZoom, transitionToSet],
  );

  // Auto-transition to the other set every 6 seconds while idle.
  useEffect(() => {
    if (isAutoPaused) return;
    const timer = window.setTimeout(() => {
      transitionToSet((setIndexRef.current + 1) % GRAPH_SETS.length);
    }, SET_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [isAutoPaused, setIndex, transitionKey, transitionToSet]);

  const openMedia = useCallback(
    (creative: Creative) => {
      if (selectedIdRef.current === creative.id) return;
      clearPhaseTimer();
      pendingSetRef.current = null;
      if (phaseRef.current !== 'idle') {
        phaseRef.current = 'idle';
        setPhase('idle');
      }
      const ownerSet = SET_BY_CREATIVE_ID.get(creative.id);
      if (ownerSet !== undefined && ownerSet !== setIndexRef.current) {
        setIndexRef.current = ownerSet;
        setSetIndex(ownerSet);
        setTransitionKey((k) => k + 1);
      }
      selectedIdRef.current = creative.id;
      zoomNodeIdRef.current = null;
      zoomAnchorRef.current = null;
      setZoomNodeId(null);
      setPinnedGroup(null);
      setHoveredId(creative.id);
      setHoveredGroup(creative.group);
      setSelectedMediaId(creative.id);
      startCameraLoop();
    },
    [clearPhaseTimer, startCameraLoop],
  );

  const navigateMedia = useCallback(
    (direction: number) => {
      const current = selectedIdRef.current;
      const idx = CREATIVES.findIndex((item) => item.id === current);
      if (idx === -1) return;
      openMedia(CREATIVES[(idx + CREATIVES.length + direction) % CREATIVES.length]);
    },
    [openMedia],
  );

  // Always reset inspected video to muted autoplay when switching or exiting inspection.
  useEffect(() => {
    if (!selectedMediaId) return;
    setVideoMuted(true);
    setVideoPaused(false);
    const id = selectedMediaId;
    return () => {
      const video = videoElsRef.current.get(id);
      if (video) {
        video.muted = true;
        video.volume = 0;
        if (video.paused && !document.hidden && !reducedMotionRef.current) {
          void video.play().catch(() => {});
        }
      }
    };
  }, [selectedMediaId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target
        && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      ) {
        return;
      }

      if (selectedIdRef.current) {
        if (event.key === 'Escape') {
          releaseZoom();
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          navigateMedia(-1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          navigateMedia(1);
        }
        return;
      }

      if (event.key === 'Escape' && (pinnedGroup || zoomNodeIdRef.current)) {
        setPinnedGroup(null);
        releaseZoom();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepSet(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepSet(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pinnedGroup, releaseZoom, navigateMedia, stepSet]);

  const enterZoom = useCallback((creative: Creative, slot: SlotPlacement) => {
    if (selectedIdRef.current || phaseRef.current === 'collapsing') return;
    const recent = lastZoomOutRef.current;
    if (recent && recent.id === creative.id && performance.now() - recent.at < 260) return;

    const frame = frameRef.current;
    if (frame && zoomNodeIdRef.current !== creative.id) {
      const rect = frame.getBoundingClientRect();
      const cam = camRef.current;
      const nx = (slot.x / 100) * rect.width;
      const ny = (slot.y / 100) * rect.height;
      zoomAnchorRef.current = {
        x: nx * cam.zoom + cam.tx,
        y: ny * cam.zoom + cam.ty,
      };
      zoomNodeIdRef.current = creative.id;
      setZoomNodeId(creative.id);
      startCameraLoop();
    }
  }, [startCameraLoop]);

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || selectedIdRef.current) return;
    const zId = zoomNodeIdRef.current;
    const frame = frameRef.current;
    if (!zId || !frame) return;

    const slot = SLOT_BY_CREATIVE_ID.get(zId);
    const creative = CREATIVE_BY_ID.get(zId);
    if (!slot || !creative) return;

    const frameRect = frame.getBoundingClientRect();
    const px = event.clientX - frameRect.left;
    const py = event.clientY - frameRect.top;
    const cam = camRef.current;
    const nx = (slot.x / 100) * frameRect.width;
    const ny = (slot.y / 100) * frameRect.height;
    const cardW = (slot.w / 100) * frameRect.width;
    const cardH = cardW / creative.ratio;
    const halfW = (cardW * cam.zoom) * 0.5 + 32;
    const halfH = (cardH * cam.zoom) * 0.5 + 32;
    const liveX = nx * cam.zoom + cam.tx;
    const liveY = ny * cam.zoom + cam.ty;
    const anchor = zoomAnchorRef.current;

    const outsideLive = Math.abs(px - liveX) > halfW || Math.abs(py - liveY) > halfH;
    const outsideAnchor = !anchor || Math.abs(px - anchor.x) > halfW || Math.abs(py - anchor.y) > halfH;
    if (outsideLive && outsideAnchor) {
      releaseZoom(zId);
    }
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLElement>) => {
    if (selectedIdRef.current) return;
    const touch = event.touches[0];
    if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLElement>) => {
    if (selectedIdRef.current || !touchStartRef.current) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 2) {
      stepSet(dx < 0 ? 1 : -1);
    }
  };

  const groupClass = (groupId: GroupId) => {
    if (!activeGroup) return '';
    return activeGroup === groupId ? ' is-lit' : ' is-dim';
  };

  // Compute radial stagger so outer creatives lead the collapse and inner creatives pop out first.
  const maxDist = useMemo(() => {
    return Math.max(
      ...activeItems.map(({ slot }) => Math.hypot(slot.x - CORE_POS.x, slot.y - CORE_POS.y)),
      1,
    );
  }, [activeItems]);

  const getStaggerDelay = (slot: SlotPlacement, mode: TransitionPhase) => {
    const ratio = Math.hypot(slot.x - CORE_POS.x, slot.y - CORE_POS.y) / maxDist;
    if (mode === 'collapsing') return `${Math.round((1 - ratio) * 110)}ms`;
    if (mode === 'emerging') return `${Math.round(ratio * 130)}ms`;
    return '0ms';
  };

  return (
    <section
      className={`hero-graph--full${isCameraZoomed ? ' is-camera-zoomed' : ''}${isInspecting ? ' is-inspecting' : ''}${phase !== 'idle' ? ` is-${phase}` : ''}`}
      aria-label="CloutKart focused creative graph"
    >
      <video
        ref={creationVideoRef}
        className="hero-creation-video"
        src="/cloud-of-creation.mp4"
        poster="/cloud-of-creation-poster.jpg"
        muted
        loop
        playsInline
        autoPlay
        preload="metadata"
        aria-hidden="true"
      />
      <div className="hero-creation-scrim" aria-hidden="true" />
      <div className="hero-studio-light" aria-hidden="true" />

      <div
        ref={stageRef}
        className="fg-stage"
        onPointerMove={handleStagePointerMove}
        onPointerLeave={() => {
          if (!selectedIdRef.current) {
            releaseZoom();
          }
        }}
        onClick={(event) => {
          const target = event.target as Element;
          if (selectedIdRef.current && !target.closest('button')) {
            releaseZoom();
          } else if (!selectedIdRef.current && !target.closest('button') && pinnedGroup) {
            setPinnedGroup(null);
          }
        }}
      >
        <div className="fg-copy">{children}</div>

        <section
          ref={galleryRef}
          className="fg-gallery"
          aria-label="Selected creative work"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div ref={frameRef} className="fg-map-frame">
            <div ref={cameraRef} className="fg-map">
              <svg
                className="fg-web"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {GROUP_ANCHORS.map((group) => (
                  <path
                    key={`trunk-${group.id}`}
                    className={`fg-trunk${isInspecting ? ' is-dim' : groupClass(group.id)}`}
                    d={curvePath(CORE_POS.x, CORE_POS.y, group.x, group.y)}
                  />
                ))}
                {activeItems.map(({ slot, creative }) => {
                  const anchor = GROUP_BY_ID.get(creative.group);
                  if (!anchor) return null;
                  const isEdgeLit = activeFocusId
                    ? creative.id === activeFocusId
                    : Boolean(activeGroup && activeGroup === creative.group);
                  const isEdgeDim = isInspecting
                    ? creative.id !== selectedMediaId
                    : Boolean(activeGroup && !isEdgeLit);
                  const branchStyle: BranchVars = {
                    '--fg-delay': getStaggerDelay(slot, phase),
                  };
                  return (
                    <path
                      key={`branch-${setIndex}-${creative.id}`}
                      style={branchStyle}
                      className={`fg-branch${phase === 'collapsing' ? ' is-collapsing' : ''}${phase === 'emerging' ? ' is-emerging' : ''}${isEdgeLit ? ' is-lit' : ''}${isEdgeDim ? ' is-dim' : ''}`}
                      d={curvePath(anchor.x, anchor.y, slot.x, slot.y)}
                    />
                  );
                })}
              </svg>

              {activeItems.map(({ slot, creative }) => {
                const isFocus = phase !== 'collapsing' && activeFocusId === creative.id;
                const isSelected = selectedMediaId === creative.id;
                const isDim = phase !== 'collapsing' && (
                  isInspecting
                    ? !isSelected
                    : Boolean(activeGroup && activeGroup !== creative.group)
                );
                const tilePaused = pageHidden || reducedMotion || phase === 'collapsing' || (isInspecting && !isSelected);
                const tileStyle: TileVars = {
                  left: `${slot.x}%`,
                  top: `${slot.y}%`,
                  width: `${slot.w}%`,
                  aspectRatio: String(creative.ratio),
                  '--fg-dx': `${(CORE_POS.x - slot.x).toFixed(2)}cqw`,
                  '--fg-dy-raw': `${(CORE_POS.y - slot.y).toFixed(2)}cqw`,
                  '--fg-delay': getStaggerDelay(slot, phase),
                };

                const classes = [
                  'fg-tile',
                  phase === 'collapsing' ? 'is-collapsing' : '',
                  phase === 'emerging' ? 'is-emerging' : '',
                  isFocus ? 'is-focus' : '',
                  isSelected ? 'is-selected' : '',
                  isDim ? 'is-dim' : '',
                  phase !== 'collapsing' && activeGroup === creative.group ? 'is-lit' : '',
                ].filter(Boolean).join(' ');

                return (
                  <button
                    key={`tile-${setIndex}-${creative.id}`}
                    type="button"
                    className={classes}
                    style={tileStyle}
                    aria-label={
                      creative.kind === 'video'
                        ? `Inspect ${creative.label} video (hover to zoom, click to center)`
                        : `Inspect ${creative.label} (hover to zoom, click to center)`
                    }
                    onPointerEnter={(event) => {
                      if (selectedIdRef.current || phaseRef.current === 'collapsing') return;
                      setHoveredId(creative.id);
                      setHoveredGroup(creative.group);
                      if (event.pointerType !== 'touch') {
                        enterZoom(creative, slot);
                      }
                    }}
                    onFocus={() => {
                      if (selectedIdRef.current || phaseRef.current === 'collapsing') return;
                      if (window.matchMedia('(pointer: coarse)').matches) return;
                      setHoveredId(creative.id);
                      setHoveredGroup(creative.group);
                      enterZoom(creative, slot);
                    }}
                    onBlur={() => {
                      if (selectedIdRef.current) return;
                      releaseZoom(creative.id);
                    }}
                    onClick={() => {
                      if (phaseRef.current === 'collapsing') return;
                      openMedia(creative);
                    }}
                  >
                    <div className="fg-tile-media">
                      {creative.kind === 'video' ? (
                        <>
                          <MutedVideo
                            src={isSelected ? creative.src : creative.previewSrc ?? creative.src}
                            poster={creative.poster}
                            label={creative.alt}
                            paused={tilePaused}
                            registerRef={(el) => {
                              if (el) videoElsRef.current.set(creative.id, el);
                              else videoElsRef.current.delete(creative.id);
                            }}
                          />
                          <span className="fg-film" aria-hidden="true" />
                        </>
                      ) : (
                        <img
                          src={isSelected ? creative.src : creative.thumbnailSrc ?? creative.src}
                          alt={creative.alt}
                          draggable={false}
                          decoding="async"
                        />
                      )}
                    </div>
                    <span className="fg-caption" aria-hidden="true">{creative.label}</span>
                  </button>
                );
              })}

              {GROUP_ANCHORS.map((group) => {
                const isPinned = pinnedGroup === group.id;
                const tagDim = isInspecting ? false : Boolean(activeGroup && activeGroup !== group.id);
                return (
                  <button
                    key={group.id}
                    type="button"
                    className={`fg-tag${!isInspecting && activeGroup === group.id ? ' is-lit' : ''}${tagDim ? ' is-dim' : ''}${isInspecting ? ' is-inspect-dim' : ''}${isPinned ? ' is-pinned' : ''}`}
                    style={{ left: `${group.x}%`, top: `${group.y}%` }}
                    aria-pressed={isPinned}
                    title={`Highlight ${group.title.toLowerCase()} creatives`}
                    onPointerEnter={() => {
                      if (selectedIdRef.current || zoomNodeIdRef.current || phaseRef.current === 'collapsing') return;
                      setHoveredGroup(group.id);
                    }}
                    onPointerLeave={() => {
                      if (selectedIdRef.current) return;
                      setHoveredGroup(null);
                    }}
                    onFocus={() => {
                      if (selectedIdRef.current || phaseRef.current === 'collapsing') return;
                      setHoveredGroup(group.id);
                    }}
                    onBlur={() => {
                      if (selectedIdRef.current) return;
                      setHoveredGroup(null);
                    }}
                    onClick={() => {
                      if (selectedIdRef.current || zoomNodeIdRef.current) releaseZoom();
                      setPinnedGroup((prev) => (prev === group.id ? null : group.id));
                    }}
                  >
                    <span className="fg-tag-label">
                      <span className="fg-tag-label-base">{group.title}</span>
                      <span className="fg-tag-label-sharp" aria-hidden="true">{group.title}</span>
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                className={`fg-core${isInspecting ? ' is-dim' : ''}`}
                style={{ left: `${CORE_POS.x}%`, top: `${CORE_POS.y}%` }}
                aria-label={`Switch to ${setIndex === 0 ? 'Set 02' : 'Set 01'}`}
                title="Change selection"
                onClick={() => stepSet(1)}
              >
                {pulseCount > 0 && <span key={pulseCount} className="fg-core-pulse" aria-hidden="true" />}
                <img
                  src={siteMediaUrl('public/cloutkart-favicon.png')}
                  alt=""
                  draggable={false}
                />
              </button>
            </div>
          </div>

          <div className="fg-page">
            <button
              type="button"
              className="fg-round"
              aria-label="Previous selection"
              onClick={() => stepSet(-1)}
            >
              <ArrowLeft size={18} strokeWidth={1.6} aria-hidden="true" />
            </button>
            <div className="fg-page-mid">
              <span className="fg-kicker" aria-live="polite">
                Set {padTwo(setIndex + 1)} / {padTwo(GRAPH_SETS.length)}
              </span>
              {!reducedMotion && (
                <span className="fg-timer-track" aria-hidden="true">
                  <span
                    key={`${setIndex}-${transitionKey}`}
                    className={`fg-timer-fill${isAutoPaused ? ' is-paused' : ''}`}
                    style={{ animationDuration: `${SET_INTERVAL_MS}ms` }}
                  />
                </span>
              )}
            </div>
            <button
              type="button"
              className="fg-round"
              aria-label="Next selection"
              onClick={() => stepSet(1)}
            >
              <ArrowRight size={18} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
        </section>

        {activeItem && (
          <div className="fg-inspect-controls" role="group" aria-label="Creative controls">
            <span className="fg-inspect-label" aria-live="polite">{activeItem.label}</span>
            <button type="button" aria-label="Previous creative" onClick={() => navigateMedia(-1)}>
              <ArrowLeft size={17} />
            </button>
            <button type="button" aria-label="Next creative" onClick={() => navigateMedia(1)}>
              <ArrowRight size={17} />
            </button>
            {activeItem.kind === 'video' && (
              <>
                <button
                  type="button"
                  aria-label={videoPaused ? 'Play video' : 'Pause video'}
                  onClick={() => {
                    const video = getActiveVideo();
                    if (!video) return;
                    if (video.paused) {
                      void video.play().then(() => setVideoPaused(false)).catch(() => {});
                    } else {
                      video.pause();
                      setVideoPaused(true);
                    }
                  }}
                >
                  {videoPaused ? <Play size={17} /> : <Pause size={17} />}
                </button>
                <button
                  type="button"
                  aria-label={videoMuted ? 'Unmute video' : 'Mute video'}
                  onClick={() => {
                    const video = getActiveVideo();
                    if (!video) return;
                    video.muted = !video.muted;
                    video.volume = video.muted ? 0 : 1;
                    setVideoMuted(video.muted);
                  }}
                >
                  {videoMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                </button>
              </>
            )}
            <button type="button" aria-label="Back to graph" onClick={() => releaseZoom()}>
              <X size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
