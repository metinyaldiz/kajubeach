import { createFileRoute } from "@tanstack/react-router";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { TideWave } from "@/components/TideWave";
import ambianceImg from "@/assets/ambiance.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Moonsbeach — Where the Tide Meets the Table" },
      {
        name: "description",
        content:
          "Beachside Italian restaurant in the open air. Fresh pasta, catch-of-the-day fish, stone-baked pizza and craft beer platters served where the waves almost reach your feet.",
      },
      { property: "og:title", content: "Moonsbeach — Where the Tide Meets the Table" },
      {
        property: "og:description",
        content: "Fresh pasta, fish, pizza and craft beer by the shore.",
      },
    ],
  }),
  component: MoonsbeachPage,
});

/* ------------------------------ data ------------------------------ */

type Dish = { name: string; desc: string; price: string; emoji: string };
type Category = { id: string; label: string; emoji: string; items: Dish[] };

const MENU: Category[] = [
  {
    id: "pasta",
    label: "Pasta",
    emoji: "🍝",
    items: [
      { name: "Linguine al Frutti di Mare", desc: "Seafood linguine, white wine, parsley.", price: "€22", emoji: "🦐" },
      { name: "Tagliatelle al Granchio", desc: "Crab, lemon butter, chili crumbs.", price: "€24", emoji: "🦀" },
      { name: "Penne all'Arrabbiata", desc: "Slow tomato, garlic, fresh chili.", price: "€16", emoji: "🌶️" },
      { name: "Spaghetti Vongole", desc: "Clams, white wine, golden breadcrumb.", price: "€21", emoji: "🐚" },
      { name: "Trofie al Pesto", desc: "Basil, pine nut, Ligurian olive oil.", price: "€18", emoji: "🌿" },
    ],
  },
  {
    id: "fish",
    label: "Fish & Seafood",
    emoji: "🐟",
    items: [
      { name: "Grilled Sea Bass", desc: "Whole fish, herb oil, charred lemon.", price: "€28", emoji: "🐟" },
      { name: "Calamari Fritti", desc: "Crisp squid rings, aïoli, sea salt.", price: "€15", emoji: "🦑" },
      { name: "Octopus & Potatoes", desc: "Slow-cooked, roasted, smoked paprika.", price: "€26", emoji: "🐙" },
      { name: "Prawn Skewers", desc: "Lemon, chili, charcoal-grilled.", price: "€23", emoji: "🍤" },
      { name: "Catch of the Day", desc: "Whatever the morning boats bring in.", price: "MP", emoji: "🎣" },
    ],
  },
  {
    id: "beer",
    label: "Beer Platters",
    emoji: "🍺",
    items: [
      { name: "Classic Platter", desc: "Four craft beers, olives, almonds, focaccia.", price: "€28", emoji: "🍺" },
      { name: "Seaside Platter", desc: "Six craft beers, fish bites, fries, dips.", price: "€42", emoji: "🍻" },
      { name: "Sunset Flight", desc: "Three coastal lagers paired with bruschette.", price: "€18", emoji: "🌅" },
    ],
  },
  {
    id: "pizza",
    label: "Pizza",
    emoji: "🍕",
    items: [
      { name: "Margherita", desc: "San Marzano, fior di latte, basil.", price: "€13", emoji: "🍅" },
      { name: "Pizza ai Frutti di Mare", desc: "Squid, prawns, mussels, garlic.", price: "€19", emoji: "🦞" },
      { name: "Diavola", desc: "Spicy salami, smoked mozzarella.", price: "€16", emoji: "🌶️" },
      { name: "Pizza Bianca con Rucola", desc: "White base, parmigiano, rocket.", price: "€15", emoji: "🌱" },
    ],
  },
];

const FEATURES = [
  { icon: "🌊", label: "Beachfront Seating" },
  { icon: "🐟", label: "Daily Fresh Catch" },
  { icon: "🍋", label: "Homemade Pasta" },
  { icon: "🍺", label: "Craft Beer Selection" },
];

/* ----------------------------- helpers ---------------------------- */

const fadeUp: any = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: i * 0.08 },
  }),
};

