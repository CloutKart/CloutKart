import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Film, Image as ImageIcon, Layers, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { siteMediaUrl } from '../lib/media';
import './HeroGraph.css';

type MediaMode = 'all' | 'pics' | 'videos';
type NodeKind = 'core' | 'hub' | 'style' | 'ad' | 'video';

type GraphNode = {
  id: string;
  label: string;
  kind: NodeKind;
  cluster?: string;
  src?: string;
  thumbnailSrc?: string;
  previewSrc?: string;
  poster?: string;
  alt?: string;
  radius: number;
  width: number;
  height: number;
  seedX: number;
  seedY: number;
};

type GraphEdge = {
  id: string;
  source: string;
  target: string;
  restLength: number;
  strength: number;
};

type SimNode = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fx: number;
  fy: number;
  dragging: boolean;
  phase: number;
};

type ExclusionRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

type CameraState = {
  tx: number;
  ty: number;
  zoom: number;
};

type BoxDim = {
  width: number;
  height: number;
  radius: number;
};

const SB = 'https://kgbsnsahrtsecqmevsfy.supabase.co/storage/v1/object/public/portfolio';
const graphThumb = (id: string) => siteMediaUrl(`public/graph-thumbs/${id}.webp`);
const graphVideoPreview = (id: string) => siteMediaUrl(`public/graph-videos/${id}.mp4`);

/** Convert natural media dimensions into a balanced card box preserving the exact original aspect ratio. */
function fitAspectBox(naturalW: number, naturalH: number, targetArea: number, maxSide = 210): BoxDim {
  if (!naturalW || !naturalH) {
    return { width: 140, height: 140, radius: 80 };
  }
  const ratio = naturalW / naturalH;
  let height = Math.sqrt(targetArea / ratio);
  let width = height * ratio;
  if (width > maxSide) {
    const k = maxSide / width;
    width *= k;
    height *= k;
  }
  if (height > maxSide) {
    const k = maxSide / height;
    width *= k;
    height *= k;
  }
  width = Math.round(width);
  height = Math.round(height);
  return { width, height, radius: Math.round(Math.hypot(width, height) * 0.52) };
}

/* Unified Obsidian Constellation (15 Static Ads + 7 Live Muted Videos = 22 Creatives) */
const ALL_NODES: GraphNode[] = [
  // Pure CloutKart favicon core right in the middle
  { id: 'core', label: 'CloutKart', kind: 'core', radius: 52, width: 92, height: 92, seedX: 0.50, seedY: 0.46 },

  // Vertical & craft hubs
  { id: 'crochet', label: '#crochet', kind: 'hub', cluster: 'crochet', radius: 30, width: 88, height: 32, seedX: 0.41, seedY: 0.31 },
  { id: 'studio', label: '#studio', kind: 'style', radius: 26, width: 76, height: 28, seedX: 0.41, seedY: 0.62 },
  { id: 'editorial', label: '#editorial', kind: 'style', radius: 28, width: 86, height: 28, seedX: 0.58, seedY: 0.22 },
  { id: 'products', label: '#products', kind: 'hub', cluster: 'products', radius: 32, width: 92, height: 32, seedX: 0.61, seedY: 0.64 },
  { id: 'streetwear', label: '#streetwear', kind: 'hub', cluster: 'streetwear', radius: 34, width: 100, height: 32, seedX: 0.72, seedY: 0.37 },
  { id: 'motion', label: '#motion', kind: 'style', radius: 26, width: 78, height: 28, seedX: 0.80, seedY: 0.61 },

  // Top row — Crochet, Products, Streetwear & Video
  { id: 'flowers', label: 'Bloom Crochet', kind: 'ad', cluster: 'crochet', src: siteMediaUrl('public/Flowers.png'), thumbnailSrc: graphThumb('flowers'), alt: 'Crochet flower product ad', radius: 66, width: 96, height: 128, seedX: 0.33, seedY: 0.14 },
  { id: 'luffy', label: 'Straw Hat Keychain', kind: 'ad', cluster: 'crochet', src: siteMediaUrl('public/Luffy.png'), thumbnailSrc: graphThumb('luffy'), alt: 'Straw hat crochet keychain ad', radius: 64, width: 92, height: 130, seedX: 0.43, seedY: 0.13 },
  { id: 'backpack', label: 'Unpack The Adventure', kind: 'ad', cluster: 'products', src: `${SB}/images/e2c3dc6f-c11d-42f5-acbd-fe3ac62bf75d/1779955494894-0.png`, thumbnailSrc: graphThumb('backpack'), alt: 'Canvas travel backpack flatlay ad', radius: 62, width: 108, height: 108, seedX: 0.53, seedY: 0.12 },
  { id: 'cloak', label: 'Cloak Graphic Tee', kind: 'ad', cluster: 'streetwear', src: `${SB}/sections/1780407676856.png`, thumbnailSrc: graphThumb('cloak'), alt: 'Cloak anime streetwear tee ad', radius: 62, width: 108, height: 108, seedX: 0.76, seedY: 0.13 },
  { id: 'elevator', label: 'Steel Mirror Fit', kind: 'ad', cluster: 'streetwear', src: siteMediaUrl('public/adsamples/elevator-mirror.jpeg'), thumbnailSrc: graphThumb('elevator'), alt: 'Streetwear elevator editorial', radius: 62, width: 96, height: 120, seedX: 0.86, seedY: 0.14 },
  { id: 'rooftop', label: 'Rooftop Denim', kind: 'ad', cluster: 'streetwear', src: siteMediaUrl('public/adsamples/rooftop-denim.jpeg'), thumbnailSrc: graphThumb('rooftop'), alt: 'Blue-hour rooftop denim campaign', radius: 64, width: 98, height: 122, seedX: 0.94, seedY: 0.18 },

  // Middle flanks around the centered favicon
  { id: 'fishes', label: 'Ocean Charms', kind: 'ad', cluster: 'crochet', src: siteMediaUrl('public/Fishes.png'), thumbnailSrc: graphThumb('fishes'), alt: 'Crochet fish bag charm ad', radius: 60, width: 106, height: 106, seedX: 0.34, seedY: 0.44 },
  { id: 'vid-boom', label: 'BOOM Energy Reel', kind: 'video', cluster: 'products', src: `${SB}/sections/video-349c0177-8763-44aa-b45c-0696e4e40e20-1786280981762.mp4`, previewSrc: graphVideoPreview('vid-boom'), poster: graphThumb('vid-boom'), alt: 'BOOM cotton candy energy drink video ad', radius: 108, width: 138, height: 242, seedX: 0.62, seedY: 0.44 },
  { id: 'vid-otakawa', label: 'Otakawa Fragrances', kind: 'video', cluster: 'streetwear', src: `${SB}/sections/video-2e7a4df5-6bec-4c11-9f12-879d2e9d8abe-1786851132582.mp4`, previewSrc: graphVideoPreview('vid-otakawa'), poster: graphThumb('vid-otakawa'), alt: 'Otakawa Fragrances cinematic video ad', radius: 108, width: 176, height: 176, seedX: 0.81, seedY: 0.41 },
  { id: 'vid-campfire-fit', label: 'Campfire Outerwear', kind: 'video', cluster: 'streetwear', src: siteMediaUrl('public/adsamples/newsamp-motion-01.mp4'), previewSrc: graphVideoPreview('vid-campfire-fit'), poster: graphThumb('vid-campfire-fit'), alt: 'Outdoor activewear video beside a campfire', radius: 118, width: 148, height: 264, seedX: 0.20, seedY: 0.38 },
  { id: 'vid-gymwear-fit', label: 'Gymwear Fit Check', kind: 'video', cluster: 'streetwear', src: siteMediaUrl('public/adsamples/newsamp-motion-02.mp4'), previewSrc: graphVideoPreview('vid-gymwear-fit'), poster: graphThumb('vid-gymwear-fit'), alt: 'Gymwear fit check video in a training studio', radius: 118, width: 148, height: 264, seedX: 0.85, seedY: 0.28 },
  { id: 'crosswalk', label: 'Crosswalk Stride', kind: 'ad', cluster: 'streetwear', src: siteMediaUrl('public/adsamples/crosswalk-stride.jpeg'), thumbnailSrc: graphThumb('crosswalk'), alt: 'City crosswalk denim campaign', radius: 64, width: 98, height: 122, seedX: 0.95, seedY: 0.48 },

  // Lower band — Crochet, Products, Skincare Video, Streetwear Reel & Denim
  { id: 'patrick', label: 'Studio Plush', kind: 'ad', cluster: 'crochet', src: siteMediaUrl('public/patrick.png'), thumbnailSrc: graphThumb('patrick'), alt: 'Crochet plush studio ad', radius: 62, width: 94, height: 125, seedX: 0.33, seedY: 0.77 },
  { id: 'teddy', label: 'Mr Bean’s Teddy', kind: 'ad', cluster: 'crochet', src: siteMediaUrl('public/teddy.png'), thumbnailSrc: graphThumb('teddy'), alt: 'Handmade crochet teddy ad', radius: 60, width: 96, height: 120, seedX: 0.41, seedY: 0.79 },
  { id: 'boom', label: 'BOOM Static', kind: 'ad', cluster: 'products', src: `${SB}/sections/1786280969687.png`, thumbnailSrc: graphThumb('boom'), alt: 'BOOM cotton candy energy drink static ad', radius: 64, width: 84, height: 148, seedX: 0.49, seedY: 0.79 },
  { id: 'creatine', label: 'Sparkling Creatine', kind: 'ad', cluster: 'products', src: siteMediaUrl('public/adsamples/sparkling-creatine.jpeg'), thumbnailSrc: graphThumb('creatine'), alt: 'Sparkling berry creatine splash ad', radius: 64, width: 82, height: 148, seedX: 0.56, seedY: 0.79 },
  { id: 'vid-sleakco', label: 'SleakCo Skincare', kind: 'video', cluster: 'products', src: `${SB}/sections/video-0be94310-f109-44ac-a90a-ff02f5f8afc8-1786775058214.mp4`, previewSrc: graphVideoPreview('vid-sleakco'), poster: graphThumb('vid-sleakco'), alt: 'SleakCo Skincare UGC video ad', radius: 106, width: 154, height: 206, seedX: 0.66, seedY: 0.76 },
  { id: 'concrete', label: 'Concrete Wash', kind: 'ad', cluster: 'streetwear', src: siteMediaUrl('public/adsamples/concrete-denim.jpeg'), thumbnailSrc: graphThumb('concrete'), alt: 'Minimalist concrete wall denim flatlay', radius: 60, width: 94, height: 118, seedX: 0.82, seedY: 0.77 },
  { id: 'vid-reel', label: 'Streetwear Reel', kind: 'video', cluster: 'streetwear', src: siteMediaUrl('public/WhatsApp Video 2026-12-27 at 13.26.53.mp4'), previewSrc: graphVideoPreview('vid-reel'), poster: graphThumb('vid-reel'), alt: 'Featured streetwear video reel', radius: 108, width: 146, height: 222, seedX: 0.90, seedY: 0.75 },
  { id: 'vid-boots-lifestyle', label: 'Boots by the Ride', kind: 'video', cluster: 'streetwear', src: siteMediaUrl('public/adsamples/newsamp-motion-03.mp4'), previewSrc: graphVideoPreview('vid-boots-lifestyle'), poster: graphThumb('vid-boots-lifestyle'), alt: 'Leather boots beside a car in a streetwear video', radius: 118, width: 148, height: 264, seedX: 0.95, seedY: 0.61 },
  { id: 'cargo', label: 'Cargo Denim Studio', kind: 'ad', cluster: 'streetwear', src: `${SB}/sections/1779962448058.png`, thumbnailSrc: graphThumb('cargo'), alt: 'Wide-leg blue cargo denim studio shoot', radius: 62, width: 104, height: 104, seedX: 0.96, seedY: 0.75 },
];

