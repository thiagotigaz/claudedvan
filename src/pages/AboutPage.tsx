import type { ReactNode } from 'react';

const REPO = 'https://github.com/thiagotigaz/claudedvan';

/** 24×24 icons, drawn inline so the page loads nothing else. */
const Icon = {
  github: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
      />
    </svg>
  ),
  merge: (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="5" r="2.5" />
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="12" r="2.5" />
      <path d="M6 7.5v9M6 7.5c0 3 2.5 4.5 5.5 4.5h4" />
    </svg>
  ),
  cloud: (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <linearGradient id="ab-cloud" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <path stroke="url(#ab-cloud)" d="M7 19h10.5a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.6 9.2 5 5 0 0 0 7 19z" />
    </svg>
  ),
  person: (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  ),
  cube: (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2 3 7v10l9 5 9-5V7z" />
      <path d="M3 7l9 5 9-5M12 12v10" />
    </svg>
  ),
  saw: (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M9 10v10M15 10v10" />
    </svg>
  ),
  cart: (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" />
    </svg>
  ),
  share: (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  ),
  warn: (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  ),
  out: (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  ),
};

const FEATURES: { icon: ReactNode; title: string; text: string }[] = [
  { icon: Icon.cube, title: 'Every step in 3D', text: 'The build in order: insulation, wires and plumbing before the walls close. Tap any part for its price.' },
  { icon: Icon.saw, title: 'Cut list and drawings', text: 'Every panel and board with its size, in inches, from the van you picked.' },
  { icon: Icon.cart, title: 'Priced shopping list', text: 'Several stores per part, best value first, in the order you need to buy.' },
  { icon: Icon.share, title: 'Yours to change', text: 'Swap any module and everything updates. A build is a link you can share.' },
];

const LINKS: { href: string; icon: ReactNode; tone: string; title: string; host: string; text: string }[] = [
  { href: REPO, icon: Icon.github, tone: 'gh', title: 'Source on GitHub', host: 'github.com/thiagotigaz/claudedvan', text: 'The code, issues, plans and every decision. Apache 2.0.' },
  { href: 'https://mergecrew.dev', icon: Icon.merge, tone: 'mc', title: 'mergecrew', host: 'mergecrew.dev', text: 'The AI product team that opens most of the pull requests behind this site.' },
  { href: 'https://limascloud.com', icon: Icon.cloud, tone: 'lc', title: "Lima's Cloud", host: 'limascloud.com', text: 'A blog about cloud, AI agents and open source.' },
  { href: 'https://supercloud.com.br', icon: Icon.person, tone: 'sc', title: 'Thiago Lima', host: 'supercloud.com.br', text: 'The software engineer who started the project.' },
];

const out = { target: '_blank', rel: 'noopener noreferrer' } as const;

/** What claudedvan is, who makes it, and links out. Static text only. */
export function AboutPage() {
  return (
    <main className="page about">
      <section className="ab-hero">
        <div className="ab-herotext">
          <p className="ab-kicker">About</p>
          <h1>claudedvan</h1>
          <p className="ab-tag">Plan a camper van build step by step, in 3D, with prices.</p>
          <p className="ab-sub">
            Pick a van and one module for each part of the build. You get the build order, a cut list and a priced
            shopping list. Your builds stay in this browser.
          </p>
          <div className="ab-ctas">
            <a className="ab-btn primary" href="#setup">Start a build</a>
            <a className="ab-btn" href={REPO} {...out}>
              <span className="ab-ic">{Icon.github}</span> GitHub
            </a>
          </div>
        </div>
        <img className="ab-shot" src="/about-shot.jpg" alt="The Build page: a step of the bunk build in 3D, with its parts and prices" loading="lazy" width={960} height={540} />
      </section>

      <section className="ab-features">
        {FEATURES.map((f) => (
          <div key={f.title} className="ab-feature">
            <span className="ab-ic ab-chip">{f.icon}</span>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </section>

      <section>
        <h2>Links</h2>
        <div className="ab-links">
          {LINKS.map((l) => (
            <a key={l.href} className="ab-link" href={l.href} {...out}>
              <span className={`ab-ic ab-logo ${l.tone}`}>{l.icon}</span>
              <span className="ab-linktext">
                <strong>{l.title}</strong>
                <span className="ab-host">{l.host.split('/').map((p, i) => (i ? <span key={i}>/<wbr />{p}</span> : p))}</span>
                <span className="ab-desc">{l.text}</span>
              </span>
              <span className="ab-ic ab-arrow">{Icon.out}</span>
            </a>
          ))}
        </div>
      </section>

      <div className="ab-note" role="note">
        <span className="ab-ic">{Icon.warn}</span>
        <div>
          <strong>An experiment, not build advice.</strong> claudedvan is planned and written almost entirely by AI:
          Claude, and the agents of mergecrew. Dimensions marked estimate are not manufacturer specs, prices drift, and
          nothing here has been checked by an electrician, an engineer or a van upfitter. Before you cut, drill, wire or
          hang anything, check the manufacturer's documents and ask a qualified person. Store links carry no affiliate tags.
        </div>
      </div>

      <p className="small muted ab-foot">
        Found a problem or want a feature? <a href={`${REPO}/issues/new`} {...out}>Open an issue</a>. Anonymous usage
        statistics via Google Analytics.
      </p>
    </main>
  );
}