/* ------------------------------ page ------------------------------ */

function MoonsbeachPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <Navbar />
      <Hero />
      <Menu />
      <About />
      <Features />
      <Reservations />
      <Footer />
    </div>
  );
}

/* ----------------------------- navbar ----------------------------- */

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "#menu", label: "Menu" },
    { href: "#about", label: "About" },
    { href: "#reservations", label: "Reservations" },
    { href: "#contact", label: "Contact" },
  ];

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: "easeOut", delay: 0.2 }}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-background/55 backdrop-blur-xl border-b border-white/30 shadow-[0_4px_30px_-12px_rgba(26,46,59,0.15)]"
          : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="#top" className="flex items-center gap-2 group">
          <WaveGlyph className={scrolled ? "text-navy" : "text-background"} />
          <span
            className={`font-display italic text-2xl tracking-tight transition-colors ${
              scrolled ? "text-navy" : "text-background"
            }`}
          >
            Moonsbeach
          </span>
        </a>

        <ul className="hidden items-center gap-9 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className={`text-sm tracking-wide transition-colors hover:text-coral ${
                  scrolled ? "text-foreground/80" : "text-background/90"
                }`}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <a
            href="#reservations"
            className="hidden rounded-full bg-coral px-5 py-2.5 text-sm font-medium text-coral-foreground shadow-card transition-all hover:bg-coral/90 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:inline-flex"
          >
            Reserve a Table
          </a>
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setOpen((o) => !o)}
            className={`grid h-10 w-10 place-items-center rounded-full border md:hidden ${
              scrolled ? "border-foreground/20 text-foreground" : "border-background/40 text-background"
            }`}
          >
            <span className="text-xl leading-none">{open ? "×" : "≡"}</span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden mx-5 mb-3 rounded-2xl bg-background/90 backdrop-blur-xl border border-border p-5 shadow-card"
          >
            <ul className="flex flex-col gap-4">
              {links.map((l) => (
                <li key={l.href}>
                  <a
                    onClick={() => setOpen(false)}
                    href={l.href}
                    className="block text-foreground/85 text-base"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  onClick={() => setOpen(false)}
                  href="#reservations"
                  className="mt-1 inline-block rounded-full bg-coral px-5 py-2.5 text-sm font-medium text-coral-foreground"
                >
                  Reserve a Table
                </a>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

function WaveGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 16" className={`h-4 w-7 ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M1 10 C 5 2, 11 2, 15 10 S 25 18, 31 10" />
    </svg>
  );
}

/* ------------------------------ hero ------------------------------ */

function Hero() {
  return (
    <section id="top" className="relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-navy text-background">
      {/* layered ocean background */}
      <div className="absolute inset-0">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 80% at 50% 110%, color-mix(in oklab, var(--seaglass) 35%, var(--navy)) 0%, var(--navy) 55%, #0d1a23 100%)",
          }}
        />
        {/* moon glow */}
        <div
          className="absolute left-1/2 top-[18%] h-[260px] w-[260px] -translate-x-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, color-mix(in oklab, var(--sand) 40%, transparent) 0%, transparent 65%)",
            filter: "blur(8px)",
          }}
        />
        {/* CSS animated waves */}
        <OceanWaves />
        {/* dark gradient overlay for legibility */}
        <div className="absolute inset-0 bg-gradient-to-b from-navy/40 via-transparent to-navy/70" />
      </div>

      <div className="relative z-10 mx-auto flex h-full max-w-5xl flex-col items-center justify-center px-6 text-center">
        <motion.span
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="eyebrow text-sand"
          style={{ color: "var(--sand)" }}
        >
          Est. on the Shore
        </motion.span>
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.45 }}
          className="mt-5 font-display italic text-[clamp(2.75rem,7vw,5.5rem)] leading-[1.02] tracking-tight text-background"
        >
          Where the Tide<br />Meets the Table
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.85 }}
          className="mt-6 max-w-xl text-base sm:text-lg text-background/80 leading-relaxed"
        >
          Fresh pasta, catch-of-the-day fish, stone-baked pizza, and ice-cold beers —
          served where the waves almost reach your feet.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.1 }}
          className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:gap-4"
        >
          <a
            href="#menu"
            className="inline-flex items-center justify-center rounded-full bg-coral px-7 py-3.5 text-sm font-medium text-coral-foreground shadow-card transition-all hover:bg-coral/90 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            Explore Menu
          </a>
          <a
            href="#reservations"
            className="inline-flex items-center justify-center rounded-full border border-background/60 px-7 py-3.5 text-sm font-medium text-background transition-colors hover:bg-background/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-background"
          >
            Make a Reservation
          </a>
        </motion.div>
      </div>

      {/* scroll indicator */}
      <motion.a
        href="#menu"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 1 }}
        className="absolute bottom-24 left-1/2 z-10 -translate-x-1/2 text-background/70 hover:text-background"
        aria-label="Scroll to explore"
      >
        <div className="flex flex-col items-center gap-2">
          <span className="eyebrow text-background/70" style={{ color: "inherit" }}>Scroll</span>
          <svg
            width="18"
            height="22"
            viewBox="0 0 18 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            style={{ animation: "scroll-bounce 1.8s ease-in-out infinite" }}
          >
            <path d="M2 8 L9 16 L16 8" />
          </svg>
        </div>
      </motion.a>

      {/* tide line divider */}
      <div className="absolute inset-x-0 bottom-0 z-10">
        <TideWave />
      </div>
    </section>
  );
}