const ALL_EDGES: GraphEdge[] = [
  // Primary spokes from the glowing center favicon
  { id: 'core-crochet', source: 'core', target: 'crochet', restLength: 170, strength: 0.025 },
  { id: 'core-studio', source: 'core', target: 'studio', restLength: 185, strength: 0.022 },
  { id: 'core-editorial', source: 'core', target: 'editorial', restLength: 235, strength: 0.018 },
  { id: 'core-products', source: 'core', target: 'products', restLength: 225, strength: 0.022 },
  { id: 'core-streetwear', source: 'core', target: 'streetwear', restLength: 295, strength: 0.02 },
  { id: 'core-boom-v', source: 'core', target: 'vid-boom', restLength: 175, strength: 0.024 },

  // Crochet links
  { id: 'cr-flowers', source: 'crochet', target: 'flowers', restLength: 180, strength: 0.032 },
  { id: 'cr-luffy', source: 'crochet', target: 'luffy', restLength: 175, strength: 0.032 },
  { id: 'cr-fishes', source: 'crochet', target: 'fishes', restLength: 155, strength: 0.036 },
  { id: 'cr-patrick', source: 'crochet', target: 'patrick', restLength: 360, strength: 0.012 },

  // Studio links
  { id: 'st-fishes', source: 'studio', target: 'fishes', restLength: 175, strength: 0.022 },
  { id: 'st-patrick', source: 'studio', target: 'patrick', restLength: 165, strength: 0.028 },
  { id: 'st-teddy', source: 'studio', target: 'teddy', restLength: 155, strength: 0.028 },
  { id: 'st-boom', source: 'studio', target: 'boom', restLength: 195, strength: 0.022 },

  // Editorial links
  { id: 'ed-luffy', source: 'editorial', target: 'luffy', restLength: 220, strength: 0.02 },
  { id: 'ed-backpack', source: 'editorial', target: 'backpack', restLength: 125, strength: 0.032 },
  { id: 'ed-cloak', source: 'editorial', target: 'cloak', restLength: 235, strength: 0.02 },

  // Products links
  { id: 'pr-boom', source: 'products', target: 'boom', restLength: 210, strength: 0.026 },
  { id: 'pr-boom-v', source: 'products', target: 'vid-boom', restLength: 165, strength: 0.032 },
  { id: 'pr-creatine', source: 'products', target: 'creatine', restLength: 150, strength: 0.032 },
  { id: 'pr-sleakco-v', source: 'products', target: 'vid-sleakco', restLength: 165, strength: 0.03 },

  // Streetwear links
  { id: 'sw-cloak', source: 'streetwear', target: 'cloak', restLength: 200, strength: 0.028 },
  { id: 'sw-elevator', source: 'streetwear', target: 'elevator', restLength: 265, strength: 0.022 },
  { id: 'sw-rooftop', source: 'streetwear', target: 'rooftop', restLength: 345, strength: 0.018 },
  { id: 'sw-otakawa-v', source: 'streetwear', target: 'vid-otakawa', restLength: 155, strength: 0.034 },
  { id: 'sw-campfire-v', source: 'streetwear', target: 'vid-campfire-fit', restLength: 300, strength: 0.02 },
  { id: 'sw-gymwear-v', source: 'streetwear', target: 'vid-gymwear-fit', restLength: 210, strength: 0.026 },
  { id: 'sw-boots-v', source: 'streetwear', target: 'vid-boots-lifestyle', restLength: 325, strength: 0.018 },
  { id: 'sw-crosswalk', source: 'streetwear', target: 'crosswalk', restLength: 325, strength: 0.018 },
  { id: 'sw-concrete', source: 'streetwear', target: 'concrete', restLength: 350, strength: 0.014 },

  // Motion hub (connects video creatives together!)
  { id: 'mo-otakawa-v', source: 'motion', target: 'vid-otakawa', restLength: 165, strength: 0.03 },
  { id: 'mo-boom-v', source: 'motion', target: 'vid-boom', restLength: 280, strength: 0.014 },
  { id: 'mo-sleakco-v', source: 'motion', target: 'vid-sleakco', restLength: 215, strength: 0.024 },
  { id: 'mo-reel-v', source: 'motion', target: 'vid-reel', restLength: 200, strength: 0.028 },
  { id: 'mo-cargo', source: 'motion', target: 'cargo', restLength: 260, strength: 0.016 },
];

