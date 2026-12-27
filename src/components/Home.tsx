import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Calendar, Check, Mail, Moon, Plus, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import handsArtwork from '../../ref.png';
import handsUncoloredArtwork from '../../ref-uncolored.png';
import HeroGraph from './HeroGraph';
import './Home.css';

type Plan = { name: string; price: string; period: string; description: string; features: string[]; featured?: boolean };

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
    <div><span className="home-eyebrow">03 / LET'S TALK</span><h2>Good ideas<br /><em>start here.</em></h2><p>Tell us a little about your brand and what you need. We'll take it from there.</p><a className="home-email" href="mailto:inquiry@clout-kart.com">inquiry@clout-kart.com <ArrowUpRight size={17} /></a></div>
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

const PAPER_WORDS = ['BRIEF.', 'MAKE.', 'REPEAT.'] as const;
const PAPER_TOTAL_CHARS = PAPER_WORDS.reduce((sum, w) => sum + w.length, 0);

function ProcessArt() {
  const artRef = useRef<HTMLDivElement>(null);
  const [typedChars, setTypedChars] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) {
      setTypedChars(PAPER_TOTAL_CHARS);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(art);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || typedChars >= PAPER_TOTAL_CHARS) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) {
      setTypedChars(PAPER_TOTAL_CHARS);
      return;
    }

    // Pause slightly longer right after a period so each word lands with punch.
    const wordBreaks = [PAPER_WORDS[0].length, PAPER_WORDS[0].length + PAPER_WORDS[1].length];
    const delay = wordBreaks.includes(typedChars) ? 320 : 105;

    const timer = window.setTimeout(() => {
      setTypedChars((prev) => Math.min(PAPER_TOTAL_CHARS, prev + 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [inView, typedChars]);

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
      <div className="ck-paper">
        <div className="ck-paper-grain" aria-hidden="true" />
        <div className="ck-paper-inner">
          <div className="ck-masthead" aria-hidden="true">
            <span>THE CLOUTKART DAILY</span>
            <span>TECH &times; CREATIVITY &times; PRODUCT</span>
            <span>VOL. 02, NO. 17</span>
          </div>

          <div className="ck-paper-grid">
            <div className="ck-paper-lead">
              <h2 className="ck-paper-headline" aria-label="Brief. Make. Repeat.">
                {PAPER_WORDS.map((word, idx) => (
                  <span key={word} className="ck-paper-line" aria-hidden="true">
                    <span className="ck-paper-ghost">{word}</span>
                    <span className="ck-paper-typed">
                      {typedLines[idx]}
                      {activeLineIndex === idx && (
                        <span
                          className={`ck-paper-caret${typedChars >= PAPER_TOTAL_CHARS ? ' is-done' : ''}`}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </span>
                ))}
              </h2>
              <p className="ck-paper-deck">
                A simple, effective loop to turn ideas into better products &mdash; faster.
              </p>
            </div>

            <div className="ck-paper-body">
              <div className="ck-paper-intro">
                <h3>The Three-Step Product Workflow</h3>
                <p>
                  From idea to iteration, this human&ndash;AI workflow keeps teams aligned,
                  creative, and continuously improving.
                </p>
              </div>

              <div className="ck-paper-steps">
                <article className="ck-paper-step">
                  <div className="ck-paper-step-head">
                    <span className="ck-paper-num">01</span>
                    <span className="ck-paper-tag">The Brief</span>
                  </div>
                  <h4>Send your product.</h4>
                  <p>
                    Share your product photos and the store link. We get to know your brand
                    and bring your ideas to approve.
                  </p>
                </article>
                <article className="ck-paper-step">
                  <div className="ck-paper-step-head">
                    <span className="ck-paper-num">02</span>
                    <span className="ck-paper-tag">The Creative</span>
                  </div>
                  <h4>We make the work.</h4>
                  <p>
                    AI helps us move faster. A person checks the creative and your product
                    details before your final sign-off.
                  </p>
                </article>
                <article className="ck-paper-step">
                  <div className="ck-paper-step-head">
                    <span className="ck-paper-num">03</span>
                    <span className="ck-paper-tag">The Next Move</span>
                  </div>
                  <h4>Run, learn, repeat.</h4>
                  <p>
                    Your team runs the ads. Share what works and we can build the next round
                    around your learnings.
                  </p>
                </article>
              </div>

              <blockquote className="ck-paper-quote">
                <span>A continuous cycle of briefing, creating, and</span>
                <span>learning &mdash; to build stronger products and</span>
                <span>smarter campaigns.</span>
              </blockquote>

              <div className="ck-paper-bottom">
                <section className="ck-paper-col">
                  <h3>Why It Works</h3>
                  <ul>
                    <li>Clear input, aligned output.</li>
                    <li>Combines AI speed with human judgment.</li>
                    <li>Turns results into better iterations.</li>
                  </ul>
                </section>
                <section className="ck-paper-col">
                  <h3>The Big Picture</h3>
                  <p>
                    It&rsquo;s not just a process &mdash; it&rsquo;s a repeatable system. Each
                    cycle brings clearer ideas, stronger creatives and better results, helping
                    your product grow with every iteration.
                  </p>
                </section>
              </div>
            </div>
          </div>

          <div className="ck-paper-footer" aria-hidden="true">
            <span>The Best of Both Worlds</span>
            <span>CloutKart / 002</span>
          </div>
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
  const { theme, toggleTheme } = useTheme();
  const [selectedPlan, setSelectedPlan] = useState('');
  function choosePlan(name: string) {
    setSelectedPlan(name);
    document.getElementById('contact')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  return <div className="home-redesign">
    <header className="home-header"><div className="home-container home-header-inner"><a href="#top" className="home-brand" aria-label="CloutKart home"><img className="home-brand-icon" src="/cloutkart-favicon.png" alt="" /><span>CloutKart</span></a><nav className="home-nav" aria-label="Main navigation"><a href="#process">How it works</a><a href="#pricing">Pricing</a><a href="#contact">Contact</a></nav><div className="home-header-actions"><button type="button" className="home-theme-toggle" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} onClick={() => toggleTheme()}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}<span>{theme === 'dark' ? 'Light' : 'Dark'}</span></button>{isLoggedIn ? <Link className="home-account" to={isAdmin ? '/admin' : '/dashboard'}>Dashboard</Link> : <Link className="home-account" to="/login">Log in</Link>}<a className="home-button home-button-small" href="#contact">Let's talk <ArrowUpRight size={15} /></a></div></div></header>
    <main id="top">
      <HeroGraph>
        <div className="home-hero-copy">
          <span className="home-eyebrow"><span className="home-dot" /> CREATIVE THAT KEEPS UP</span>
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
      <section className="home-pricing home-section" id="pricing"><div className="home-container"><div className="home-section-heading home-pricing-heading"><div><span className="home-eyebrow">02 / THE PLANS</span><h2>Good creative.<br /><em>Clear pricing.</em></h2></div><p>Pick the pace that works for your brand. We'll help you find the right fit.</p></div><div className="home-pricing-grid">{plans.map((plan, index) => <article className={`home-plan${plan.featured ? ' home-plan-featured' : ''}`} key={plan.name}><div className="home-plan-top"><span>0{index + 1} / {plan.name.toUpperCase()}</span><ArrowUpRight size={18} /></div><h3>{plan.name}</h3><p>{plan.description}</p><div className="home-price">{plan.price}<span> / {plan.period}</span></div><ul>{plan.features.map((feature) => <li key={feature}><Check size={15} /> {feature}</li>)}</ul><button type="button" className="home-plan-button" onClick={() => choosePlan(plan.name)}>Enquire about {plan.name} <ArrowRight size={16} /></button></article>)}</div></div></section>
      <section className="home-founder home-section" aria-labelledby="founder-heading"><div className="home-container home-founder-grid">
        <div className="home-founders-stack">
          <div className="home-founders-pair">
            <figure className="home-founder-card">
              <div className="home-founder-photo home-founder-photo--rounak"><img src="/rounak-srivastava.png" alt="Rounak Srivastava, co-founder of CloutKart" loading="lazy" /></div>
              <figcaption className="home-founder-name"><strong>Rounak Srivastava</strong><span>Co-founder, CloutKart</span></figcaption>
            </figure>
            <figure className="home-founder-card">
              <div className="home-founder-photo home-founder-photo--shivam"><img src="/shivam-bailwal.jpg?v=2" alt="Shivam Bailwal, co-founder of CloutKart" loading="lazy" /></div>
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
      </div></section>
      <section className="home-faq home-section"><div className="home-container home-faq-grid"><div><span className="home-eyebrow">THE DETAILS</span><h2>Good<br /><em>questions.</em></h2><p>Still curious? We're always happy to talk.</p></div><div>{faqs.map((faq) => <details key={faq.q}><summary>{faq.q}<Plus size={19} /></summary><p>{faq.a}</p></details>)}</div></div></section>
      <HomeContact selectedPlan={selectedPlan} />
    </main>
    <footer className="home-footer"><div className="home-container home-footer-inner"><a href="#top" className="home-brand"><img className="home-brand-icon" src="/cloutkart-favicon.png" alt="" /><span>CloutKart</span></a><p>CREATION, REIMAGINED. <span>✳</span></p><div>© {new Date().getFullYear()} CloutKart <Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div></div></footer>
  </div>;
}