function OceanWaves() {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[55%]">
      {[
        { c: "var(--seaglass)", o: 0.18, h: 180, d: 18, off: 0 },
        { c: "var(--seaglass)", o: 0.28, h: 150, d: 26, off: 30 },
        { c: "#0d1a23", o: 0.55, h: 130, d: 34, off: 60 },
      ].map((w, i) => (
        <svg
          key={i}
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="absolute inset-x-0 block w-[220%]"
          style={{
            bottom: `${w.off}px`,
            height: `${w.h}px`,
            color: w.c,
            opacity: w.o,
            animation: `tide-drift ${w.d}s linear infinite`,
          }}
        >
          <path
            fill="currentColor"
            d="M0,100 C200,160 400,40 720,100 C1040,160 1240,40 1440,100 L1440,200 L0,200 Z"
          />
        </svg>
      ))}
    </div>
  );
}

/* ------------------------------ menu ------------------------------ */

function Menu() {
  const [active, setActive] = useState<string>(MENU[0].id);
  const cat = MENU.find((c) => c.id === active)!;

  return (
    <section id="menu" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          className="mx-auto max-w-2xl text-center"
        >
          <span className="eyebrow">Our Menu</span>
          <h2 className="mt-4 font-display text-4xl sm:text-5xl tracking-tight text-navy">
            What We <em className="italic">Serve</em>
          </h2>
          <p className="mt-4 text-foreground/70">
            Mediterranean cooking, simply done. Built around what comes off the boats and out of the wood-fired oven.
          </p>
        </motion.div>

        {/* tabs */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {MENU.map((c) => {
            const isActive = c.id === active;
            return (
              <button
                key={c.id}
                onClick={() => setActive(c.id)}
                className={`group relative inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                  isActive
                    ? "border-navy bg-navy text-background"
                    : "border-border bg-card text-foreground/80 hover:border-navy/40 hover:text-navy"
                }`}
              >
                <span className="text-base leading-none">{c.emoji}</span>
                {c.label}
              </button>
            );
          })}
        </div>

        {/* grid */}
        <motion.div
          key={active}
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.07 } } }}
          className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {cat.items.map((d, i) => (
            <motion.article
              key={d.name}
              custom={i}
              variants={fadeUp}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-2xl">{d.emoji}</span>
                  <h3 className="relative mt-3 inline-block font-display text-xl text-navy">
                    {d.name}
                    <span className="pointer-events-none absolute -bottom-1 left-0 h-[2px] w-full origin-left scale-x-0 bg-coral transition-transform duration-500 group-hover:scale-x-100" />
                  </h3>
                  <p className="mt-2 text-sm text-foreground/65 leading-relaxed">{d.desc}</p>
                </div>
                <div className="shrink-0 font-mono text-sm text-coral">{d.price}</div>
              </div>
            </motion.article>
          ))}
        </motion.div>
      </div>

      <div className="mt-20">
        <TideWave />
      </div>
    </section>
  );
}

