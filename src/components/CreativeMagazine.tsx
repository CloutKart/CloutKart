import { useCallback, useEffect, useLayoutEffect, useRef, useState, type TouchEvent } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, X } from 'lucide-react';
import { CREATIVE_BY_ID, type Creative, type CreativeId, type GroupId } from './heroCreatives';
import MutedVideo from './MutedVideo';
import './CreativeMagazine.css';

const PAGE_MS = 6000;
type Spread = {
  title: string;
  caption: string;
  images: [CreativeId, CreativeId, CreativeId];
};

const editions: Record<GroupId, Spread[]> = {
  crochet: [
    {
      title: 'In bloom',
      caption: 'Side light catches every loop of yarn, from the petals of a tulip to the curve of a tiny fin.',
      images: ['flowers', 'fishes', 'teddy'],
    },
    {
      title: 'Small characters',
      caption: 'A crooked smile, a straw hat and a bear. These tiny details give each piece its character.',
      images: ['teddy', 'luffy', 'patrick'],
    },
  ],
  streetwear: [
    {
      title: 'On the road',
      caption: 'From a mountain trail to a city rooftop, the landscape changes with the fit.',
      images: ['vid-campfire-fit', 'rooftop', 'vid-boots-lifestyle'],
    },
    {
      title: 'Street level',
      caption: 'The lift opens. A stride across the street reveals how the denim falls.',
      images: ['vid-reel', 'crosswalk', 'concrete'],
    },
    {
      title: 'After hours',
      caption: 'Gym lights, steel mirrors and the last blue light of the day frame three silhouettes.',
      images: ['vid-gymwear-fit', 'elevator', 'rooftop'],
    },
  ],
  products: [
    {
      title: 'Electric light',
      caption: 'Candy pink, deep blue and a flash of silver bring a can and a fragrance bottle into focus.',
      images: ['vid-boom', 'boom', 'vid-otakawa'],
    },
    {
      title: 'Daily rituals',
      caption: 'Skincare, a packed bag and a cold drink. A morning routine in three frames.',
      images: ['vid-sleakco', 'backpack', 'creatine'],
    },
  ],
};

const number = (n: number) => String(n).padStart(2, '0');

type MagazineProps = {
  groups: { id: GroupId; title: string }[];
  initialGroup: GroupId;
  initialSet: number;
  suspended: boolean;
  reducedMotion: boolean;
  onClose: () => void;
};

function MediaPreview({ item, onClose }: { item: Creative; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    // Let the dialog restore focus to its opener before React removes it.
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="edition-preview"
      aria-label={item.label}
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="edition-preview-inner">
        <div className="edition-preview-bar">
          <span>{item.label}</span>
          <button type="button" className="fg-round" aria-label="Close preview" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {item.kind === 'video'
          ? <video controls playsInline autoPlay muted src={item.src} poster={item.poster} aria-label={item.alt} />
          : <img src={item.src} alt={item.alt} />}
      </div>
    </dialog>
  );
}

export default function CreativeMagazine({
  groups, initialGroup, initialSet, suspended, reducedMotion, onClose,
}: MagazineProps) {
  const [group, setGroup] = useState(initialGroup);
  const [index, setIndex] = useState(initialSet % editions[initialGroup].length);
  const [paused, setPaused] = useState(reducedMotion);
  const [preview, setPreview] = useState<Creative | null>(null);
  const [reading, setReading] = useState(false);
  const reader = useRef<HTMLElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const pages = editions[group];
  const page = pages[index];
  const playing = !paused && !suspended && !preview;
  const autoAdvance = playing && !reading;

  useEffect(() => {
    const element = reader.current;
    if (!element) return;
    backButton.current?.focus({ preventScroll: true });
    const rect = element.getBoundingClientRect();
    if (rect.height <= window.innerHeight && (rect.top < 0 || rect.bottom > window.innerHeight)) {
      element.scrollIntoView({ block: 'nearest' });
    }
  }, []);

  useEffect(() => {
    if (reducedMotion) setPaused(true);
  }, [reducedMotion]);

  const turn = useCallback((direction: number) => {
    setIndex((current) => (current + direction + pages.length) % pages.length);
  }, [pages.length]);

  useEffect(() => {
    if (!autoAdvance) return;
    const timer = window.setTimeout(() => turn(1), PAGE_MS);
    return () => window.clearTimeout(timer);
  }, [autoAdvance, group, index, turn]);

  function finishSwipe(event: TouchEvent) {
    const start = touch.current;
    const end = event.changedTouches[0];
    touch.current = null;
    if (!start || !end) return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 2) turn(dx < 0 ? 1 : -1);
  }

  return (
    <section
      ref={reader}
      className="fg-gallery edition-gallery"
      aria-label="Selected work magazine"
      aria-roledescription="carousel"
      onKeyDown={(event) => {
        if (preview || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'Escape') onClose();
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          turn(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
    >
      <div className="edition-spread">
        <div className="edition-masthead">
          <button ref={backButton} type="button" className="edition-back" aria-label="Back to graph" onClick={onClose}>
            <ArrowLeft size={16} aria-hidden="true" /> Graph
          </button>
          <div className="edition-groups" role="group" aria-label="Magazine categories">
            {groups.map(({ id, title }) => (
              <button
                type="button"
                key={id}
                aria-pressed={id === group}
                onClick={() => { setGroup(id); setIndex(0); }}
              >
                {title}
              </button>
            ))}
          </div>
          <span className="edition-figure">Fig. {number(index + 1)}</span>
        </div>

        <div
          className="edition-images"
          onTouchStart={(event) => {
            const point = event.touches[0];
            touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
          }}
          onTouchEnd={finishSwipe}
          onTouchCancel={() => { touch.current = null; }}
          onFocus={(event) => setReading(event.target.matches(':focus-visible'))}
          onBlur={() => setReading(false)}
        >
          {page.images.map((id, slot) => {
            const item = CREATIVE_BY_ID.get(id)!;
            return (
              <button
                type="button"
                key={slot}
                className="edition-tile"
                aria-label={`View ${item.label}`}
                aria-haspopup="dialog"
                onClick={() => setPreview(item)}
              >
                <span className="edition-print" key={id} data-creative={id}>
                  {item.kind === 'video' ? (
                    <>
                      <MutedVideo
                        src={id === 'vid-campfire-fit' ? item.src : item.previewSrc ?? item.src}
                        poster={item.poster}
                        label={item.alt}
                        paused={!playing}
                      />
                      <span className="fg-film" aria-hidden="true" />
                    </>
                  ) : (
                    <img src={item.thumbnailSrc ?? item.src} alt={item.alt} draggable={false} />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="edition-caption">
          {autoAdvance && (
            <span
              key={page.title}
              className="edition-progress"
              style={{ animationDuration: `${PAGE_MS}ms` }}
              aria-hidden="true"
            />
          )}
          <h2 aria-live={autoAdvance ? 'off' : 'polite'}>{page.title}</h2>
          <p>{page.caption}</p>
          <div className="edition-controls" role="group" aria-label="Magazine pages">
            <span className="edition-count">{number(index + 1)} <i>/ {number(pages.length)}</i></span>
            <button type="button" className="fg-round" aria-label="Previous page" onClick={() => turn(-1)}>
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              className="fg-round"
              aria-label={paused ? 'Play magazine' : 'Pause magazine'}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
            <button type="button" className="fg-round" aria-label="Next page" onClick={() => turn(1)}>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
      {preview && <MediaPreview item={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
