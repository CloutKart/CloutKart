import { useContext, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Calendar, Check, Mail, Moon, Plus, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { siteMediaUrl } from '../lib/media';
import { supabase } from '../lib/supabase';
import HeroGraph from './HeroGraph';
import './Home.css';
import './HomeDark.css';

const handsArtwork = siteMediaUrl('source/ref.png');
const handsUncoloredArtwork = siteMediaUrl('source/ref-uncolored.png');

type Plan = { name: string; price: string; period: string; description: string; features: string[]; featured?: boolean };

const plans: Plan[] = [
  { name: 'Pay Per Campaign', price: '₹1,999', period: 'per ad', description: 'For the creative you need, when you need it.', features: ['Pay per ad', 'Made for your brand'] },
  { name: 'Starter trial', price: '₹19,999', period: 'for 2 weeks', description: 'A short first run to get to know our process.', features: ['Two-week trial', 'Creative made for your brand'] },
  { name: 'Campaign management', price: '₹39,999', period: 'per month', description: 'Ongoing creative production and coordination.', features: ['Monthly creative management', 'Creative production and coordination'] },
  { name: 'Scale', price: '₹59,999', period: 'per month', description: 'More creative to keep your brand moving.', features: ['30 static ads', '10 video ads', 'Hooks and landing pages included'], featured: true },
];

const faqs = [
  { q: 'What do I need to get started?', a: 'Tell us about your brand, share your product photos and store link, and let us know which plan interests you.' },
  { q: 'Where do I approve the work?', a: 'You approve the creative direction before production and sign off on the finished work before delivery.' },
  { q: 'Do you run the ads too?', a: 'Our campaign management covers creative production and coordination. You or your media buyer run the ads on your account.' },
  { q: 'What is included in Scale?', a: 'The monthly Scale package includes 30 static ads, 10 video ads, hooks, and landing pages.' },
];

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

  return <div className="home-contact-column">
    <div className="home-contact-intro"><span className="home-eyebrow">03 / LET'S TALK</span><h2>Good ideas<br /><em>start here.</em></h2><p>Tell us a little about your brand and what you need. We'll take it from there.</p><a className="home-email" href="mailto:inquiry@clout-kart.com">inquiry@clout-kart.com <ArrowUpRight size={17} /></a></div>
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
  </div>;
}

const PAPER_WORDS = ['BRIEF.', 'MAKE.', 'REPEAT.'] as const;
const PAPER_TOTAL_CHARS = PAPER_WORDS.reduce((sum, w) => sum + w.length, 0);

