import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Check, Moon, Plus, Sun, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import handsArtwork from '../../ref.png';
import './Home.css';

type Work = { id: string; title: string; thumbnail_url: string; video_url?: string | null };
type Plan = { name: string; price: string; period: string; description: string; features: string[]; featured?: boolean };

type CollageAd = { src: string; alt: string; label: string; ratio: string };

const HERO_COLLAGE_COLUMNS: CollageAd[][] = [
  [
    { src: '/Flowers.png', alt: 'Crochet flower product ad', label: 'Bloom Crochet', ratio: '3 / 4' },
    { src: '/adsamples/rooftop-denim.jpeg', alt: 'Blue-hour rooftop denim campaign', label: 'Rooftop Denim', ratio: '4 / 5' },
    { src: '/Luffy.png', alt: 'Straw hat crochet keychain ad', label: 'Straw Hat Keychain', ratio: '3 / 4' },
    { src: '/adsamples/elevator-mirror.jpeg', alt: 'Streetwear elevator editorial', label: 'Steel Mirror Fit', ratio: '4 / 5' },
  ],
  [
    { src: '/adsamples/sparkling-creatine.jpeg', alt: 'Sparkling berry creatine splash ad', label: 'Sparkling Creatine', ratio: '9 / 14' },
    { src: '/teddy.png', alt: 'Handmade crochet teddy ad', label: 'Mr Bean’s Teddy', ratio: '4 / 5' },
    { src: '/adsamples/crosswalk-stride.jpeg', alt: 'City crosswalk denim campaign', label: 'Crosswalk Stride', ratio: '4 / 5' },
  ],
  [
    { src: '/adsamples/concrete-denim.jpeg', alt: 'Minimalist concrete wall denim flatlay', label: 'Concrete Wash', ratio: '4 / 5' },
    { src: '/patrick.png', alt: 'Crochet plush studio ad', label: 'Studio Plush', ratio: '3 / 4' },
    { src: '/Fishes.png', alt: 'Crochet fish bag charm ad', label: 'Ocean Charms', ratio: '1 / 1' },
  ],
];

const HERO_COLLAGE_ALL = HERO_COLLAGE_COLUMNS.flat();