/* ------------------------------ about ----------------------------- */

function About() {
  return (
    <section id="about" className="relative py-24 sm:py-32 bg-[color-mix(in_oklab,var(--sand)_22%,var(--background))]">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:items-center">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="lg:col-span-6"
        >
          <div className="overflow-hidden rounded-3xl shadow-card">
            <img
              src={ambianceImg}
              alt="Wooden tables on sand at golden hour with lantern light reflecting on the sea"
              width={1280}
              height={1600}
              loading="lazy"
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="lg:col-span-6"
        >
          <span className="eyebrow">Our Story</span>
          <h2 className="mt-4 font-display italic text-4xl sm:text-5xl tracking-tight text-navy">
            A table by the sea
          </h2>
          <p className="mt-6 text-foreground/75 leading-relaxed">
            Moonsbeach was born from long evenings on the Mediterranean coast — bare feet in
            warm sand, salt on the wind, and a kitchen built around whatever the morning's
            boats brought in. We cook the way we eat at home: simply, slowly, with our
            hands, and with the sea always in sight.
          </p>
          <blockquote className="mt-10 border-l-2 border-coral pl-6 font-display italic text-2xl sm:text-3xl leading-snug text-navy">
            "The ocean is our pantry.<br />The shore is our dining room."
          </blockquote>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------------- features ---------------------------- */

function Features() {
  return (
    <section className="relative py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.ul
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          variants={{ show: { transition: { staggerChildren: 0.1 } } }}
          className="grid grid-cols-2 gap-y-10 md:grid-cols-4 md:divide-x md:divide-sand"
        >
          {FEATURES.map((f, i) => (
            <motion.li
              key={f.label}
              custom={i}
              variants={fadeUp}
              className="flex flex-col items-center gap-3 px-4 text-center"
            >
              <span className="text-3xl" style={{ animation: "wave-bob 4s ease-in-out infinite", animationDelay: `${i * 0.3}s` }}>
                {f.icon}
              </span>
              <span className="font-display text-lg text-navy">{f.label}</span>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

/* -------------------------- reservations -------------------------- */

function Reservations() {
  const [state, setState] = useState({ name: "", email: "", date: "", time: "", guests: "2" });
  const [sent, setSent] = useState(false);

  const update = (k: keyof typeof state) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setState((s) => ({ ...s, [k]: e.target.value }));

  const valid = state.name && state.email && state.date && state.time;

  const submit = () => {
    if (!valid) return;
    setSent(true);
  };

  const field =
    "w-full rounded-xl border border-background/20 bg-background/5 px-4 py-3 text-background placeholder:text-background/40 backdrop-blur-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-coral";

  return (
    <section id="reservations" className="relative bg-navy text-background">
      <div className="absolute inset-x-0 top-0 rotate-180 text-[color-mix(in_oklab,var(--sand)_22%,var(--background))]">
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="block h-[60px] w-full">
          <path fill="currentColor" d="M0,30 C240,60 480,0 720,30 C960,60 1200,0 1440,30 L1440,60 L0,60 Z" />
        </svg>
      </div>

      <div className="mx-auto max-w-4xl px-5 py-28 sm:px-8 sm:py-32">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="text-center"
        >
          <span className="eyebrow" style={{ color: "var(--sand)" }}>Reservations</span>
          <h2 className="mt-4 font-display text-4xl sm:text-5xl text-background">
            Join Us for an <em className="italic">Evening</em>
          </h2>
          <p className="mt-4 text-background/70">
            Reserve your table and let the evening take care of itself.
          </p>
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="mt-12 grid gap-4 sm:grid-cols-2"
        >
          <label className="sm:col-span-2">
            <span className="mb-2 block text-sm text-background/70">Name</span>
            <input className={field} type="text" value={state.name} onChange={update("name")} placeholder="Your name" />
          </label>
          <label className="sm:col-span-2">
            <span className="mb-2 block text-sm text-background/70">Email</span>
            <input className={field} type="email" value={state.email} onChange={update("email")} placeholder="you@example.com" />
          </label>
          <label>
            <span className="mb-2 block text-sm text-background/70">Date</span>
            <input className={field} type="date" value={state.date} onChange={update("date")} />
          </label>
          <label>
            <span className="mb-2 block text-sm text-background/70">Time</span>
            <input className={field} type="time" value={state.time} onChange={update("time")} />
          </label>
          <label className="sm:col-span-2">
            <span className="mb-2 block text-sm text-background/70">Guests</span>
            <select className={field} value={state.guests} onChange={update("guests")}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n} className="text-foreground">
                  {n} {n === 1 ? "guest" : "guests"}
                </option>
              ))}
            </select>
          </label>

          <div className="sm:col-span-2 mt-2">
            <button
              type="button"
              onClick={submit}
              disabled={!valid || sent}
              className="w-full rounded-full bg-coral px-7 py-4 text-sm font-medium text-coral-foreground shadow-card transition-all hover:bg-coral/90 hover:shadow-card-hover disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
            >
              {sent ? "Request Sent — see you soon" : "Request Reservation"}
            </button>
            <p className="mt-3 text-center text-xs text-background/50">
              We'll confirm by email within a few hours.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ----------------------------- footer ----------------------------- */

function Footer() {
  const { scrollYProgress } = useScroll();
  const driftX = useTransform(scrollYProgress, [0, 1], [0, -40]);

  return (
    <footer id="contact" className="relative bg-navy text-background">
      <motion.div style={{ x: driftX }} className="absolute inset-x-0 -top-px text-sand/60">
        <svg viewBox="0 0 1440 70" preserveAspectRatio="none" className="block h-[70px] w-[140%]">
          <path fill="currentColor" d="M0,40 C240,70 480,10 720,40 C960,70 1200,10 1440,40 L1440,70 L0,70 Z" />
        </svg>
      </motion.div>

      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <WaveGlyph className="text-sand" />
              <span className="font-display italic text-2xl">Moonsbeach</span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-background/70 italic font-display">
              Where the tide meets the table.
            </p>
          </div>

          <div>
            <span className="eyebrow" style={{ color: "var(--sand)" }}>Visit</span>
            <ul className="mt-4 space-y-2 text-sm text-background/80">
              <li>Open daily 12:00 – 23:00</li>
              <li>info@moonsbeach.com</li>
              <li>+39 333 000 0000</li>
            </ul>
          </div>

          <div>
            <span className="eyebrow" style={{ color: "var(--sand)" }}>Navigate</span>
            <ul className="mt-4 grid grid-cols-2 gap-2 text-sm text-background/80">
              <li><a href="#menu" className="hover:text-coral">Menu</a></li>
              <li><a href="#about" className="hover:text-coral">About</a></li>
              <li><a href="#reservations" className="hover:text-coral">Reservations</a></li>
              <li><a href="#contact" className="hover:text-coral">Contact</a></li>
            </ul>
            <div className="mt-6 flex gap-3">
              <SocialIcon label="Instagram" href="#">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
                </svg>
              </SocialIcon>
              <SocialIcon label="TripAdvisor" href="#">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4">
                  <circle cx="7.5" cy="13" r="3" />
                  <circle cx="16.5" cy="13" r="3" />
                  <path d="M4 9 C8 6 16 6 20 9" />
                </svg>
              </SocialIcon>
            </div>
          </div>
        </div>

        <div className="mt-14 border-t border-background/10 pt-6 text-xs text-background/50 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} Moonsbeach. All rights reserved.</span>
          <span className="font-mono uppercase tracking-widest">By the shore</span>
        </div>
      </div>
    </footer>
  );
}

function SocialIcon({ children, href, label }: { children: React.ReactNode; href: string; label: string }) {
  return (
    <a
      href={href}
      aria-label={label}
      className="grid h-9 w-9 place-items-center rounded-full border border-background/30 text-background/80 transition-colors hover:border-coral hover:text-coral"
    >
      {children}
    </a>
  );
}