const MODE_OPTIONS: { id: MediaMode; label: string; icon: 'all' | 'pics' | 'videos' }[] = [
  { id: 'all', label: 'All', icon: 'all' },
  { id: 'pics', label: 'All Pics', icon: 'pics' },
  { id: 'videos', label: 'All Videos', icon: 'videos' },
];

const CLUSTER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'crochet', label: 'Crochet' },
  { id: 'streetwear', label: 'Streetwear' },
  { id: 'products', label: 'Products' },
];

const NODE_INDEX = new Map(ALL_NODES.map((node, index) => [node.id, index]));
// Presentation tiers keep the existing simulation and node interactions intact.
const FEATURED_NODE_IDS = new Set(['flowers', 'vid-boom', 'crosswalk', 'vid-reel']);
const PERIPHERAL_NODE_IDS = new Set(['rooftop', 'cargo', 'patrick', 'concrete']);

function getNodeVisualScale(node: GraphNode): number {
  if (node.kind === 'core') return 96 / node.width;
  if (FEATURED_NODE_IDS.has(node.id)) return 1.15;
  if (PERIPHERAL_NODE_IDS.has(node.id)) return 0.82;
  return 1;
}

function getBoxEdgePoint(
  from: SimNode,
  to: SimNode,
  width: number,
  height: number,
  scale: number,
): [number, number] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) + Math.abs(dy) < 0.001) return [from.x, from.y];

  const halfWidth = Math.max(0.5, width * scale * 0.5);
  const halfHeight = Math.max(0.5, height * scale * 0.5);
  const edgeFactor = Math.min(
    1,
    Math.abs(dx) > 0.001 ? halfWidth / Math.abs(dx) : Number.POSITIVE_INFINITY,
    Math.abs(dy) > 0.001 ? halfHeight / Math.abs(dy) : Number.POSITIVE_INFINITY,
  );
  return [from.x + dx * edgeFactor, from.y + dy * edgeFactor];
}

function buildAdjacency() {
  const map = new Map<string, Set<string>>();
  for (const node of ALL_NODES) map.set(node.id, new Set([node.id]));
  for (const edge of ALL_EDGES) {
    map.get(edge.source)?.add(edge.target);
    map.get(edge.target)?.add(edge.source);
  }
  return map;
}

const ADJACENCY = buildAdjacency();

function MutedLoopVideo({
  src,
  poster,
  label,
  onMeta,
}: {
  src: string;
  poster?: string;
  label: string;
  onMeta: (width: number, height: number) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.defaultMuted = true;
    video.muted = true;
    video.volume = 0;
    const p = video.play();
    if (p) p.catch(() => { /* Autoplay may be blocked by browser policy. */ });
  }, [src]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      autoPlay
      loop
      playsInline
      preload="metadata"
      draggable={false}
      aria-label={label}
      onLoadedMetadata={(event) => {
        const v = event.currentTarget;
        if (v.videoWidth > 0 && v.videoHeight > 0) {
          onMeta(v.videoWidth, v.videoHeight);
        }
      }}
    />
  );
}

const MOBILE_SEEDS: Record<string, [number, number]> = {
  core: [0.50, 0.50],

  // Hubs ringing the center favicon symmetrically
  crochet: [0.27, 0.36],
  editorial: [0.50, 0.25],
  streetwear: [0.73, 0.36],
  studio: [0.27, 0.65],
  products: [0.50, 0.74],
  motion: [0.73, 0.65],

  // Top arc — Crochet, Products, Video, Streetwear
  flowers: [0.11, 0.13],
  luffy: [0.28, 0.11],
  backpack: [0.44, 0.10],
  cloak: [0.76, 0.11],
  elevator: [0.90, 0.14],

  // Upper sides
  fishes: [0.10, 0.35],
  rooftop: [0.90, 0.34],

  // Mid flanks
  'vid-boom': [0.12, 0.54],
  'vid-otakawa': [0.88, 0.53],
  'vid-campfire-fit': [0.10, 0.47],
  'vid-gymwear-fit': [0.90, 0.21],
  'vid-boots-lifestyle': [0.90, 0.58],

  // Lower sides
  patrick: [0.10, 0.73],
  crosswalk: [0.90, 0.72],

  // Bottom arc
  teddy: [0.13, 0.89],
  boom: [0.27, 0.90],
  creatine: [0.41, 0.90],
  'vid-sleakco': [0.55, 0.90],
  concrete: [0.81, 0.88],
  'vid-reel': [0.89, 0.87],
  cargo: [0.35, 0.49],
};

function getNodeSeed(node: GraphNode, isDesktop: boolean): [number, number] {
  if (!isDesktop && MOBILE_SEEDS[node.id]) {
    return MOBILE_SEEDS[node.id];
  }
  return [node.seedX, node.seedY];
}

function seedSimulation(width: number, height: number, isDesktop: boolean): SimNode[] {
  return ALL_NODES.map((node, index) => {
    const [sx, sy] = getNodeSeed(node, isDesktop);
    return {
      x: sx * width,
      y: sy * height,
      vx: 0,
      vy: 0,
      fx: 0,
      fy: 0,
      dragging: false,
      phase: index * 1.13,
    };
  });
}

