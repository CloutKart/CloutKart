import { siteMediaUrl } from '../lib/media';

export type GroupId = 'crochet' | 'streetwear' | 'products';

export type Creative = {
  id: string;
  label: string;
  kind: 'ad' | 'video';
  group: GroupId;
  src: string;
  thumbnailSrc?: string;
  previewSrc?: string;
  poster?: string;
  alt: string;
  ratio: number;
};

const SB = 'https://kgbsnsahrtsecqmevsfy.supabase.co/storage/v1/object/public/portfolio';
const graphThumb = (id: string) => siteMediaUrl(`public/graph-thumbs/${id}.webp`);
const graphVideoPreview = (id: string) => siteMediaUrl(`public/graph-videos/${id}.mp4`);

export const CREATIVES = [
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
] as const satisfies readonly Creative[];

export type CreativeId = typeof CREATIVES[number]['id'];
export const CREATIVE_BY_ID = new Map<string, Creative>(CREATIVES.map((item) => [item.id, item]));