function ProcessArt() {
  const artRef = useRef<HTMLDivElement>(null);
  const articleTouchRef = useRef<{ y: number } | null>(null);
  const pageHandoffRef = useRef<{ frame: number; target: number } | null>(null);
  const [typedChars, setTypedChars] = useState(0);
  const [inView, setInView] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [articleOpen, setArticleOpen] = useState(false);

  const cancelPageHandoff = () => {
    const pending = pageHandoffRef.current;
    if (pending?.frame) window.cancelAnimationFrame(pending.frame);
    pageHandoffRef.current = null;
  };

  const handoffPageScroll = (delta: number) => {
    if (!delta) return;
    const pending = pageHandoffRef.current ?? { frame: 0, target: window.scrollY };
    pageHandoffRef.current = pending;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    pending.target = Math.max(0, Math.min(maxScroll, pending.target + delta));

    if (pending.frame) return;
    const tick = () => {
      const currentMax = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      pending.target = Math.max(0, Math.min(currentMax, pending.target));
      const remaining = pending.target - window.scrollY;
      if (Math.abs(remaining) <= 1) {
        if (Math.abs(remaining) > 0.25) window.scrollBy({ top: remaining, behavior: 'instant' });
        pending.frame = 0;
        if (pageHandoffRef.current === pending) pageHandoffRef.current = null;
        return;
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.scrollBy({ top: remaining, behavior: 'instant' });
        pending.frame = 0;
        if (pageHandoffRef.current === pending) pageHandoffRef.current = null;
        return;
      }

      const step = Math.sign(remaining) * Math.min(Math.abs(remaining), Math.max(1, Math.abs(remaining) * 0.2));
      window.scrollBy({ top: step, behavior: 'instant' });
      pending.frame = window.requestAnimationFrame(tick);
    };
    pending.frame = window.requestAnimationFrame(tick);
  };

  useEffect(() => () => {
    const pending = pageHandoffRef.current;
    if (pending?.frame) window.cancelAnimationFrame(pending.frame);
    pageHandoffRef.current = null;
  }, []);

  useEffect(() => {
    const continuePageHandoff = (event: WheelEvent) => {
      if (!pageHandoffRef.current) return;
      const overArticle = event.composedPath().some((target) => target instanceof Element && target.classList.contains('ck-edition-story-scroll'));
      if (overArticle) return;
      event.preventDefault();
      const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? event.deltaY * 32
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? event.deltaY * window.innerHeight
          : event.deltaY;
      handoffPageScroll(delta);
    };
    window.addEventListener('wheel', continuePageHandoff, { capture: true, passive: false });
    return () => window.removeEventListener('wheel', continuePageHandoff, true);
  }, []);

  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.05 },
    );
    const syncMotion = () => {
      setReducedMotion(motion.matches);
      if (motion.matches) {
        setTypedChars(PAPER_TOTAL_CHARS);
        setDeleting(false);
      }
    };
    syncMotion();
    motion.addEventListener('change', syncMotion);
    observer.observe(art);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', syncMotion);
    };
  }, []);

  useEffect(() => {
    if (!inView) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) {
      setTypedChars(PAPER_TOTAL_CHARS);
      return;
    }

    if (!deleting && typedChars === PAPER_TOTAL_CHARS) {
      const timer = window.setTimeout(() => setDeleting(true), 1800);
      return () => window.clearTimeout(timer);
    }
    if (deleting && typedChars === 0) {
      const timer = window.setTimeout(() => setDeleting(false), 400);
      return () => window.clearTimeout(timer);
    }

    // Pause slightly longer right after a period so each word lands with punch.
    const wordBreaks = [PAPER_WORDS[0].length, PAPER_WORDS[0].length + PAPER_WORDS[1].length];
    const delay = deleting ? 45 : wordBreaks.includes(typedChars) ? 320 : 105;

    const timer = window.setTimeout(() => {
      setTypedChars((prev) => deleting ? Math.max(0, prev - 1) : Math.min(PAPER_TOTAL_CHARS, prev + 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [inView, typedChars, deleting, reducedMotion]);

  const typedLines = (() => {
    let remaining = typedChars;
    return PAPER_WORDS.map((word) => {
      const slice = word.slice(0, Math.max(0, remaining));
      remaining -= word.length;
      return slice;
    });
  })();

  const activeLineIndex = (() => {
    if (typedChars >= PAPER_TOTAL_CHARS) return PAPER_WORDS.length - 1;
    let sum = 0;
    for (let i = 0; i < PAPER_WORDS.length; i += 1) {
      sum += PAPER_WORDS[i].length;
      if (typedChars < sum) return i;
    }
    return PAPER_WORDS.length - 1;
  })();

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
        : Math.min(1, Math.max(0, (viewport * 0.9 - bounds.top) / (viewport * 0.55 + bounds.height * 0.5)));

      const shift = (1 - progress) * 2.2;
      // Ramp the human hand & vines from inked B&W (0) to full bloom color (1) as the user scrolls through the section.
      const colorProgress = motion.matches
        ? 1
        : Math.min(1, Math.max(0, (progress - 0.1) / 0.58));
      const easedColor = colorProgress * colorProgress * (3 - 2 * colorProgress);
      art.style.setProperty('--human-shift', `${-shift.toFixed(3)}%`);
      art.style.setProperty('--robot-shift', `${shift.toFixed(3)}%`);
      art.style.setProperty('--human-color', easedColor.toFixed(3));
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

  return (
    <div ref={artRef} className="home-process-art">
      <div className={`ck-paper ck-paper--edition${articleOpen ? ' is-article-open' : ''}`}>
        <div className="ck-paper-grain" aria-hidden="true" />
        <div className="ck-paper-inner">
          <header className="ck-edition-masthead">
            <div className="ck-edition-topline"><span>Vol. 02, No. 17</span><span>Satirical Edition</span></div>
            <p className="ck-edition-name">The CloutKart Daily</p>
            <p className="ck-edition-motto">Independent Journalism. Generational Aura. Questionable Sources.</p>
          </header>

          <h2 className="ck-paper-headline" aria-label="Brief. Make. Repeat.">
            {PAPER_WORDS.map((word, idx) => (
              <span key={word} className="ck-paper-line" aria-hidden="true">
                <span className="ck-paper-ghost">{word}</span>
                <span className="ck-paper-typed">
                  {typedLines[idx]}
                  {activeLineIndex === idx && <span className="ck-paper-caret" aria-hidden="true" />}
                </span>
              </span>
            ))}
          </h2>

          <article className="ck-edition-article">
            <header className="ck-edition-article-header">
              <div className="ck-edition-header-line">
                <p className="ck-edition-kicker">Breaking news <span>&#10035;</span> The creative desk</p>
                <button
                  type="button"
                  className={`ck-edition-read-button${articleOpen ? ' is-open' : ''}`}
                  aria-pressed={articleOpen}
                  aria-controls="ck-edition-story"
                  onClick={() => setArticleOpen((open) => !open)}
                >
                  <span>{articleOpen ? 'Show the hands' : 'Read article'}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
              <h3>Local business owner blows his SH*T smooth off after receiving CloutKart creatives</h3>
              <p className="ck-edition-deck">Experts confirm unprecedented levels of sauce; competing agencies reportedly in shambles.</p>
              <p className="ck-edition-byline">By The Department of Certified Yapping <span> | </span> Satirical Edition</p>
            </header>

            <div id="ck-edition-story" className="ck-edition-story-scroll" role="region" tabIndex={0} aria-label="CloutKart Daily article, scroll to read" onTouchStart={(event) => {
              const touch = event.touches[0];
              if (touch) articleTouchRef.current = { y: touch.clientY };
            }} onTouchMove={(event) => {
              const touch = event.touches[0];
              const previous = articleTouchRef.current;
              if (!touch || !previous) return;
              const article = event.currentTarget;
              const pageDelta = previous.y - touch.clientY;
              const atTop = article.scrollTop <= 1;
              const atBottom = article.scrollTop + article.clientHeight >= article.scrollHeight - 1;
              const yieldsToPage = (pageDelta > 0 && atBottom) || (pageDelta < 0 && atTop) || article.scrollHeight <= article.clientHeight;
              if (yieldsToPage) {
                event.preventDefault();
                handoffPageScroll(pageDelta);
              } else if (pageHandoffRef.current) {
                cancelPageHandoff();
              }
              articleTouchRef.current = { y: touch.clientY };
            }} onTouchEnd={() => { articleTouchRef.current = null; }} onTouchCancel={() => { articleTouchRef.current = null; }} onWheel={(event) => {
              const article = event.currentTarget;
              const atTop = article.scrollTop <= 1;
              const atBottom = article.scrollTop + article.clientHeight >= article.scrollHeight - 1;
              const isScrollable = article.scrollHeight > article.clientHeight;
              if (isScrollable && ((event.deltaY < 0 && atTop) || (event.deltaY > 0 && atBottom))) {
                event.preventDefault();
                const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE
                  ? event.deltaY * 32
                  : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
                    ? event.deltaY * window.innerHeight
                    : event.deltaY;
                handoffPageScroll(delta);
              } else if (pageHandoffRef.current) {
                cancelPageHandoff();
              }
            }}>
            <div className="ck-edition-story">
              <p>In an absolutely diabolical turn of events, a local business owner reportedly blew his SH*T smooth off after opening a folder containing his brand's latest creatives produced by CloutKart.</p>
              <p>What began as a routine creative delivery quickly escalated into a <strong className="ck-punchline">generational crashout.</strong> The client, who initially requested something &ldquo;clean and professional,&rdquo; was left physically incapable of comprehending the sheer levels of sauce contained within the campaign.</p>
              <p><strong className="ck-punchline">&ldquo;Bro, what the actual fuck,&rdquo;</strong> the client allegedly stated, before staring at his screen in complete silence.</p>
              <p>Sources close to the situation confirmed that the creatives were, in fact, <strong className="ck-punchline">disgustingly hard.</strong> The composition was immaculate, the lighting was criminally good, and the creative direction possessed enough aura to permanently alter the client's frontal lobe.</p>

              <h4>They did not cook. They established a Michelin-starred restaurant.</h4>
              <p>Industry experts have struggled to explain how CloutKart consistently produces visuals with such astronomical levels of motion. Preliminary investigations suggest that the agency may simply be <strong className="ck-punchline">built different.</strong></p>
              <p>While other agencies were busy making Canva templates and calling it creative direction, CloutKart was reportedly locked in, producing <strong className="ck-punchline">absolute cinema.</strong></p>
              <p>The client's previous advertisements have since been classified as historical artifacts from the pre-aura era. Several were last seen collecting dust in a Google Drive folder titled <strong className="ck-punchline">&ldquo;FINAL_final_v7_ACTUAL_FINAL.&rdquo;</strong></p>

              <h4>Local competitors found coping</h4>
              <p>Following the incident, competing creative agencies reportedly entered an unprecedented state of cope. Several attempted to recreate the campaign but were unable to locate the sauce.</p>
              <p>One anonymous industry professional described the situation as <strong className="ck-punchline">&ldquo;an industrial-scale aura deficit.&rdquo;</strong></p>
              <p>Meanwhile, CloutKart continues to operate without remorse, casually dropping generational bangers across product photography, fashion campaigns, motion graphics and advertising creatives.</p>
              <p>Authorities have advised businesses to exercise extreme caution before opening files delivered by CloutKart, as prolonged exposure may result in elevated standards, uncontrollable glazing and the sudden realization that their previous creatives were, respectfully, mid.</p>
              <p>The client has since recovered but remains <strong className="ck-punchline">permanently locked in.</strong></p>
              <p>When approached for comment, CloutKart responded:</p>
              <blockquote>&ldquo;We do this on a random Tuesday.&rdquo;</blockquote>
            </div>
            </div>
            <footer className="ck-edition-signoff"><strong>CloutKart &mdash; Creation, Reimagined.</strong><em>No crumbs left. No allegations beaten. Just generational creative motion.</em></footer>
          </article>

          <div className="ck-paper-footer"><span>The Best of Both Worlds</span><span>CloutKart / 002</span></div>
        </div>
        <div className="home-arms" aria-hidden="true">
          <img className="home-hand-human home-hand-human--bw" src={handsUncoloredArtwork} alt="" />
          <img className="home-hand-human home-hand-human--color" src={handsArtwork} alt="" />
          <img className="home-hand-robot" src={handsArtwork} alt="" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { isLoggedIn, isAdmin } = useAuth();
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [selectedPlan, setSelectedPlan] = useState('');

  useEffect(() => {
    // A direct article link can arrive before React has mounted the newspaper.
    if (window.location.hash === '#process' && window.scrollY === 0) {
      document.getElementById('process')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }, []);

  function choosePlan(name: string) {
    setSelectedPlan(name);
    document.getElementById('contact')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  return <div className="home-redesign">
    <header className="home-header">
      <div className="home-header-inner">
        <a href="#top" className="home-brand" aria-label="CloutKart home"><img className="home-brand-icon" src={siteMediaUrl('public/cloutkart-favicon.png')} alt="" /><span>CloutKart</span></a>
        <nav className="home-nav" aria-label="Main navigation"><a href="#process">How it works</a><a href="#pricing">Pricing</a><a href="#contact">Contact</a></nav>
        <div className="home-header-actions">
          <button
            className="home-theme-toggle"
            type="button"
            role="switch"
            aria-label="Dark mode"
            aria-checked={theme === 'dark'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun size={19} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          {isLoggedIn ? <Link className="home-account" to={isAdmin ? '/admin' : '/dashboard'}>Dashboard</Link> : <Link className="home-account" to="/login">Log in</Link>}
          <a className="home-header-cta" href="#contact">Let's talk <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
    </header>
    <main id="top">
      <HeroGraph>
        <div className="home-hero-copy">
          <h1>Creation,<br /><em>Reimagined.</em></h1>
          <p>Fresh creative for brands ready to make an impression. From your first idea to ads ready to run.</p>
          <div className="home-hero-actions">
            <a className="home-button" href="#pricing">Explore our plans <ArrowRight size={17} /></a>
            <a className="home-text-link" href="#process">How it works <ArrowDownRight size={16} /></a>
          </div>
          <div className="home-hero-note"><span>CREATIVE DIRECTION</span><span>＋</span><span>SMARTER PRODUCTION</span></div>
        </div>
      </HeroGraph>

      <section className="home-process" id="process" aria-label="How it works"><ProcessArt /></section>
      <section className="home-pricing home-section" id="pricing" aria-labelledby="pricing-heading">
        <div className="home-pricing-inner">
          <div className="home-pricing-topline">
            <span>02 / THE PLANS</span>
            <span>CLOUTKART &middot; RATE CARD</span>
          </div>
          <div className="home-section-heading home-pricing-heading">
            <div>
              <h2 id="pricing-heading">Good creative.<br /><em>Clear pricing.</em></h2>
            </div>
            <p>Pick the pace that works for your brand. We'll help you find the right fit.</p>
          </div>
          <div className="home-pricing-grid">
            {plans.map((plan, index) => (
              <article className={`home-plan${plan.featured ? ' home-plan-featured' : ''}`} key={plan.name}>
                <div className="home-plan-top">
                  <span className="home-plan-index">
                    <span className="home-plan-num">0{index + 1}</span>
                    <span className="home-plan-slash" aria-hidden="true">/</span>
                    <span>{plan.name.toUpperCase()}</span>
                  </span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </div>
                <h3>{plan.name}</h3>
                <p>{plan.description}</p>
                <div className="home-price"><strong>{plan.price}</strong><span>/ {plan.period}</span></div>
                <ul>{plan.features.map((feature) => <li key={feature}><Check size={14} aria-hidden="true" /> <span>{feature}</span></li>)}</ul>
                <button type="button" className="home-plan-button" onClick={() => choosePlan(plan.name)}>Enquire about {plan.name} <ArrowRight size={15} aria-hidden="true" /></button>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="home-founder-contact home-section" id="contact" aria-labelledby="founder-heading"><div className="home-founder-contact-grid">
        <div className="home-founders-stack">
          <div className="home-founders-pair">
            <figure className="home-founder-card">
              <div className="home-founder-photo home-founder-photo--rounak"><img src={siteMediaUrl('public/rounak-srivastava-portrait.jpeg')} alt="Rounak Srivastava, co-founder of CloutKart" loading="lazy" decoding="async" /></div>
              <figcaption className="home-founder-name"><strong>Rounak Srivastava</strong><span>Co-founder, CloutKart</span></figcaption>
            </figure>
            <figure className="home-founder-card">
              <div className="home-founder-photo home-founder-photo--shivam"><img src={siteMediaUrl('public/shivam-bailwal.jpg')} alt="Shivam Bailwal, co-founder of CloutKart" loading="lazy" /></div>
              <figcaption className="home-founder-name"><strong>Shivam Bailwal</strong><span>Co-founder, CloutKart</span></figcaption>
            </figure>
          </div>
          <div className="home-meeting-links" aria-label="Schedule a meeting with CloutKart">
            <a
              className="home-meeting-btn"
              href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=CloutKart+Discovery+Call&add=rounak%40clout-kart.com%2Cshivam%40clout-kart.com&details=Intro+call+with+Rounak+Srivastava+%26+Shivam+Bailwal+from+CloutKart."
              target="_blank"
              rel="noopener noreferrer"
            >
              <Calendar size={15} aria-hidden="true" />
              <span>Book a call with both founders</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <div className="home-meeting-row">
              <a
                className="home-meeting-chip"
                href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=Call+with+Rounak+%E2%80%94+CloutKart&add=rounak%40clout-kart.com&details=Intro+call+with+Rounak+Srivastava+(Co-founder%2C+CloutKart)."
                target="_blank"
                rel="noopener noreferrer"
              >
                <Calendar size={13} aria-hidden="true" /> Meet Rounak
              </a>
              <a
                className="home-meeting-chip"
                href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=Call+with+Shivam+%E2%80%94+CloutKart&add=shivam%40clout-kart.com&details=Intro+call+with+Shivam+Bailwal+(Co-founder%2C+CloutKart)."
                target="_blank"
                rel="noopener noreferrer"
              >
                <Calendar size={13} aria-hidden="true" /> Meet Shivam
              </a>
            </div>
          </div>
        </div>
        <div className="home-founder-copy">
          <span className="home-eyebrow">MEET THE CO-FOUNDERS</span>
          <h2 id="founder-heading">You'll talk to us, not a sales team.</h2>
          <p>We're Rounak and Shivam, co-founders of CloutKart. We'll be on your first call and we'll show you the ads ourselves.</p>
          <div className="home-founder-mails">
            <a className="home-founder-mail" href="mailto:rounak@clout-kart.com"><Mail size={15} aria-hidden="true" /> rounak@clout-kart.com <ArrowUpRight size={15} /></a>
            <a className="home-founder-mail" href="mailto:shivam@clout-kart.com"><Mail size={15} aria-hidden="true" /> shivam@clout-kart.com <ArrowUpRight size={15} /></a>
          </div>
        </div>
        <HomeContact selectedPlan={selectedPlan} />
        <div className="home-faq-grid home-founder-faq" aria-labelledby="founder-faq-heading">
          <div>
            <span className="home-eyebrow">THE DETAILS</span>
            <h2 id="founder-faq-heading">Good<br /><em>questions.</em></h2>
            <p>Still curious? We're always happy to talk.</p>
          </div>
          <div className="home-founder-faq-list">
            {faqs.map((faq) => <details key={faq.q}><summary>{faq.q}<Plus size={19} /></summary><p>{faq.a}</p></details>)}
          </div>
        </div>
      </div></section>
    </main>
    <footer className="home-footer"><div className="home-container home-footer-inner"><a href="#top" className="home-brand"><img className="home-brand-icon" src={siteMediaUrl('public/cloutkart-favicon.png')} alt="" /><span>CloutKart</span></a><p>CREATION, REIMAGINED. <span>✳</span></p><div>© {new Date().getFullYear()} CloutKart <Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div></div></footer>
  </div>;
}
