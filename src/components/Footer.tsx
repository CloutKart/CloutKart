import { Instagram, Twitter, Linkedin, Youtube, Mail, ArrowUpRight } from 'lucide-react';
import { siteMediaUrl } from '../lib/media';

export default function Footer() {
  const links = {
    Platform: [
      { label: 'The Offering', href: '#about' },
      { label: 'The Pipeline', href: '#assembly' },
      { label: 'The Stations', href: '#process' },
      { label: 'Portfolio', href: '#portfolio' },
    ],
    Automates: [
      { label: 'Brief Intake', href: '#services' },
      { label: 'Concepting', href: '#services' },
      { label: 'Variant Fan-Out', href: '#services' },
      { label: 'Resize & Export', href: '#services' },
    ],
    Contact: [
      { label: 'First Run Free', href: '#pricing' },
      { label: 'Send Inquiry', href: '#contact' },
      { label: 'shivam@clout-kart.com', href: 'mailto:shivam@clout-kart.com' },
    ],
  };

  const socials = [
    { icon: Instagram, href: '#', label: 'Instagram' },
    { icon: Twitter,   href: '#', label: 'Twitter' },
    { icon: Linkedin,  href: '#', label: 'LinkedIn' },
    { icon: Youtube,   href: '#', label: 'YouTube' },
    { icon: Mail,      href: 'mailto:shivam@clout-kart.com', label: 'Email' },
  ];

  return (
    <footer
      className="relative border-t border-white/[0.06] [overflow-x:clip]"
      style={{
        background: 'var(--bg-elev)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-6 sm:pb-10">
        {/* Top row */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-8 sm:gap-12 mb-10 sm:mb-14">
          {/* Brand col */}
          <div className="sm:col-span-2 lg:col-span-2">
            <img
              src={siteMediaUrl('public/logo.png')}
              alt="CloutKart"
              className="h-10 sm:h-12 w-auto object-contain mb-4 sm:mb-5 opacity-80"
            />
            <p className="text-ink-muted text-sm leading-relaxed max-w-xs mb-5 sm:mb-6">
              Creative production, run as a system. One pipeline from brief to live campaign, tuned by what the last run returned.
            </p>
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  className="w-9 h-9 glass-card rounded-lg flex items-center justify-center text-ink-muted hover:text-white transition-all duration-200 group touch-manipulation"
                  style={{ borderRadius: '10px' }}
                >
                  <s.icon size={15} className="group-hover:scale-110 transition-transform relative z-10" />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          <div className="grid grid-cols-3 sm:grid-cols-3 lg:contents gap-8">
            {Object.entries(links).map(([group, items]) => (
              <div key={group}>
                <h4 className="text-[10px] font-bold text-ink-dim uppercase tracking-widest mb-4 sm:mb-5 font-heading">{group}</h4>
                <ul className="space-y-2.5 sm:space-y-3">
                  {items.map((item) => (
                    <li key={item.label}>
                      <a
                        href={item.href}
                        className="text-xs sm:text-sm text-ink-muted hover:text-white transition-colors duration-200 flex items-center gap-1 group"
                      >
                        <span className="break-all">{item.label}</span>
                        {item.href.startsWith('mailto') && (
                          <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="h-px mb-6 sm:mb-8" style={{ background: 'linear-gradient(90deg, transparent, rgb(var(--white-rgb) / 0.06), transparent)' }} />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <p className="text-ink-dim text-xs font-mono">
            © {new Date().getFullYear()} CloutKart. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-ink-dim text-xs font-mono">
            <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-white transition-colors">Terms</a>
            <span>AI Creatives That Drive Results</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