function HeroCollage() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (selectedIndex === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setSelectedIndex(null);
      if (event.key === 'ArrowRight') setSelectedIndex((idx) => (idx === null ? null : (idx + 1) % HERO_COLLAGE_ALL.length));
      if (event.key === 'ArrowLeft') setSelectedIndex((idx) => (idx === null ? null : (idx - 1 + HERO_COLLAGE_ALL.length) % HERO_COLLAGE_ALL.length));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIndex]);

  const activeAd = selectedIndex === null ? null : HERO_COLLAGE_ALL[selectedIndex];

  return (
    <>
      <div className="home-hero-art" aria-label="Dynamic collage of static ad creatives">
        <div className="home-hero-glow" aria-hidden="true" />
        <div className="home-collage-stage">
          {HERO_COLLAGE_COLUMNS.map((column, colIdx) => (
            <div className={`home-collage-col home-collage-col-${colIdx + 1}`} key={colIdx}>
              <div className={`home-collage-track ${colIdx === 1 ? 'home-collage-track-down' : 'home-collage-track-up'}`}>
                {[0, 1].map((dup) => (
                  <div className="home-collage-set" key={dup} aria-hidden={dup === 1 || undefined}>
                    {column.map((ad) => {
                      const flatIndex = HERO_COLLAGE_ALL.findIndex((item) => item.src === ad.src);
                      return (
                        <button
                          key={`${dup}-${ad.src}`}
                          type="button"
                          className="home-collage-card"
                          style={{ aspectRatio: ad.ratio }}
                          tabIndex={dup === 1 ? -1 : 0}
                          onClick={() => setSelectedIndex(flatIndex)}
                          aria-label={`Preview ${ad.label}`}
                        >
                          <img src={ad.src} alt={dup === 1 ? '' : ad.alt} loading="eager" decoding="async" />
                          <span className="home-collage-card-label" aria-hidden="true">{ad.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <span className="home-hero-art-label"><span className="home-hero-art-dot" aria-hidden="true" /> STATIC CREATIVE · {HERO_COLLAGE_ALL.length} SAMPLES</span>
      </div>

      {activeAd && selectedIndex !== null && (
        <div className="home-lightbox" role="dialog" aria-modal="true" aria-label={activeAd.label} onClick={() => setSelectedIndex(null)}>
          <div className="home-lightbox-inner" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="home-lightbox-close" aria-label="Close preview" onClick={() => setSelectedIndex(null)}><X size={20} /></button>
            <img src={activeAd.src} alt={activeAd.alt} />
            <div className="home-lightbox-bar">
              <div>
                <strong>{activeAd.label}</strong>
                <span>{String(selectedIndex + 1).padStart(2, '0')} / {String(HERO_COLLAGE_ALL.length).padStart(2, '0')} · STATIC AD</span>
              </div>
              <div className="home-lightbox-nav">
                <button type="button" aria-label="Previous ad" onClick={() => setSelectedIndex((selectedIndex - 1 + HERO_COLLAGE_ALL.length) % HERO_COLLAGE_ALL.length)}><ArrowLeft size={17} /></button>
                <button type="button" aria-label="Next ad" onClick={() => setSelectedIndex((selectedIndex + 1) % HERO_COLLAGE_ALL.length)}><ArrowRight size={17} /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const localVideoWork: Work = {
  id: 'local-whatsapp-video',
  title: 'Featured Reel',
  thumbnail_url: '',
  video_url: encodeURI('/WhatsApp Video 2026-12-27 at 13.26.53.mp4'),
};

function MutedAutoVideo({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // Set both DOM property and attribute so every browser treats the video as muted for autoplay.
    video.defaultMuted = true;
    video.muted = true;
    video.volume = 0;
    const playPromise = video.play();
    if (playPromise) {
      playPromise.catch(() => { /* Autoplay may be blocked by browser policy. */ });
    }
  }, [src]);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      muted
      autoPlay
      loop
      playsInline
      preload="auto"
      aria-label={label}
    />
  );
}

const plans: Plan[] = [
  { name: 'Pay Per Campaign', price: '₹2,000', period: 'per ad', description: 'For the creative you need, when you need it.', features: ['Pay per ad', 'Made for your brand'] },
  { name: 'Starter trial', price: '₹19,999', period: 'for 2 weeks', description: 'A short first run to get to know our process.', features: ['Two-week trial', 'Creative made for your brand'] },
  { name: 'Campaign management', price: '₹39,999', period: 'per month', description: 'Ongoing creative production and coordination.', features: ['Monthly creative management', 'Creative production and coordination'] },
  { name: 'Scale', price: '₹60,000', period: 'per month', description: 'More creative to keep your brand moving.', features: ['30 static ads', '10 video ads', 'Hooks and landing pages included'], featured: true },
];

const faqs = [
  { q: 'What do I need to get started?', a: 'Tell us about your brand, share your product photos and store link, and let us know which plan interests you.' },
  { q: 'Where do I approve the work?', a: 'You approve the creative direction before production and sign off on the finished work before delivery.' },
  { q: 'Do you run the ads too?', a: 'Our campaign management covers creative production and coordination. You or your media buyer run the ads on your account.' },
  { q: 'What is included in Scale?', a: 'The monthly Scale package includes 30 static ads, 10 video ads, hooks, and landing pages.' },
];

function Portfolio() {
  const [works, setWorks] = useState<Work[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const result = await supabase.from('portfolio_sections')
        .select('id, title, thumbnail_url, video_url').eq('is_visible', true)
        .order('display_order', { ascending: true });
      if (!active) return;
      if (result.error) { setStatus('error'); return; }
      const dbWorks = ((result.data ?? []) as Work[]).filter((work) => work.video_url || work.thumbnail_url);
      setWorks([...dbWorks, localVideoWork]);
      setStatus('ready');
    }
    void load();
    return () => { active = false; };
  }, []);

  function move(direction: number) {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>('.home-work-card');
    track.scrollBy({ left: direction * ((card?.offsetWidth ?? 300) + 20), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  return <section className="home-work" id="portfolio">
    <div className="home-container home-section">
      <div className="home-section-heading home-work-heading">
        <div><span className="home-eyebrow">01 / THE WORK</span><h2>Judge us by <em>the ads.</em></h2><p>A little of what we make, all in one place.</p></div>
        {works.length > 0 && <div className="home-gallery-controls"><span>SCROLL TO EXPLORE</span><button type="button" aria-label="Scroll ads left" onClick={() => move(-1)}><ArrowLeft size={18} /></button><button type="button" aria-label="Scroll ads right" onClick={() => move(1)}><ArrowRight size={18} /></button></div>}
      </div>
      {status === 'loading' ? <p className="home-gallery-message" role="status">Loading the work…</p> : status === 'error' ? <p className="home-gallery-message">The portfolio is unavailable right now. Please check back soon.</p> : works.length === 0 ? <p className="home-gallery-message">Our portfolio is coming soon.</p> :
        <div className="home-gallery" ref={trackRef} tabIndex={0} role="region" aria-label="Creative portfolio. Scroll horizontally to see more.">
          {works.map((work, index) => <article className="home-work-card" key={work.id}><div className="home-work-image">{work.video_url ? <MutedAutoVideo src={work.video_url} poster={work.thumbnail_url || undefined} label={`${work.title || 'CloutKart'} video ad`} /> : <img src={work.thumbnail_url} alt={`${work.title || 'CloutKart'} static ad`} loading="lazy" />}</div><div className="home-work-caption"><span>{work.title || 'Creative work'}</span><span>{String(index + 1).padStart(2, '0')} / {work.video_url ? 'VIDEO' : 'STATIC'}</span></div></article>)}
        </div>}
    </div>
  </section>;
}

function HomeContact({ selectedPlan }: { selectedPlan: string }) {
  const [form, setForm] = useState({ fullName: '', company: '', email: '', website: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [submittedPlan, setSubmittedPlan] = useState('');

  useEffect(() => { if (selectedPlan) setStatus('idle'); }, [selectedPlan]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('loading');
    const message = selectedPlan ? `Interested in: ${selectedPlan}\n\n${form.message}` : form.message;
    try {
      const { error } = await supabase.from('contact_submissions').insert([{ full_name: form.fullName, company_name: form.company, email: form.email, website: form.website, message }]);
      if (error) throw error;
      // The saved submission remains the source of truth if email notification fails.
      try { await supabase.functions.invoke('send-contact-email', { body: { fullName: form.fullName, company: form.company, email: form.email, website: form.website, message } }); } catch { /* The inquiry has already been saved. */ }
      setSubmittedPlan(selectedPlan);
      setStatus('success');
      setForm({ fullName: '', company: '', email: '', website: '', message: '' });
    } catch { setStatus('error'); }
  }

  return <section className="home-contact home-section" id="contact"><div className="home-container home-contact-grid">
    <div><span className="home-eyebrow">04 / LET'S TALK</span><h2>Good ideas<br /><em>start here.</em></h2><p>Tell us a little about your brand and what you need. We'll take it from there.</p><a className="home-email" href="mailto:inquiry@clout-kart.com">inquiry@clout-kart.com <ArrowUpRight size={17} /></a></div>
    <form className="home-form" onSubmit={(event) => void submit(event)}>
      <div className="home-form-title"><div><span className="home-eyebrow">YOUR NEXT MOVE</span><h3>Let's make something.</h3></div><ArrowDownRight size={27} /></div>
      {selectedPlan && <div className="home-selected">Interested in <strong>{selectedPlan}</strong></div>}
      <div className="home-form-grid">
        <label>Name <span>*</span><input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} autoComplete="name" placeholder="Your name" /></label>
        <label>Company<input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} autoComplete="organization" placeholder="Your brand" /></label>
        <label>Email <span>*</span><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" placeholder="you@brand.com" /></label>
        <label>Website<input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://" /></label>
        <label className="home-form-wide">Tell us about your project <span>*</span><textarea required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="A little about your brand and what you're looking for…" /></label>
      </div>
      {status === 'success' && <p className="home-form-feedback" role="status">Thanks! Your{ submittedPlan ? ` ${submittedPlan}` : '' } inquiry has been received.</p>}
      {status === 'error' && <p className="home-form-feedback home-form-error" role="alert">We couldn't send your inquiry. Please try again or email us directly.</p>}
      <button className="home-button home-button-dark" type="submit" disabled={status === 'loading'}>{status === 'loading' ? 'Sending…' : 'Send inquiry'} <ArrowRight size={17} /></button>
    </form>
  </div></section>;
}

function ProcessArt() {
  const artRef = useRef<HTMLDivElement>(null);
  const [smallScreen, setSmallScreen] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 640px)');
    const update = () => setSmallScreen(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const update = () => {
      frame = 0;
      const bounds = art.getBoundingClientRect();
      const viewport = window.innerHeight || 1;
      const progress = motion.matches
        ? 1
        : Math.min(1, Math.max(0, (viewport * 0.88 - bounds.top) / (viewport * 0.5 + bounds.height * 0.5)));

      const shift = (1 - progress) * 2.0;
      art.style.setProperty('--human-shift', `${-shift.toFixed(3)}%`);
      art.style.setProperty('--robot-shift', `${shift.toFixed(3)}%`);
      art.style.setProperty('--hand-glow-opacity', (0.2 + progress * 0.45).toFixed(3));

    };

    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={artRef} className="home-process-art">
    <div className="home-process-paper">
      <img className="home-newspaper" src="/cloutkart-daily.png" alt="The Cloutkart Daily: Brief. Make. Repeat." />
      <div className="home-arms" aria-hidden="true">
        <img className="home-hand-human" src={handsArtwork} alt="" />
        <img className="home-hand-robot" src={handsArtwork} alt="" />
        <span className="home-hand-glow" />
      </div>
    </div>
    <div className="home-paper-transcript">
      <p>A simple, effective loop to turn ideas into better products &mdash; faster.</p>
      <h3>The Three-Step Product Workflow</h3>
      <p>A human&ndash;AI workflow that takes your product from idea to execution, and continuously improves through real results.</p>
      <h3>Why It Works</h3>
      <ul><li>Clear input, aligned output.</li><li>Combines AI speed with human judgment.</li><li>Turns results into better iterations.</li></ul>
      <p>A continuous cycle of briefing, creating, and learning &mdash; to build stronger products and smarter campaigns.</p>
      <h3>The Big Picture</h3>
      <p>It's not just a process &mdash; it's a repeatable system. Each cycle brings clearer ideas, stronger creatives and better results, helping your product grow with every iteration.</p>
    </div>
    <p className="home-steps-hint" aria-hidden="true">SWIPE TO SEE EACH STEP <span>&rarr;</span></p>
    <div className="home-steps" tabIndex={smallScreen ? 0 : undefined} role="region" aria-label="The three process steps. Scroll horizontally on small screens.">
      <article className="home-step"><span>01 / THE BRIEF</span><h3>Send your product.</h3><p>Share your product photos and store link. We get to know your brand and bring you ideas to approve.</p></article>
      <article className="home-step"><span>02 / THE CREATIVE</span><h3>We make the work.</h3><p>AI helps us move faster. A person checks the creative and your product details before your final sign-off.</p></article>
      <article className="home-step"><span>03 / THE NEXT MOVE</span><h3>Run, learn, repeat.</h3><p>Your team runs the ads. Share what works and we can build the next round around your learnings.</p></article>
    </div>
  </div>;
}

export default function Home() {
  const { isLoggedIn, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [selectedPlan, setSelectedPlan] = useState('');
  function choosePlan(name: string) {
    setSelectedPlan(name);
    document.getElementById('contact')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  return <div className="home-redesign">
    <header className="home-header"><div className="home-container home-header-inner"><a href="#top" className="home-brand" aria-label="CloutKart home"><span className="home-brand-mark">ck<span>.</span></span><span>CloutKart</span></a><nav className="home-nav" aria-label="Main navigation"><a href="#portfolio">Work</a><a href="#process">How it works</a><a href="#pricing">Pricing</a></nav><div className="home-header-actions"><button type="button" className="home-theme-toggle" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} onClick={() => toggleTheme()}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}<span>{theme === 'dark' ? 'Light' : 'Dark'}</span></button>{isLoggedIn ? <Link className="home-account" to={isAdmin ? '/admin' : '/dashboard'}>Dashboard</Link> : <Link className="home-account" to="/login">Log in</Link>}<a className="home-button home-button-small" href="#contact">Let's talk <ArrowUpRight size={15} /></a></div></div></header>
    <main id="top">
      <section className="home-hero home-container"><div className="home-hero-copy"><span className="home-eyebrow"><span className="home-dot" /> CREATIVE THAT KEEPS UP</span><h1>Creation,<br /><em>Reimagined.</em></h1><p>Fresh creative for brands ready to make an impression. From your first idea to ads ready to run.</p><div className="home-hero-actions"><a className="home-button" href="#pricing">Explore our plans <ArrowRight size={17} /></a><a className="home-text-link" href="#portfolio">See the work <ArrowDownRight size={16} /></a></div><div className="home-hero-note"><span>CREATIVE DIRECTION</span><span>＋</span><span>SMARTER PRODUCTION</span></div></div><HeroCollage /></section>

      <Portfolio />
      <section className="home-process home-section" id="process"><div className="home-container"><div className="home-section-heading"><span className="home-eyebrow">02 / HOW IT WORKS</span><h2>You approve twice.<br /><em>We do the rest.</em></h2><p>Good creative is a collaboration. We make the process feel simple.</p></div><ProcessArt /></div></section>
      <section className="home-pricing home-section" id="pricing"><div className="home-container"><div className="home-section-heading home-pricing-heading"><div><span className="home-eyebrow">03 / THE PLANS</span><h2>Good creative.<br /><em>Clear pricing.</em></h2></div><p>Pick the pace that works for your brand. We'll help you find the right fit.</p></div><div className="home-pricing-grid">{plans.map((plan, index) => <article className={`home-plan${plan.featured ? ' home-plan-featured' : ''}`} key={plan.name}><div className="home-plan-top"><span>0{index + 1} / {plan.name.toUpperCase()}</span><ArrowUpRight size={18} /></div><h3>{plan.name}</h3><p>{plan.description}</p><div className="home-price">{plan.price}<span> / {plan.period}</span></div><ul>{plan.features.map((feature) => <li key={feature}><Check size={15} /> {feature}</li>)}</ul><button type="button" className="home-plan-button" onClick={() => choosePlan(plan.name)}>Enquire about {plan.name} <ArrowRight size={16} /></button></article>)}</div></div></section>
      <section className="home-founder home-section" aria-labelledby="founder-heading"><div className="home-container home-founder-grid">
        <div className="home-founder-photo"><img src="/rounak-srivastava.png" alt="Rounak Srivastava, co-founder of CloutKart" loading="lazy" /></div>
        <div className="home-founder-copy"><span className="home-eyebrow">MEET THE CO-FOUNDER</span><h2 id="founder-heading">You'll talk to me, not a sales team.</h2><p>I'm Rounak, co-founder of CloutKart. I'll be on your first call and I'll show you the ads myself.</p><div className="home-founder-name"><strong>Rounak Srivastava</strong><span>Co-founder, CloutKart</span></div><a className="home-founder-mail" href="mailto:rounak@clout-kart.com">rounak@clout-kart.com <ArrowUpRight size={16} /></a></div>
      </div></section>
      <section className="home-faq home-section"><div className="home-container home-faq-grid"><div><span className="home-eyebrow">THE DETAILS</span><h2>Good<br /><em>questions.</em></h2><p>Still curious? We're always happy to talk.</p></div><div>{faqs.map((faq) => <details key={faq.q}><summary>{faq.q}<Plus size={19} /></summary><p>{faq.a}</p></details>)}</div></div></section>
      <HomeContact selectedPlan={selectedPlan} />
    </main>
    <footer className="home-footer"><div className="home-container home-footer-inner"><a href="#top" className="home-brand"><span className="home-brand-mark">ck<span>.</span></span><span>CloutKart</span></a><p>CREATION, REIMAGINED. <span>✳</span></p><div>© {new Date().getFullYear()} CloutKart <Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div></div></footer>
  </div>;
}
