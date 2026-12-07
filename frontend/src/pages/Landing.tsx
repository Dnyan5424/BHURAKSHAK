import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "@fontsource/oswald/400.css";
import "@fontsource/oswald/500.css";
import "@fontsource/oswald/600.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import { Disclaimer } from "../ui";
import {
  IconCanopy,
  IconSatellite,
  IconShieldCheck,
  IconPin,
  IconFileDoc,
  IconGovPillar,
} from "../icons";

const heading = { fontFamily: "'Oswald', 'Arial Narrow', sans-serif" };
const body = { fontFamily: "'DM Sans', Arial, sans-serif" };
const mono = { fontFamily: "'IBM Plex Mono', monospace" };

const CHAPTERS = [
  "one-earth", "green-lungs", "the-cut", "the-pit", "from-space", "protect",
] as const;

const NAV = [
  { label: "The project", id: "one-earth" },
  { label: "What we watch", id: "green-lungs" },
  { label: "Change over time", id: "the-cut" },
  { label: "Our method", id: "from-space" },
];

const PAGE_NAV = [
  { label: "Report", to: "/report" },
  { label: "Track", to: "/track" },
  { label: "Notifications", to: "/notifications" },
];

const YEARS = [2016, 2018, 2020, 2022, 2024, 2026];
const DEMO_VALUES = [0, 2100, 6400, 11800, 18240, 22900];
const fmt = (n: number) => n.toLocaleString("en-IN");

function TreeRings({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 520 520" fill="none" aria-hidden="true">
      {Array.from({ length: 27 }, (_, i) => (
        <ellipse
          key={i}
          cx="260"
          cy="260"
          rx={30 + i * 8.1}
          ry={25 + i * 8.5}
          transform={`rotate(${(i % 5) * 1.8 - 3.6} 260 260)`}
          stroke="#85877F"
          strokeWidth={i % 4 === 0 ? "1.45" : "0.8"}
          opacity={0.35 + (i % 4) * 0.08}
          strokeDasharray={i % 7 === 0 ? "2 2" : undefined}
        />
      ))}
      <path d="M252 259c-14-26-5-50 13-66 20 20 24 42 7 65-5 7-12 12-20 16-6-4-10-9-13-15-10-20-4-40 10-52" stroke="#85877F" strokeWidth="1.3" opacity=".55"/>
      <circle cx="260" cy="260" r="5" fill="#85877F" opacity=".6"/>
    </svg>
  );
}

function Contour({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 620 420" fill="none" aria-hidden="true">
      {Array.from({ length: 19 }, (_, i) => (
        <path
          key={i}
          d={`M${-20 + i * 3} ${100 + i * 7} C ${110 + i * 4} ${-30 + i * 5}, ${180 + i * 5} ${360 - i * 4}, ${310 + i * 5} ${180 + i * 3} S ${500 + i * 2} ${40 + i * 6}, ${650} ${180 + i * 4}`}
          stroke="#A7A99F"
          strokeWidth="1"
          opacity=".36"
        />
      ))}
    </svg>
  );
}

function Brand() {
  return (
    <Link to="/" className="group flex items-center gap-3" aria-label="BhuRakshak home">
      <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#D4F77A] shadow-[inset_0_0_0_1px_rgba(29,42,32,.12)]">
        <svg viewBox="0 0 44 44" className="h-8 w-8" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="16" stroke="#1D2A20" strokeWidth="1.1" />
          <circle cx="22" cy="22" r="10.5" stroke="#1D2A20" strokeWidth=".9" />
          <path d="M22 5.5v33M5.5 22h33M10.3 10.3l23.4 23.4M33.7 10.3 10.3 33.7" stroke="#1D2A20" strokeWidth=".75" opacity=".75" />
          <circle cx="22" cy="22" r="3" fill="#1D2A20" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span style={heading} className="text-[23px] font-semibold uppercase tracking-[-.025em] text-[#172019]">BhuRakshak</span>
        <span style={mono} className="mt-1.5 text-[7px] uppercase tracking-[.17em] text-[#687267]">Land intelligence · Maharashtra</span>
      </span>
    </Link>
  );
}