function stepPhysics(
  sim: SimNode[],
  dims: Map<string, BoxDim>,
  width: number,
  height: number,
  scale: number,
  timeSec: number,
  ambient: boolean,
  isDesktop: boolean,
  copyRect: ExclusionRect | null,
  pointer: { x: number; y: number; active: boolean },
  cameraZoomed: boolean,
) {
  const cx = width * (isDesktop ? 0.56 : 0.5);
  const cy = isDesktop ? height * 0.46 : height * 0.5;
  const count = ALL_NODES.length;

  for (let i = 0; i < count; i += 1) {
    sim[i].fx = 0;
    sim[i].fy = 0;
  }

  for (let i = 0; i < count; i += 1) {
    const a = sim[i];
    const nodeA = ALL_NODES[i];
    if (nodeA.kind === 'core') continue;
    const dimA = dims.get(nodeA.id);
    const radA = dimA ? dimA.radius : nodeA.radius;
    for (let j = i + 1; j < count; j += 1) {
      const b = sim[j];
      const nodeB = ALL_NODES[j];
      if (nodeB.kind === 'core') continue;
      const dimB = dims.get(nodeB.id);
      const radB = dimB ? dimB.radius : nodeB.radius;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let distSq = dx * dx + dy * dy;
      if (distSq < 1) {
        dx = 0.5;
        dy = -0.5;
        distSq = 0.5;
      }
      const dist = Math.sqrt(distSq);
      const minGap = (radA + radB) * scale * 0.9 + 8;
      const force = dist < minGap
        ? (minGap - dist) * 0.24
        : (1450 * scale * scale) / distSq;
      const nx = dx / dist;
      const ny = dy / dist;
      a.fx -= nx * force;
      a.fy -= ny * force;
      b.fx += nx * force;
      b.fy += ny * force;
    }
  }

  const coreClearance = 70 * scale;
  for (let i = 0; i < count; i += 1) {
    const node = ALL_NODES[i];
    if (node.kind === 'core') continue;
    const s = sim[i];
    const rad = dims.get(node.id)?.radius ?? node.radius;
    const dx = s.x - cx;
    const dy = s.y - cy;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const minDist = coreClearance + (rad * scale * 0.72);
    if (dist < minDist) {
      const push = (minDist - dist) * 0.28;
      s.fx += (dx / dist) * push;
      s.fy += (dy / dist) * push;
    }
  }

  for (const edge of ALL_EDGES) {
    const si = NODE_INDEX.get(edge.source);
    const ti = NODE_INDEX.get(edge.target);
    if (si === undefined || ti === undefined) continue;
    const nodeA = ALL_NODES[si];
    const nodeB = ALL_NODES[ti];
    const a = sim[si];
    const b = sim[ti];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const targetLen = edge.restLength * scale;
    const pull = (dist - targetLen) * edge.strength * 0.76;
    const nx = dx / dist;
    const ny = dy / dist;
    if (nodeA.kind !== 'core') {
      a.fx += nx * pull;
      a.fy += ny * pull;
    }
    if (nodeB.kind !== 'core') {
      b.fx -= nx * pull;
      b.fy -= ny * pull;
    }
  }

  const driftFactor = cameraZoomed ? 0.22 : 1;

  for (let i = 0; i < count; i += 1) {
    const s = sim[i];
    const node = ALL_NODES[i];
    if (node.kind === 'core') {
      const targetX = cx + (pointer.active && !cameraZoomed ? (pointer.x - cx) * 0.02 : 0);
      const targetY = cy + (pointer.active && !cameraZoomed ? (pointer.y - cy) * 0.02 : 0);
      s.x += (targetX - s.x) * 0.12;
      s.y += (targetY - s.y) * 0.12;
      s.vx = 0;
      s.vy = 0;
      continue;
    }

    const [seedX, seedY] = getNodeSeed(node, isDesktop);
    const driftAmpX = ambient ? (node.kind === 'ad' || node.kind === 'video' ? (isDesktop ? 22 : 9) : (isDesktop ? 14 : 6)) * scale * driftFactor : 0;
    const driftAmpY = ambient ? (node.kind === 'ad' || node.kind === 'video' ? (isDesktop ? 19 : 8) : (isDesktop ? 12 : 5)) * scale * driftFactor : 0;
    const freqX = 0.54 + (i % 4) * 0.09;
    const freqY = 0.43 + (i % 5) * 0.08;
    const orbitX = Math.sin(timeSec * freqX + s.phase) * driftAmpX
      + Math.cos(timeSec * 0.26 + s.phase * 1.5) * driftAmpX * 0.35;
    const orbitY = Math.cos(timeSec * freqY + s.phase * 1.15) * driftAmpY
      + Math.sin(timeSec * 0.3 + s.phase * 0.85) * driftAmpY * 0.35;

    const homeX = seedX * width + orbitX;
    const homeY = seedY * height + orbitY;
    const homeStrength = node.kind === 'ad' || node.kind === 'video' ? (isDesktop ? 0.032 : 0.055) : (isDesktop ? 0.028 : 0.045);
    s.fx += (homeX - s.x) * homeStrength;
    s.fy += (homeY - s.y) * homeStrength;

    if (pointer.active && !s.dragging && !cameraZoomed) {
      const pdx = s.x - pointer.x;
      const pdy = s.y - pointer.y;
      const pDist = Math.hypot(pdx, pdy);
      const influence = 175 * scale;
      if (pDist > 42 && pDist < influence) {
        const push = ((influence - pDist) / influence) * 0.95;
        s.fx += (pdx / pDist) * push;
        s.fy += (pdy / pDist) * push;
      }
    }

    if (isDesktop && copyRect && (node.kind === 'ad' || node.kind === 'video')) {
      const dim = dims.get(node.id);
      const halfW = ((dim?.width ?? node.width) * scale) * 0.5;
      const safeLeft = copyRect.right + halfW + 34 * scale;
      if (s.x < safeLeft) s.fx += Math.min(64, (safeLeft - s.x) * 0.55 + 4);
    }
  }

  const hudSafeBottom = isDesktop ? Math.round(62 * scale) : 14;
  for (let i = 0; i < count; i += 1) {
    const s = sim[i];
    const node = ALL_NODES[i];
    if (node.kind === 'core' || s.dragging) {
      s.vx = 0;
      s.vy = 0;
      continue;
    }

    s.vx = (s.vx + s.fx) * 0.84;
    s.vy = (s.vy + s.fy) * 0.84;

    const maxSpeed = 12;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed > maxSpeed) {
      s.vx = (s.vx / speed) * maxSpeed;
      s.vy = (s.vy / speed) * maxSpeed;
    }

    s.x += s.vx;
    s.y += s.vy;

    const dim = dims.get(node.id);
    const padX = ((dim?.width ?? node.width) * scale) * 0.5 + 8 * scale;
    const padY = ((dim?.height ?? node.height) * scale) * 0.5 + 8 * scale;
    const mediaSafeLeft = isDesktop && copyRect && (node.kind === 'ad' || node.kind === 'video')
      ? copyRect.right + ((dim?.width ?? node.width) * scale) * 0.5 + 34 * scale
      : padX;
    if (s.x < mediaSafeLeft) { s.x = mediaSafeLeft; s.vx = Math.max(0, s.vx * -0.2); }
    if (s.x > width - padX) { s.x = width - padX; s.vx *= -0.45; }
    if (s.y < padY) { s.y = padY; s.vy *= -0.45; }
    if (s.y > height - padY - hudSafeBottom) {
      s.y = height - padY - hudSafeBottom;
      s.vy *= -0.45;
    }
  }
}