function TopNav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState("one-earth");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(window.scrollY > 24);
      setProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    const observer = new IntersectionObserver(
      entries => entries.forEach(entry => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: "-30% 0px -60% 0px" }
    );
    CHAPTERS.forEach(id => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => {
      window.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMenuOpen(false);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-5">
      <div
        className={`mx-auto max-w-[1240px] overflow-hidden border transition-all duration-300 ${
          menuOpen
            ? "rounded-[26px] border-white/80 bg-white/90 shadow-[0_18px_55px_rgba(24,37,27,.16)] backdrop-blur-2xl"
            : scrolled
              ? "rounded-full border-white/90 bg-white/88 shadow-[0_12px_42px_rgba(24,37,27,.14)] backdrop-blur-2xl"
              : "rounded-full border-white/80 bg-white/72 shadow-[0_8px_34px_rgba(24,37,27,.10)] backdrop-blur-xl"
        }`}
        style={{ WebkitBackdropFilter: "blur(24px) saturate(165%)", backdropFilter: "blur(24px) saturate(165%)" }}
      >
        <div className="flex h-[76px] items-center justify-between px-4 sm:px-7 lg:px-9">
          <Brand />
          <nav className="hidden items-center gap-6 xl:flex" aria-label="Main navigation">
            {NAV.map(item => (
              <button
                key={item.id}
                onClick={() => jump(item.id)}
                className={`relative rounded-full px-2 py-3 text-[10px] font-bold uppercase tracking-[.13em] transition-colors ${
                  active === item.id ? "text-[#18251B]" : "text-[#73786F] hover:text-[#18251B]"
                }`}
              >
                {item.label}
                <span className={`absolute inset-x-2 bottom-1 h-[3px] rounded-full bg-[#B8E95C] transition-transform ${active === item.id ? "scale-x-100" : "scale-x-0"}`} />
              </button>
            ))}
            {PAGE_NAV.map(item => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-full px-2 py-3 text-[10px] font-bold uppercase tracking-[.13em] text-[#73786F] transition-colors hover:bg-white/70 hover:text-[#18251B]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/map"
              className="ml-1 inline-flex items-center gap-2 rounded-full bg-[#1D2A20] px-5 py-3.5 text-[9px] font-bold uppercase tracking-[.13em] text-white shadow-[0_5px_16px_rgba(29,42,32,.18)] transition hover:-translate-y-0.5 hover:bg-[#344638]"
            >
              Explore map <span className="text-sm text-[#D4F77A]">↗</span>
            </Link>
          </nav>
          <button
            className="grid h-11 w-11 place-items-center rounded-full border border-[#1D2A20]/15 bg-white/70 text-[#1D2A20] shadow-sm transition hover:bg-[#D4F77A] xl:hidden"
            onClick={() => setMenuOpen(v => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <span className="text-2xl leading-none">{menuOpen ? "×" : "≡"}</span>
          </button>
        </div>
        {menuOpen && (
          <nav className="flex flex-col border-t border-[#1D2A20]/10 px-5 pb-5 pt-2 xl:hidden" aria-label="Mobile navigation">
            {NAV.map(item => (
              <button
                key={item.id}
                onClick={() => jump(item.id)}
                className={`border-b border-[#1D2A20]/10 py-4 text-left text-[11px] font-bold uppercase tracking-[.15em] ${active === item.id ? "text-[#526D2B]" : "text-[#273329]"}`}
              >
                {item.label}
              </button>
            ))}
            {PAGE_NAV.map(item => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="border-b border-[#1D2A20]/10 py-4 text-left text-[11px] font-bold uppercase tracking-[.15em] text-[#273329]"
              >
                {item.label}
              </Link>
            ))}
            <Link to="/map" onClick={() => setMenuOpen(false)} className="mt-4 rounded-full bg-[#1D2A20] px-5 py-4 text-center text-[10px] font-bold uppercase tracking-widest text-white">
              Explore interactive map ↗
            </Link>
          </nav>
        )}
        <div className="h-[3px] bg-[#1D2A20]/[.06]">
          <div className="h-full rounded-r-full bg-[#B8E95C] transition-[width] duration-150" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </header>
  );
}

function Eyebrow({ children, number }: { children: string; number: string }) {
  return (
    <div style={mono} className="mb-5 flex items-center gap-3 text-[9px] uppercase tracking-[.16em] text-[#74786F]">
      <span className="text-[#78933F]">{number}</span><span className="h-px w-7 bg-[#A8AD9F]" /><span>{children}</span>
    </div>
  );
}

function ArrowLink({ to, children }: { to: string; children: string }) {
  return <Link to={to} className="group inline-flex items-center gap-3 border-b border-[#1D2A20]/35 pb-1 text-[11px] font-bold uppercase tracking-[.12em] text-[#1D2A20]">{children}<span className="text-lg transition-transform group-hover:translate-x-1">→</span></Link>;
}

function FeatureRow({ number, title, description, icon }: { number: string; title: string; description: string; icon: React.ReactNode }) {
  return (
    <article className="grid grid-cols-[42px_1fr_30px] items-start gap-3 border-t border-[#1D2A20]/20 py-5">
      <span style={mono} className="pt-1 text-[10px] text-[#92958B]">{number}</span>
      <div>
        <h3 style={heading} className="text-[25px] font-medium uppercase leading-none tracking-[-.01em] text-[#172019]">{title}</h3>
        <p className="mt-2 max-w-sm text-[13px] leading-6 text-[#6D7269]">{description}</p>
      </div>
      <span className="pt-1 text-[#839B49]">{icon}</span>
    </article>
  );
}

function Compare({
  beforeSrc = "/media/sentinel-before-2020.webp",
  afterSrc = "/media/sentinel-after-2024.webp",
  beforeLabel = "Earlier · 2020",
  afterLabel = "Later · 2024",
}: {
  beforeSrc?: string;
  afterSrc?: string;
  beforeLabel?: string;
  afterLabel?: string;
}) {
  const [position, setPosition] = useState(50);
  return (
    <div className="relative aspect-[1.25/1] w-full overflow-hidden bg-[#E8E9E2]">
      <img src={beforeSrc} alt={`Earlier illustrative landscape, ${beforeLabel}`} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      <img src={afterSrc} alt={`Later illustrative landscape, ${afterLabel}`} className="absolute inset-0 h-full w-full object-cover" loading="lazy" style={{ clipPath: `inset(0 0 0 ${position}%)` }} />
      <div className="absolute left-4 top-4 bg-white/90 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-[#202A21]">{beforeLabel}</div>
      <div className="absolute right-4 top-4 bg-white/90 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-[#202A21]">{afterLabel}</div>
      <div className="pointer-events-none absolute inset-y-0 w-px bg-white" style={{ left: `${position}%` }} />
      <div className="pointer-events-none absolute top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#D4F77A] text-[#18251B]" style={{ left: `${position}%` }}>↔</div>
      <input type="range" min="0" max="100" value={position} onChange={(e) => setPosition(Number(e.target.value))} aria-label="Compare satellite images" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
      <div style={mono} className="absolute bottom-3 left-4 bg-white/90 px-2 py-1 text-[8px] uppercase tracking-wider text-[#303A31]">Illustrative comparison · verify source data</div>
    </div>
  );
}

export default function Landing() {
  const [yearIndex, setYearIndex] = useState(4);
  const selectedValue = DEMO_VALUES[yearIndex];

  return (
    <main style={body} className="overflow-hidden bg-[#FBFBF8] text-[#18251B]">
      {/* Global navigation is rendered by App.tsx on every route. */}

      {/* HERO — editorial cover layout */}
      <section id="one-earth" className="relative scroll-mt-24 pt-[96px]">
        <Contour className="pointer-events-none absolute -right-36 -top-12 hidden w-[620px] opacity-60 lg:block" />
        <div className="mx-auto grid max-w-[1440px] items-center gap-6 px-5 pb-14 pt-5 sm:px-9 sm:pt-7 lg:grid-cols-[1fr_1.05fr] lg:px-16 lg:pb-20 lg:pt-8">
          <div className="relative z-10">
            <Eyebrow number="01 /" >Pune district · Maharashtra</Eyebrow>
            <div className="relative">
              <span style={heading} className="pointer-events-none absolute -left-2 -top-16 -z-10 text-[150px] font-semibold leading-none text-[#D4F77A] sm:-left-5 sm:-top-24 sm:text-[220px]">01</span>
              <h1 style={heading} className="max-w-[650px] text-[clamp(3.6rem,7.3vw,7.5rem)] font-semibold uppercase leading-[.91] tracking-[-.035em] text-[#171D18]">
                The land<br />keeps a<br /><span className="text-[#7E8D69]">record.</span>
              </h1>
            </div>
            <p className="mt-8 max-w-[470px] text-[15px] leading-7 text-[#666D63] sm:text-base">
              BhuRakshak brings satellite observations and local reports together to help people notice changes across Pune district — and understand where a closer look may be needed.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-7">
              <Link to="/map" className="inline-flex items-center gap-3 bg-[#D4F77A] px-5 py-4 text-[10px] font-bold uppercase tracking-[.12em] text-[#18251B] transition hover:bg-[#C4EA61]">Explore the map <span className="text-base">→</span></Link>
              <ArrowLink to="/report">Share an observation</ArrowLink>
            </div>
            <div style={mono} className="mt-14 border-t border-[#1D2A20]/15 pt-4 text-[8px] uppercase tracking-[.14em] text-[#898D83]">Earth observation / Change detection / Field review</div>
          </div>
          <div className="relative mx-auto w-full max-w-[650px]">
            <div className="relative aspect-[1.08/1]">
              <img src="/media/nasa-earth.webp" alt="Earth seen from space against the darkness of space" className="absolute inset-0 h-full w-full object-cover object-[35%_center]" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111B13]/45 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 text-white">
                <div style={mono} className="text-[8px] uppercase tracking-[.18em] text-white/75">Field note · 01</div>
                <div style={heading} className="mt-1 text-3xl uppercase leading-none sm:text-4xl">A landscape in motion.</div>
              </div>
              <div className="absolute -bottom-8 -right-5 hidden h-40 w-40 bg-[#FBFBF8] p-2 sm:block">
                <TreeRings className="h-full w-full" />
              </div>
            </div>
            <div style={mono} className="mt-4 flex justify-between text-[8px] uppercase tracking-[.13em] text-[#8A8E84]"><span>Earth observation</span><span>Illustrative visual</span></div>
          </div>
        </div>
      </section>

      {/* INTRO — publication-style spread */}
      <section id="green-lungs" className="relative scroll-mt-24 border-y border-[#1D2A20]/10 bg-[#F2F3EE]">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-20 sm:px-9 lg:grid-cols-[.85fr_1.15fr] lg:px-16 lg:py-28">
          <div className="relative">
            <Eyebrow number="02 /">What we watch</Eyebrow>
            <h2 style={heading} className="max-w-[480px] text-[clamp(3rem,5.6vw,5.5rem)] font-medium uppercase leading-[.94] tracking-[-.025em] text-[#172019]">Small signs.<br /><span className="text-[#87936F]">Larger stories.</span></h2>
            <p className="mt-7 max-w-md text-sm leading-7 text-[#6B7167]">A new clearing, a shifting waterline or a disturbed hillside may look isolated. Seen across dates and locations, these details can help build a clearer picture of what is changing.</p>
            <div className="mt-8"><ArrowLink to="/map">Explore monitored areas</ArrowLink></div>
            <span style={heading} className="pointer-events-none absolute -bottom-24 left-0 hidden text-[130px] font-semibold uppercase leading-none text-[#E8EAE3] lg:block">Observe</span>
          </div>
          <div className="relative z-10">
            <FeatureRow number="01" title="Forest cover" description="Notice changes in vegetation and identify locations that may benefit from ecological review." icon={<IconCanopy size={23} />} />
            <FeatureRow number="02" title="Land activity" description="Review visible ground disturbance and potential expansion around monitored places." icon={<IconPin size={23} />} />
            <FeatureRow number="03" title="Water bodies" description="Compare water extent across observation dates to understand seasonal and longer-term patterns." icon={<IconSatellite size={23} />} />
            <FeatureRow number="04" title="Landscape change" description="Bring satellite evidence and location-based reports into a shared review process." icon={<IconShieldCheck size={23} />} />
            <div className="mt-7 grid grid-cols-2 gap-3">
              <figure className="relative aspect-[1.15/1] overflow-hidden bg-[#DCE2D8]">
                <img src="/media/aerial-settlement.webp" alt="Aerial view of settlement, roads, and surrounding landscape" className="h-full w-full object-cover" loading="lazy" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-[#18251B]/75 px-3 py-2 text-[9px] font-semibold uppercase tracking-wider text-white">Settlement patterns</figcaption>
              </figure>
              <figure className="relative aspect-[1.15/1] overflow-hidden bg-[#DCE2D8]">
                <img src="/media/clouds.webp" alt="Clouds above a forested landscape" className="h-full w-full object-cover" loading="lazy" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-[#18251B]/75 px-3 py-2 text-[9px] font-semibold uppercase tracking-wider text-white">Clouds and coverage</figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* CHANGE — image-led split */}
      <section id="the-cut" className="scroll-mt-24">
        <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-9 lg:px-16 lg:py-28">
          <div className="mb-12 flex flex-col justify-between gap-7 md:flex-row md:items-end">
            <div>
              <Eyebrow number="03 /">Reading the landscape</Eyebrow>
              <h2 style={heading} className="max-w-[650px] text-[clamp(3.2rem,6vw,6rem)] font-medium uppercase leading-[.92] tracking-[-.03em]">One place.<br /><span className="text-[#87936F]">Two moments.</span></h2>
            </div>
            <p className="max-w-sm pb-1 text-sm leading-7 text-[#6B7167]">Compare imagery from different dates to inspect visible change. The comparison is a screening aid, not a verified finding.</p>
          </div>
          <div className="grid items-start gap-8 lg:grid-cols-[1.35fr_.65fr]">
            <Compare />
            <div className="flex h-full flex-col justify-between border-l border-[#1D2A20]/15 pl-6 lg:pl-9">
              <div>
                <div style={mono} className="text-[9px] uppercase tracking-[.16em] text-[#8A8E84]">How to read it</div>
                <p style={heading} className="mt-5 text-3xl uppercase leading-tight text-[#202A21]">A visible difference is a starting point, not the final answer.</p>
                <p className="mt-5 text-sm leading-7 text-[#6B7167]">Date, season, image quality and local context all matter. Reviewers should examine the source imagery and seek field confirmation before drawing conclusions.</p>
              </div>
              <div className="mt-10 border-t border-[#1D2A20]/15 pt-5">
                <div style={mono} className="text-[8px] uppercase tracking-widest text-[#8A8E84]">Explore the evidence</div>
                <div className="mt-4"><ArrowLink to="/map">Open interactive map</ArrowLink></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TIMELINE — restrained data page */}
      <section id="the-pit" className="relative scroll-mt-24 overflow-hidden bg-[#202B22] text-[#F8F8F2]">
        <Contour className="pointer-events-none absolute -right-28 top-0 w-[600px] opacity-20" />
        <div className="relative mx-auto grid max-w-[1440px] gap-12 px-5 py-20 sm:px-9 lg:grid-cols-[.8fr_1.2fr] lg:px-16 lg:py-28">
          <div>
            <Eyebrow number="04 /">Change through time</Eyebrow>
            <h2 style={heading} className="max-w-lg text-[clamp(3rem,5.5vw,5.4rem)] font-medium uppercase leading-[.94]">Time gives<br />change its<br /><span className="text-[#D4F77A]">context.</span></h2>
            <p className="mt-7 max-w-md text-sm leading-7 text-white/65">Historical observations can help reviewers understand when visible changes may have emerged and where further inspection could be useful.</p>
          </div>
          <div className="border-t border-white/25 pt-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div style={mono} className="text-[9px] uppercase tracking-[.16em] text-[#D4F77A]">Illustrative study dataset</div>
                <h3 style={heading} className="mt-3 text-3xl uppercase">Forest change timeline</h3>
              </div>
              <div className="text-right">
                <div style={mono} className="text-[8px] uppercase tracking-widest text-white/50">Selected year</div>
                <div style={heading} className="text-4xl text-[#D4F77A]">{YEARS[yearIndex]}</div>
              </div>
            </div>
            <div className="mt-12 flex items-end justify-between gap-5">
              <div>
                <div style={heading} className="text-6xl leading-none sm:text-7xl">{fmt(selectedValue)}</div>
                <div className="mt-3 text-xs text-white/60">Illustrative hectares of change since 2016</div>
              </div>
              <span style={mono} className="pb-1 text-[8px] uppercase tracking-widest text-white/40">Demo values</span>
            </div>
            <input aria-label="Select timeline year" type="range" min="0" max={YEARS.length - 1} step="1" value={yearIndex} onChange={e => setYearIndex(Number(e.target.value))} className="mt-10 w-full accent-[#D4F77A]" />
            <div style={mono} className="mt-3 flex justify-between text-[9px] text-white/55">{YEARS.map(year => <span key={year}>{year}</span>)}</div>
            <p className="mt-9 max-w-xl border-t border-white/15 pt-5 text-[11px] leading-6 text-white/50">The values shown are synthetic demonstration figures for interface preview only. Replace them with validated analysis outputs before public use.</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-[1.15fr_.85fr]">
              <Compare beforeSrc="/media/deforestation-before.webp" afterSrc="/media/deforestation-after.webp" beforeLabel="Earlier view" afterLabel="Later view" />
              <p className="self-end text-[11px] leading-6 text-white/55">Illustrative hillside imagery. This is a visual example only, not a verified satellite analysis or a confirmed real-world before/after record.</p>
            </div>
          </div>
        </div>
      </section>

      {/* METHOD — no card grid */}
      <section id="from-space" className="scroll-mt-24">
        <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-9 lg:px-16 lg:py-28">
          <div className="grid gap-10 lg:grid-cols-[.9fr_1.1fr]">
            <div>
              <Eyebrow number="05 /">From signal to action</Eyebrow>
              <h2 style={heading} className="max-w-[520px] text-[clamp(3rem,5.5vw,5.3rem)] font-medium uppercase leading-[.94]">A satellite<br />raises a question.</h2>
            </div>
            <div className="flex flex-col justify-end">
              <p className="max-w-xl text-lg leading-8 text-[#596358]">People investigate it. BhuRakshak is designed to connect satellite data, automated screening and field observations in one practical workflow.</p>
            </div>
          </div>
          <div className="mt-16 border-y border-[#1D2A20]/20">
            {[
              ["01", "Observe", "Collect satellite imagery and location-based reports."],
              ["02", "Analyse", "Screen observations for visible changes and patterns."],
              ["03", "Verify", "Give field teams location and evidence context."],
              ["04", "Respond", "Record findings and follow the next steps."],
            ].map(([num, title, copy]) => (
              <div key={num} className="grid grid-cols-[50px_1fr] gap-4 border-b border-[#1D2A20]/15 py-6 last:border-0 sm:grid-cols-[70px_.55fr_1fr] sm:items-center">
                <span style={mono} className="text-[10px] text-[#87936F]">{num}</span>
                <h3 style={heading} className="text-3xl uppercase leading-none text-[#1C281F]">{title}</h3>
                <p className="col-start-2 max-w-md text-[13px] leading-6 text-[#73786F] sm:col-start-auto">{copy}</p>
              </div>
            ))}
          </div>
          <figure className="relative mt-12 h-[240px] overflow-hidden bg-[#111923] sm:h-[320px]">
            <img src="/media/earth-horizon.webp" alt="Blue-lit horizon of Earth against a star field" className="absolute inset-0 h-full w-full object-cover object-center" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#101821]/80 via-[#101821]/35 to-transparent" />
            <figcaption className="absolute bottom-6 left-6 max-w-lg text-white sm:bottom-9 sm:left-9">
              <span style={mono} className="text-[9px] uppercase tracking-[.18em] text-white/70">Observation from space</span>
              <span style={heading} className="mt-2 block text-3xl uppercase sm:text-4xl">A wider view. A closer look.</span>
            </figcaption>
          </figure>
          <div className="mt-12 grid gap-10 md:grid-cols-2">
            <div className="relative overflow-hidden bg-[#F0F2EB] p-7 sm:p-9">
              <TreeRings className="absolute -bottom-20 -right-16 h-64 w-64 opacity-40" />
              <div className="relative">
                <div style={mono} className="text-[8px] uppercase tracking-widest text-[#7C875F]">Evidence, not assumptions</div>
                <h3 style={heading} className="mt-4 max-w-sm text-3xl uppercase leading-tight">A flag is a reason to look closer.</h3>
                <p className="mt-4 max-w-sm text-sm leading-7 text-[#687166]">Automated screening can support prioritisation. Field verification and authorised review remain essential for official decisions.</p>
              </div>
            </div>
            <div className="flex flex-col justify-between border border-[#1D2A20]/20 p-7 sm:p-9">
              <div>
                <div style={mono} className="text-[8px] uppercase tracking-widest text-[#7C875F]">Explore the geography</div>
                <h3 style={heading} className="mt-4 max-w-sm text-3xl uppercase leading-tight">See the landscape in context.</h3>
                <p className="mt-4 max-w-sm text-sm leading-7 text-[#687166]">Open the map to explore monitored locations and available environmental layers.</p>
              </div>
              <div className="mt-8"><ArrowLink to="/map">Open interactive map</ArrowLink></div>
            </div>
          </div>
        </div>
      </section>

      {/* CITIZEN / OFFICER CTA */}
      <section id="protect" className="scroll-mt-24 bg-[#D4F77A]">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-20 sm:px-9 lg:grid-cols-[1.15fr_.85fr] lg:items-end lg:px-16 lg:py-24">
          <div>
            <Eyebrow number="06 /">Take part</Eyebrow>
            <h2 style={heading} className="max-w-[750px] text-[clamp(3.2rem,6.5vw,6.2rem)] font-medium uppercase leading-[.92] tracking-[-.025em] text-[#18251B]">The next useful observation could be yours.</h2>
            <p className="mt-7 max-w-xl text-sm leading-7 text-[#46533F]">Share a location-based observation for review. Officers can assess submitted information, record field findings and update report progress.</p>
            <div className="mt-8 flex flex-wrap gap-6">
              <Link to="/report" className="inline-flex items-center gap-3 bg-[#1D2A20] px-5 py-4 text-[10px] font-bold uppercase tracking-widest text-white transition hover:bg-[#344638]">Submit an observation ↗</Link>
              <ArrowLink to="/track">Track a report</ArrowLink>
            </div>
          </div>
          <div className="grid grid-cols-2 border-l border-[#1D2A20]/20">
            <div className="px-5 py-3 sm:px-8">
              <IconFileDoc size={25} />
              <h3 style={heading} className="mt-5 text-2xl uppercase">For citizens</h3>
              <p className="mt-2 text-xs leading-6 text-[#46533F]">Submit observations and follow report progress.</p>
              <Link to="/report" className="mt-5 inline-block text-[10px] font-bold uppercase tracking-widest">Report an issue →</Link>
            </div>
            <div className="border-l border-[#1D2A20]/20 px-5 py-3 sm:px-8">
              <IconGovPillar size={25} />
              <h3 style={heading} className="mt-5 text-2xl uppercase">For officers</h3>
              <p className="mt-2 text-xs leading-6 text-[#46533F]">Review submissions and manage verification.</p>
              <Link to="/officer" className="mt-5 inline-block text-[10px] font-bold uppercase tracking-widest">Officer portal →</Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#202B22] text-[#F8F8F2]">
        <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-9 lg:px-16">
          <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
            <div>
              <Brand />
              <p className="mt-5 max-w-sm text-xs leading-6 text-white/55">Environmental observation for a more informed understanding of our changing land.</p>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-3 text-[10px] font-semibold uppercase tracking-widest text-white/65">
              <Link to="/map" className="hover:text-white">Explore map</Link>
              <Link to="/report" className="hover:text-white">Report</Link>
              <Link to="/track" className="hover:text-white">Track</Link>
              <Link to="/officer" className="hover:text-white">Officer portal</Link>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p style={mono} className="text-[8px] uppercase tracking-wider text-white/40">© {new Date().getFullYear()} BhuRakshak · Environmental observation platform</p>
            <p style={mono} className="text-[8px] uppercase tracking-wider text-white/40">Demonstration interface · Verify data before official use</p>
          </div>
          <div className="mt-5"><Disclaimer /></div>
        </div>
      </footer>
    </main>
  );
}