export default function HeroGraph({ children }: { children?: ReactNode }) {
  const [mediaMode, setMediaMode] = useState<MediaMode>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoomNodeId, setZoomNodeId] = useState<string | null>(null);
  const [activeCluster, setActiveCluster] = useState<string>('all');
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoPaused, setVideoPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [naturalBoxes, setNaturalBoxes] = useState<Record<string, BoxDim>>({});

  const stageRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const sideCopyRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLElement | null)[]>([]);
  const selectedMediaIdRef = useRef<string | null>(null);
  const edgeRefs = useRef<(SVGLineElement | null)[]>([]);
  const simRef = useRef<SimNode[]>([]);
  const dimsRef = useRef<Map<string, BoxDim>>(new Map());
  const cameraStateRef = useRef<CameraState>({ tx: 0, ty: 0, zoom: 1 });
  const zoomNodeIdRef = useRef<string | null>(null);
  const zoomTargetRef = useRef<{ screenX: number; screenY: number } | null>(null);
  const lastZoomOutRef = useRef<{ id: string; at: number } | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const sizeRef = useRef<{
    width: number;
    height: number;
    scale: number;
    isDesktop: boolean;
    copyRect: ExclusionRect | null;
  }>({ width: 1440, height: 820, scale: 1, isDesktop: true, copyRect: null });
  const dragRef = useRef<{
    index: number;
    pointerId: number;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    moved: boolean;
    lastX: number;
    lastY: number;
  } | null>(null);

  useEffect(() => {
    zoomNodeIdRef.current = zoomNodeId;
  }, [zoomNodeId]);

  useEffect(() => {
    const map = new Map<string, BoxDim>();
    for (const node of ALL_NODES) {
      map.set(node.id, naturalBoxes[node.id] ?? { width: node.width, height: node.height, radius: node.radius });
    }
    dimsRef.current = map;
  }, [naturalBoxes]);

  const registerNaturalSize = useCallback((id: string, kind: NodeKind, nw: number, nh: number) => {
    const box = kind === 'video'
      ? fitAspectBox(nw, nh, 31500, 264)
      : fitAspectBox(nw, nh, 11800, 152);
    setNaturalBoxes((prev) => {
      const existing = prev[id];
      if (existing && existing.width === box.width && existing.height === box.height) return prev;
      return { ...prev, [id]: box };
    });
  }, []);

  const mediaItems = useMemo(
    () => ALL_NODES.filter((node) => {
      if (mediaMode === 'pics') return node.kind === 'ad';
      if (mediaMode === 'videos') return node.kind === 'video';
      return node.kind === 'ad' || node.kind === 'video';
    }),
    [mediaMode],
  );

  const activeItem = selectedMediaId ? ALL_NODES[NODE_INDEX.get(selectedMediaId) ?? -1] : null;

  const getActiveVideo = () => {
    const index = selectedMediaId ? NODE_INDEX.get(selectedMediaId) : undefined;
    return index === undefined ? null : nodeRefs.current[index]?.querySelector('video') ?? null;
  };

  const picCount = useMemo(() => ALL_NODES.filter((n) => n.kind === 'ad').length, []);
  const videoCount = useMemo(() => ALL_NODES.filter((n) => n.kind === 'video').length, []);

  const syncDom = useCallback(() => {
    const sim = simRef.current;
    if (sim.length !== ALL_NODES.length) return;
    const graphScale = sizeRef.current.scale;

    for (let i = 0; i < ALL_NODES.length; i += 1) {
      const el = nodeRefs.current[i];
      if (!el) continue;
      el.style.transform = `translate3d(${sim[i].x.toFixed(1)}px, ${sim[i].y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }

    for (let i = 0; i < ALL_EDGES.length; i += 1) {
      const line = edgeRefs.current[i];
      if (!line) continue;
      const edge = ALL_EDGES[i];
      const si = NODE_INDEX.get(edge.source);
      const ti = NODE_INDEX.get(edge.target);
      if (si === undefined || ti === undefined) continue;
      const sourceNode = ALL_NODES[si];
      const targetNode = ALL_NODES[ti];
      const sourceDim = dimsRef.current.get(sourceNode.id) ?? sourceNode;
      const targetDim = dimsRef.current.get(targetNode.id) ?? targetNode;
      const sourceScale = graphScale * getNodeVisualScale(sourceNode);
      const targetScale = graphScale * getNodeVisualScale(targetNode);
      const [x1, y1] = getBoxEdgePoint(sim[si], sim[ti], sourceDim.width, sourceDim.height, sourceScale);
      const [x2, y2] = getBoxEdgePoint(sim[ti], sim[si], targetDim.width, targetDim.height, targetScale);
      line.setAttribute('x1', x1.toFixed(1));
      line.setAttribute('y1', y1.toFixed(1));
      line.setAttribute('x2', x2.toFixed(1));
      line.setAttribute('y2', y2.toFixed(1));
    }
  }, []);

  const applyCamera = useCallback((instant = false) => {
    const cameraEl = cameraRef.current;
    if (!cameraEl) return;

    const { width, height, scale, isDesktop, copyRect } = sizeRef.current;
    const sim = simRef.current;
    const selectedId = selectedMediaIdRef.current;
    const focusId = selectedId ?? zoomNodeIdRef.current;
    let targetZoom = 1;
    let targetTx = 0;
    let targetTy = 0;

    if (focusId) {
      const fi = NODE_INDEX.get(focusId);
      const node = fi !== undefined ? ALL_NODES[fi] : undefined;
      if (fi !== undefined && node && sim[fi]) {
        const dim = dimsRef.current.get(focusId);
        if (selectedId) {
          const cardWidth = (dim?.width ?? node.width) * scale;
          const cardHeight = (dim?.height ?? node.height) * scale;
          targetZoom = Math.max(1.3, Math.min(5.5, Math.min(width * 0.78, 560) / cardWidth, height * 0.66 / cardHeight));
          targetTx = width * 0.5 - sim[fi].x * targetZoom;
          targetTy = height * 0.5 - sim[fi].y * targetZoom;
        } else {
        targetZoom = isDesktop ? 1.54 : 1.3;
        // Zoom directly around the hovered node's own screen anchor so the card stays pinned
        // under the cursor (zero jitter/ping-pong!), clamped only to keep it cleanly on screen.
        const anchor = zoomTargetRef.current;
        const desiredX = anchor ? anchor.screenX : sim[fi].x;
        const desiredY = anchor ? anchor.screenY : sim[fi].y;
        const halfW = ((dim?.width ?? node.width) * scale * targetZoom) * 0.5 + 24;
        const halfH = ((dim?.height ?? node.height) * scale * targetZoom) * 0.5 + 24;
        const minX = (isDesktop && copyRect ? copyRect.right + 34 * scale : 0) + halfW;
        const maxX = Math.max(minX, width - halfW);
        const minY = halfH;
        const maxY = Math.max(minY, height - 66 * scale - halfH);
        const screenX = Math.min(maxX, Math.max(minX, desiredX));
        const screenY = Math.min(maxY, Math.max(minY, desiredY));
        targetTx = screenX - sim[fi].x * targetZoom;
        targetTy = screenY - sim[fi].y * targetZoom;
        }
      }
    }

    const cam = cameraStateRef.current;
    const ease = instant ? 1 : 0.095;
    cam.zoom += (targetZoom - cam.zoom) * ease;
    cam.tx += (targetTx - cam.tx) * ease;
    cam.ty += (targetTy - cam.ty) * ease;

    cameraEl.style.setProperty('--graph-camera-zoom', cam.zoom.toFixed(4));
    cameraEl.style.setProperty('--graph-camera-inverse-zoom', (1 / cam.zoom).toFixed(4));
    cameraEl.style.transform = `translate3d(${cam.tx.toFixed(2)}px, ${cam.ty.toFixed(2)}px, 0) scale(${cam.zoom.toFixed(4)})`;
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) applyCamera(true);
  }, [selectedMediaId, zoomNodeId, applyCamera]);

  const resetGraph = useCallback((reduced = false) => {
    const { width, height, scale, isDesktop, copyRect } = sizeRef.current;
    const sim = seedSimulation(width, height, isDesktop);
    if (isDesktop && copyRect) {
      ALL_NODES.forEach((node, index) => {
        if (node.kind !== 'ad' && node.kind !== 'video') return;
        const dim = dimsRef.current.get(node.id) ?? node;
        sim[index].x = Math.max(sim[index].x, copyRect.right + dim.width * scale * 0.5 + 34 * scale);
      });
    }
    const warmup = reduced ? 240 : 180;
    const idlePointer = { x: 0, y: 0, active: false };
    for (let step = 0; step < warmup; step += 1) {
      stepPhysics(sim, dimsRef.current, width, height, scale, 0, false, isDesktop, copyRect, idlePointer, false);
    }
    simRef.current = sim;
    zoomNodeIdRef.current = null;
    selectedMediaIdRef.current = null;
    zoomTargetRef.current = null;
    setZoomNodeId(null);
    setSelectedMediaId(null);
    setHoveredId(null);
    cameraStateRef.current = { tx: 0, ty: 0, zoom: 1 };
    if (cameraRef.current) {
      cameraRef.current.style.setProperty('--graph-camera-zoom', '1');
      cameraRef.current.style.setProperty('--graph-camera-inverse-zoom', '1');
      cameraRef.current.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
    }
    syncDom();
  }, [syncDom]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let inView = true;
    let lastMobileFrameAt = 0;

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(280, rect.width);
      const height = Math.max(360, rect.height);
      const isDesktop = window.innerWidth > 900;
      const scale = isDesktop
        ? Math.min(2.6, Math.max(0.68, Math.min(width / 1560, height / 810)))
        : Math.min(0.68, Math.max(0.39, Math.min(width / 760, height / 800)));

      let copyRect: ExclusionRect | null = null;
      if (isDesktop && sideCopyRef.current) {
        const cr = sideCopyRef.current.getBoundingClientRect();
        if (cr.width > 0 && cr.height > 0) {
          copyRect = {
            left: cr.left - rect.left,
            top: cr.top - rect.top,
            right: cr.right - rect.left,
            bottom: cr.bottom - rect.top,
          };
        }
      }

      sizeRef.current = { width, height, scale, isDesktop, copyRect };
      stage.style.setProperty('--graph-scale', scale.toFixed(3));
    };

    nodeRefs.current.length = ALL_NODES.length;
    edgeRefs.current.length = ALL_EDGES.length;
    measure();
    resetGraph(motion.matches);

    const tick = (now: number) => {
      rafId = 0;
      if (!inView) return;
      if (motion.matches) {
        applyCamera(true);
        return;
      }
      if (!sizeRef.current.isDesktop && now - lastMobileFrameAt < 1000 / 30) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastMobileFrameAt = now;
      const { width, height, scale, isDesktop, copyRect } = sizeRef.current;
      const nowSec = now / 1000;
      stepPhysics(
        simRef.current, dimsRef.current,
        width, height, scale, nowSec, true, isDesktop, copyRect,
        pointerRef.current, zoomNodeIdRef.current !== null || selectedMediaIdRef.current !== null,
      );
      syncDom();
      applyCamera(false);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (motion.matches) {
        applyCamera(true);
        return;
      }
      if (!rafId && inView) rafId = window.requestAnimationFrame(tick);
    };

    const resizeObserver = new ResizeObserver(() => {
      const prevW = sizeRef.current.width;
      const prevH = sizeRef.current.height;
      measure();
      const { width, height, scale, isDesktop, copyRect } = sizeRef.current;
      if (prevW > 0 && prevH > 0 && simRef.current.length === ALL_NODES.length) {
        const rx = width / prevW;
        const ry = height / prevH;
        for (const s of simRef.current) {
          s.x *= rx;
          s.y *= ry;
        }
        const idlePointer = { x: 0, y: 0, active: false };
        for (let step = 0; step < 50; step += 1) {
          stepPhysics(simRef.current, dimsRef.current, width, height, scale, 0, false, isDesktop, copyRect, idlePointer, false);
        }
        syncDom();
      } else {
        resetGraph(motion.matches);
      }
      start();
    });

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        if (inView) start();
      },
      { rootMargin: '80px 0px' },
    );

    resizeObserver.observe(stage);
    if (sideCopyRef.current) resizeObserver.observe(sideCopyRef.current);
    intersectionObserver.observe(stage);
    motion.addEventListener('change', start);
    start();

    return () => {
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      motion.removeEventListener('change', start);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [resetGraph, syncDom, applyCamera]);

  const activeFocusId = selectedMediaId ?? zoomNodeId ?? hoveredId;

  const matchesFilters = useCallback((node: GraphNode) => {
    if (node.kind === 'core') return true;
    if (mediaMode === 'pics' && node.kind === 'video') return false;
    if (mediaMode === 'videos' && node.kind === 'ad') return false;
    if (activeCluster === 'all') return true;
    if (node.kind === 'ad' || node.kind === 'video') return node.cluster === activeCluster;
    if (node.kind === 'hub') return node.cluster === activeCluster;
    // Style hubs stay lit if they connect to any visible matching node
    const neighbors = ADJACENCY.get(node.id);
    if (!neighbors) return false;
    for (const id of neighbors) {
      const ni = NODE_INDEX.get(id);
      if (ni === undefined) continue;
      const nb = ALL_NODES[ni];
      if (nb.cluster === activeCluster) {
        if (mediaMode === 'pics' && nb.kind === 'video') continue;
        if (mediaMode === 'videos' && nb.kind === 'ad') continue;
        return true;
      }
    }
    return false;
  }, [mediaMode, activeCluster]);

  const highlightedNodes = useMemo(() => {
    if (activeFocusId) return ADJACENCY.get(activeFocusId) ?? new Set([activeFocusId]);
    if (mediaMode === 'all' && activeCluster === 'all') return null;

    const set = new Set<string>();
    for (const node of ALL_NODES) {
      if (matchesFilters(node)) set.add(node.id);
    }
    return set;
  }, [activeFocusId, mediaMode, activeCluster, matchesFilters]);

  const releaseZoom = useCallback((nodeId?: string) => {
    const id = nodeId ?? zoomNodeIdRef.current;
    if (id) lastZoomOutRef.current = { id, at: performance.now() };
    selectedMediaIdRef.current = null;
    setSelectedMediaId(null);
    zoomNodeIdRef.current = null;
    zoomTargetRef.current = null;
    setZoomNodeId(null);
    setHoveredId(null);
  }, []);

  const openMedia = useCallback((node: GraphNode) => {
    if (selectedMediaIdRef.current === node.id) return;
    if (!mediaItems.some((item) => item.id === node.id)) setMediaMode('all');
    selectedMediaIdRef.current = node.id;
    zoomNodeIdRef.current = null;
    zoomTargetRef.current = null;
    setZoomNodeId(null);
    setHoveredId(node.id);
    setSelectedMediaId(node.id);
    pointerRef.current.active = false;
    const stage = stageRef.current;
    if (stage) {
      const rect = stage.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        stage.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    }
  }, [mediaItems]);

  const navigateMedia = useCallback((direction: number) => {
    const index = mediaItems.findIndex((item) => item.id === selectedMediaIdRef.current);
    if (index !== -1) openMedia(mediaItems[(index + direction + mediaItems.length) % mediaItems.length]);
  }, [mediaItems, openMedia]);

  useEffect(() => {
    if (!selectedMediaId) return;
    const index = NODE_INDEX.get(selectedMediaId);
    const video = index === undefined ? null : nodeRefs.current[index]?.querySelector('video');
    setVideoMuted(true);
    setVideoPaused(false);
    return () => {
      if (video) {
        video.muted = true;
        video.volume = 0;
        if (video.paused) void video.play().catch(() => {});
      }
    };
  }, [selectedMediaId]);

  useEffect(() => {
    if (!selectedMediaId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') releaseZoom();
      if (event.key === 'ArrowRight') navigateMedia(1);
      if (event.key === 'ArrowLeft') navigateMedia(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedMediaId, releaseZoom, navigateMedia]);

  const enterZoom = useCallback((nodeId: string, index: number) => {
    if (selectedMediaIdRef.current) return;
    const recent = lastZoomOutRef.current;
    if (recent && recent.id === nodeId && performance.now() - recent.at < 260) return;
    if (zoomNodeIdRef.current !== nodeId) {
      const simNode = simRef.current[index];
      if (simNode) {
        const cam = cameraStateRef.current;
        zoomTargetRef.current = {
          screenX: simNode.x * cam.zoom + cam.tx,
          screenY: simNode.y * cam.zoom + cam.ty,
        };
      }
      zoomNodeIdRef.current = nodeId;
      setZoomNodeId(nodeId);
    }
  }, []);

  const handlePointerDown = (index: number, event: ReactPointerEvent<HTMLElement>) => {
    if (selectedMediaIdRef.current || ALL_NODES[index].kind === 'core' || event.pointerType === 'touch') return;
    const stage = stageRef.current;
    const simNode = simRef.current[index];
    if (!stage || !simNode) return;

    const rect = stage.getBoundingClientRect();
    const cam = cameraStateRef.current;
    const px = (event.clientX - rect.left - cam.tx) / cam.zoom;
    const py = (event.clientY - rect.top - cam.ty) / cam.zoom;

    simNode.dragging = true;
    dragRef.current = {
      index,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: simNode.x - px,
      offsetY: simNode.y - py,
      moved: false,
      lastX: px,
      lastY: py,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setHoveredId(ALL_NODES[index].id);
    setIsDragging(true);
  };

  const handlePointerMove = (index: number, event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || drag.index !== index || !stage) return;

    const rect = stage.getBoundingClientRect();
    const cam = cameraStateRef.current;
    const px = (event.clientX - rect.left - cam.tx) / cam.zoom;
    const py = (event.clientY - rect.top - cam.ty) / cam.zoom;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 6) {
      drag.moved = true;
      zoomNodeIdRef.current = null;
      zoomTargetRef.current = null;
      setZoomNodeId(null);
    }

    const simNode = simRef.current[index];
    const { width, height, scale, isDesktop, copyRect } = sizeRef.current;
    const pad = 34 * scale;
    const node = ALL_NODES[index];
    const dim = dimsRef.current.get(node.id) ?? node;
    const mediaSafeLeft = isDesktop && copyRect && (node.kind === 'ad' || node.kind === 'video')
      ? copyRect.right + dim.width * scale * 0.5 + 34 * scale
      : pad;
    simNode.x = Math.min(width - pad, Math.max(mediaSafeLeft, px + drag.offsetX));
    simNode.y = Math.min(height - pad - 54 * scale, Math.max(pad, py + drag.offsetY));
    simNode.vx = (px - drag.lastX) * 0.45;
    simNode.vy = (py - drag.lastY) * 0.45;
    drag.lastX = px;
    drag.lastY = py;
    syncDom();
  };

  const handlePointerUp = (index: number, event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.index !== index) return;

    const simNode = simRef.current[index];
    if (simNode) simNode.dragging = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const wasClick = !drag.moved;
    dragRef.current = null;
    setIsDragging(false);

    if (wasClick) {
      const node = ALL_NODES[index];
      if (node.kind === 'ad' || node.kind === 'video') {
        openMedia(node);
      } else if (node.kind === 'hub' && node.cluster) {
        setActiveCluster((prev) => (prev === node.cluster ? 'all' : node.cluster!));
      }
    }
  };

  const handleTouchClick = (node: GraphNode) => {
    if (node.kind === 'ad' || node.kind === 'video') {
      openMedia(node);
    } else if (node.kind === 'hub' && node.cluster) {
      setActiveCluster((prev) => (prev === node.cluster ? 'all' : node.cluster!));
    } else if (node.kind === 'core') {
      setActiveCluster('all');
      setMediaMode('all');
      releaseZoom();
    }
  };

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || selectedMediaIdRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const sx = event.clientX - rect.left;
    const sy = event.clientY - rect.top;
    const cam = cameraStateRef.current;
    pointerRef.current = {
      x: (sx - cam.tx) / cam.zoom,
      y: (sy - cam.ty) / cam.zoom,
      active: true,
    };

    const zId = zoomNodeIdRef.current;
    if (zId && !dragRef.current) {
      const zi = NODE_INDEX.get(zId);
      const zNode = zi !== undefined ? ALL_NODES[zi] : undefined;
      if (zi !== undefined && zNode && simRef.current[zi]) {
        const { scale } = sizeRef.current;
        const dim = dimsRef.current.get(zId);
        const halfW = ((dim?.width ?? zNode.width) * scale * cam.zoom) * 0.5 + 32 * scale;
        const halfH = ((dim?.height ?? zNode.height) * scale * cam.zoom) * 0.5 + 32 * scale;
        const nodeScreenX = simRef.current[zi].x * cam.zoom + cam.tx;
        const nodeScreenY = simRef.current[zi].y * cam.zoom + cam.ty;
        const anchor = zoomTargetRef.current;
        const outsideLiveCard = Math.abs(sx - nodeScreenX) > halfW || Math.abs(sy - nodeScreenY) > halfH;
        const outsideStartAnchor = !anchor
          || Math.abs(sx - anchor.screenX) > halfW
          || Math.abs(sy - anchor.screenY) > halfH;
        if (outsideLiveCard && outsideStartAnchor) {
          releaseZoom(zId);
        }
      }
    }
  };

  return (
    <section
      className={`hero-graph hero-graph--full hero-graph--${mediaMode}${isDragging ? ' is-dragging' : ''}${highlightedNodes ? ' has-focus' : ''}${zoomNodeId || selectedMediaId ? ' is-camera-zoomed' : ''}${selectedMediaId ? ' is-inspecting' : ''}`}
      aria-label="CloutKart interactive creative graph"
    >
      <div className="hero-graph-mobile-copy">{children}</div>

      <div
        ref={stageRef}
        className="hero-graph-stage"
        onDoubleClick={() => resetGraph(window.matchMedia('(prefers-reduced-motion: reduce)').matches)}
        onPointerMove={handleStagePointerMove}
        onPointerLeave={() => {
          pointerRef.current.active = false;
          if (!dragRef.current && !selectedMediaIdRef.current) releaseZoom();
        }}
        onClick={(event) => {
          if (selectedMediaIdRef.current && !(event.target as Element).closest('button')) {
            releaseZoom();
          } else if (event.target === event.currentTarget && zoomNodeIdRef.current) {
            releaseZoom();
          }
        }}
      >
        <div className="hero-graph-grid" aria-hidden="true" />
        <div className="hero-graph-glow" aria-hidden="true" />

        {/* Stationary left-side hero copy stays razor-sharp while the graph camera dives in */}
        <div ref={sideCopyRef} className="hero-graph-side-copy">{children}</div>

        {/* Camera viewport layer: smoothly zooms into ANY hovered picture OR video's subgraph */}
        <div ref={cameraRef} className="hero-graph-camera">
          <svg className="hero-graph-edges" aria-hidden="true">
            {ALL_EDGES.map((edge, idx) => {
              const isEdgeActive = activeFocusId
                ? edge.source === activeFocusId || edge.target === activeFocusId
                : highlightedNodes
                  ? highlightedNodes.has(edge.source) && highlightedNodes.has(edge.target)
                  : false;
              const isEdgeDim = Boolean(highlightedNodes && !isEdgeActive);
              const sourceIndex = NODE_INDEX.get(edge.source);
              const tier = edge.source === 'core' || edge.target === 'core'
                ? 'primary'
                : sourceIndex !== undefined && ALL_NODES[sourceIndex].kind === 'style'
                  ? 'peripheral'
                  : 'secondary';
              return (
                <line
                  key={edge.id}
                  ref={(el) => { edgeRefs.current[idx] = el; }}
                  className={`hero-graph-edge hero-graph-edge--${tier}${isEdgeActive ? ' is-active' : ''}${isEdgeDim ? ' is-dim' : ''}`}
                />
              );
            })}
          </svg>

          <div className="hero-graph-nodes">
            {ALL_NODES.map((node, index) => {
              const isFocus = activeFocusId === node.id;
              const isNeighbor = Boolean(highlightedNodes?.has(node.id) && !isFocus);
              const isDim = Boolean(highlightedNodes && !highlightedNodes.has(node.id));
              const isFilterOn = node.kind === 'hub' && node.cluster === activeCluster;
              const box = naturalBoxes[node.id] ?? { width: node.width, height: node.height, radius: node.radius };
              const isMedia = node.kind === 'ad' || node.kind === 'video';

              const className = [
                'hero-graph-node',
                `hero-graph-node--${node.kind}`,
                isMedia ? (FEATURED_NODE_IDS.has(node.id) ? 'is-featured' : 'is-supporting') : '',
                PERIPHERAL_NODE_IDS.has(node.id) ? 'is-peripheral' : '',
                isFocus ? 'is-focus' : '',
                isNeighbor ? 'is-neighbor' : '',
                isDim ? 'is-dim' : '',
                isFilterOn ? 'is-selected' : '',
              ].filter(Boolean).join(' ');

              return (
                <button
                  key={node.id}
                  type="button"
                  ref={(el) => { nodeRefs.current[index] = el; }}
                  className={className}
                  style={
                    isMedia
                      ? ({
                          width: `calc(${box.width}px * var(--graph-scale, 1))`,
                          height: `calc(${box.height}px * var(--graph-scale, 1))`,
                        })
                      : undefined
                  }
                  aria-label={
                    node.kind === 'ad'
                      ? `Inspect ${node.label} (hover to zoom, click to center)`
                      : node.kind === 'video'
                        ? `Inspect ${node.label} video (hover to zoom, click to center)`
                        : node.kind === 'core'
                          ? 'CloutKart — show all creatives'
                          : `Filter ${node.label}`
                  }
                  onPointerEnter={(event) => {
                    if (selectedMediaIdRef.current) return;
                    setHoveredId(node.id);
                    if (isMedia && event.pointerType !== 'touch' && !dragRef.current) {
                      enterZoom(node.id, index);
                    }
                  }}
                  onPointerLeave={() => {
                    if (dragRef.current) return;
                    if (!isMedia) setHoveredId(null);
                  }}
                  onFocus={() => {
                    if (selectedMediaIdRef.current) return;
                    if (window.matchMedia('(pointer: coarse)').matches) return;
                    setHoveredId(node.id);
                    if (isMedia) enterZoom(node.id, index);
                  }}
                  onBlur={() => {
                    if (selectedMediaIdRef.current) return;
                    if (isMedia) releaseZoom(node.id);
                    else setHoveredId(null);
                  }}
                  onPointerDown={(event) => handlePointerDown(index, event)}
                  onPointerMove={(event) => handlePointerMove(index, event)}
                  onPointerUp={(event) => handlePointerUp(index, event)}
                  onPointerCancel={(event) => handlePointerUp(index, event)}
                  onClick={(event) => {
                    if (node.kind === 'core') {
                      setActiveCluster('all');
                      setMediaMode('all');
                      releaseZoom();
                      return;
                    }
                    if (event.detail === 0 || ('pointerType' in event.nativeEvent && (event.nativeEvent as PointerEvent).pointerType === 'touch')) {
                      handleTouchClick(node);
                    }
                  }}
                >
                  {node.kind === 'core' ? (
                    <img className="hero-graph-core-logo" src={siteMediaUrl('public/cloutkart-favicon.png')} alt="CloutKart" draggable={false} />
                  ) : node.kind === 'ad' && node.src ? (
                    <>
                      <img
                        src={selectedMediaId === node.id ? node.src : node.thumbnailSrc ?? node.src}
                        alt={node.alt}
                        draggable={false}
                        loading="lazy"
                        fetchPriority="low"
                        decoding="async"
                        onLoad={(event) => {
                          const img = event.currentTarget;
                          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                            registerNaturalSize(node.id, 'ad', img.naturalWidth, img.naturalHeight);
                          }
                        }}
                      />
                      <span className="hero-graph-caption" aria-hidden="true">{node.label}</span>
                    </>
                  ) : node.kind === 'video' && node.src ? (
                    <>
                      <div className="hero-graph-video-frame">
                        <MutedLoopVideo
                          src={selectedMediaId === node.id ? node.src : node.previewSrc ?? node.src}
                          poster={node.poster}
                          label={node.alt ?? node.label}
                          onMeta={(vw, vh) => registerNaturalSize(node.id, 'video', vw, vh)}
                        />
                        <span className="hero-graph-video-badge" aria-hidden="true">VIDEO</span>
                      </div>
                      <span className="hero-graph-caption" aria-hidden="true">{node.label}</span>
                    </>
                  ) : (
                    <>
                      <span className="hero-graph-dot" aria-hidden="true" />
                      <span className="hero-graph-hub-label">
                        <span className="hero-graph-hub-label-base">{node.label}</span>
                        <span className="hero-graph-hub-label-sharp" aria-hidden="true">{node.label}</span>
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        {activeItem && (
          <div className="hero-graph-inspect-controls" role="group" aria-label="Creative controls">
            <span className="hero-graph-inspect-label" aria-live="polite">{activeItem.label}</span>
            <button type="button" aria-label="Previous creative" onClick={() => navigateMedia(-1)}><ArrowLeft size={17} /></button>
            <button type="button" aria-label="Next creative" onClick={() => navigateMedia(1)}><ArrowRight size={17} /></button>
            {activeItem.kind === 'video' && (
              <>
                <button type="button" aria-label={videoPaused ? 'Play video' : 'Pause video'} onClick={() => {
                  const video = getActiveVideo();
                  if (!video) return;
                  if (video.paused) { void video.play().then(() => setVideoPaused(false)).catch(() => {}); }
                  else { video.pause(); setVideoPaused(true); }
                }}>{videoPaused ? <Play size={17} /> : <Pause size={17} />}</button>
                <button type="button" aria-label={videoMuted ? 'Unmute video' : 'Mute video'} onClick={() => {
                  const video = getActiveVideo();
                  if (!video) return;
                  video.muted = !video.muted;
                  video.volume = video.muted ? 0 : 1;
                  setVideoMuted(video.muted);
                }}>{videoMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
              </>
            )}
            <button type="button" aria-label="Back to graph" onClick={() => releaseZoom()}><X size={18} /></button>
          </div>
        )}
      </div>

      <div className="hero-graph-hud" role="toolbar" aria-label="Switch and filter creative graph">
        <div className="hero-graph-modes" role="group" aria-label="Media view">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={mediaMode === opt.id ? 'is-active' : undefined}
              aria-pressed={mediaMode === opt.id}
              onClick={() => {
                releaseZoom();
                setMediaMode(opt.id);
              }}
            >
              {opt.icon === 'all' && <Layers size={13} aria-hidden="true" />}
              {opt.icon === 'pics' && <ImageIcon size={13} aria-hidden="true" />}
              {opt.icon === 'videos' && <Film size={13} aria-hidden="true" />}
              {opt.label}
            </button>
          ))}
        </div>

        <span className="hero-graph-divider" aria-hidden="true" />

        <div className="hero-graph-filters" role="group" aria-label="Filter cluster">
          {CLUSTER_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={activeCluster === filter.id ? 'is-active' : undefined}
              aria-pressed={activeCluster === filter.id}
              onClick={() => {
                releaseZoom();
                setActiveCluster(filter.id);
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <span className="hero-graph-status" aria-hidden="true">
          <span className="hero-graph-live-dot" />
          {mediaMode === 'all'
            ? `${picCount} PICS · ${videoCount} VIDEOS`
            : mediaMode === 'pics'
              ? `${picCount} PICS`
              : `${videoCount} VIDEOS`}
        </span>

        <button
          type="button"
          className="hero-graph-reset"
          aria-label="Reset graph layout and zoom"
          title="Reset graph layout and zoom"
          onClick={() => {
            setActiveCluster('all');
            setMediaMode('all');
            resetGraph(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
          }}
        >
          <RotateCcw size={13} />
        </button>
      </div>

    </section>
  );
}
