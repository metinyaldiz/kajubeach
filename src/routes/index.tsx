import { createFileRoute } from "@tanstack/react-router";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { TideWave } from "@/components/TideWave";
import ambianceImg from "@/assets/ambiance.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Moonsbeach — Dalgaların Sofrayla Buluştuğu Yer" },
      {
        name: "description",
        content:
          "Sahil kenarında açık hava restoranı. Özel köfteler, burgerlar, el yapımı makarna ve taş fırın pizza; dalgaların ayağınıza kadar geldiği bir sofrada.",
      },
      { property: "og:title", content: "Moonsbeach — Dalgaların Sofrayla Buluştuğu Yer" },
      {
        property: "og:description",
        content: "Köfte, burger, makarna, pizza ve Türk şarapları sahilin tam kenarında.",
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
    id: "sicak-icecek",
    label: "Sıcak İçecekler",
    emoji: "☕",
    items: [
      { name: "Çay", desc: "Geleneksel demleme, ince belli bardakta.", price: "₺—", emoji: "🍵" },
      { name: "Türk Kahvesi", desc: "Köpüklü, lokum eşliğinde.", price: "₺—", emoji: "☕" },
      { name: "Nescafe Original", desc: "Klasik kahve keyfi.", price: "₺—", emoji: "☕" },
      { name: "Nescafe Sütlü", desc: "Sütün yumuşaklığıyla.", price: "₺—", emoji: "🥛" },
    ],
  },
  {
    id: "burger",
    label: "Burgerlar",
    emoji: "🍔",
    items: [
      { name: "Hamburger", desc: "Klasik lezzet, taze malzemeler.", price: "₺—", emoji: "🍔" },
      { name: "Cheeseburger", desc: "Erimiş kaşar peyniriyle.", price: "₺—", emoji: "🧀" },
      { name: "Mushroom Burger", desc: "Kremalı mantar soslu.", price: "₺—", emoji: "🍄" },
      { name: "Karamelize Soğan", desc: "Tatlı-soğan hazzı.", price: "₺—", emoji: "🧅" },
      { name: "Koyu Special Burger", desc: "Mozzarella ve özel sos.", price: "₺—", emoji: "🌟" },
      { name: "Chili Burger", desc: "Baharatlı, ateşli lezzet.", price: "₺—", emoji: "🌶️" },
    ],
  },
  {
    id: "kofte",
    label: "Köfteler",
    emoji: "🥩",
    items: [
      { name: "Kıytık Köfte", desc: "Şiş köfte, yoğurt, sos; güveçte servis.", price: "₺—", emoji: "🍢" },
      { name: "Izgara Köfte", desc: "Standart; biber, domates, patates eşliğinde.", price: "₺—", emoji: "🥩" },
      { name: "Kaşarlı Köfte", desc: "Standart; biber, domates, patates tabak.", price: "₺—", emoji: "🧀" },
      { name: "Koyu Special", desc: "Beğendili, güveçte, kibrit.", price: "₺—", emoji: "🌟" },
      { name: "Rodop", desc: "Standart patates eşliğinde.", price: "₺—", emoji: "🥔" },
      { name: "Enginarlı Köfte", desc: "Kaşarlı yerine taze enginar.", price: "₺—", emoji: "🍃" },
    ],
  },
  {
    id: "tavuk",
    label: "Tavuk Yemekleri",
    emoji: "🍗",
    items: [
      { name: "Tavuk Şiş", desc: "Marine edilmiş, ızgarada.", price: "₺—", emoji: "🍢" },
      { name: "Tavuk Pirzola", desc: "Kemikli, sulu, közlenmiş.", price: "₺—", emoji: "🍗" },
      { name: "Tavuk Kanat", desc: "Baharatlı, çıtır kanatlar.", price: "₺—", emoji: "🍖" },
      { name: "Şnitzel", desc: "Pane çıtır, limon ve patates.", price: "₺—", emoji: "🍴" },
      { name: "Köri Soslu", desc: "Kremalı köri sosuyla.", price: "₺—", emoji: "🥘" },
      { name: "Kekikli Tavuk", desc: "Taze kekik, zeytinyağı, köz.", price: "₺—", emoji: "🌿" },
      { name: "Acı Soslu", desc: "Baharat sevenlere.", price: "₺—", emoji: "🌶️" },
      { name: "Koyu Special Tavuk", desc: "Kremalı mantar soslu.", price: "₺—", emoji: "🌟" },
    ],
  },
  {
    id: "makarna",
    label: "Makarnalar & Mantı",
    emoji: "🍝",
    items: [
      { name: "Tai Tagliatelle Bolonez", desc: "Klasik Bolonez sos, taze tagliatelle.", price: "₺—", emoji: "🍝" },
      { name: "Fettucini Alfredo", desc: "Kremalı Parmesan sos.", price: "₺—", emoji: "🍜" },
      { name: "Spagetti Pomodoro", desc: "Taze domates, sarımsak, fesleğen.", price: "₺—", emoji: "🍅" },
      { name: "Penne Arabiata", desc: "Acılı domates sos, sarımsak.", price: "₺—", emoji: "🌶️" },
      { name: "Pipette Kremalı Mantar", desc: "Krema ve orman mantarı.", price: "₺—", emoji: "🍄" },
      { name: "Lazanya", desc: "Kat kat lezzet, fırından.", price: "₺—", emoji: "🧀" },
      { name: "Ev Mantısı", desc: "El açması, yoğurt, tereyağında sumak.", price: "₺—", emoji: "🥟" },
    ],
  },
  {
    id: "pizza",
    label: "Pizzalar",
    emoji: "🍕",
    items: [
      { name: "Karışık Pizza", desc: "Sucuk, pastırma, mantar, zeytin, biber, mozzarella.", price: "₺—", emoji: "🍕" },
      { name: "Sucuklu Pizza", desc: "Bol sucuk, mozzarella, domates sos.", price: "₺—", emoji: "🌭" },
      { name: "Margarita", desc: "Domates sos, mozzarella, taze fesleğen.", price: "₺—", emoji: "🍅" },
      { name: "Mantarlı Pizza", desc: "Orman mantarı, kaşar, krema.", price: "₺—", emoji: "🍄" },
      { name: "Ton Balıklı Pizza", desc: "Ton balığı, mısır, kırmızı soğan.", price: "₺—", emoji: "🐟" },
      { name: "Tavuklu Pizza", desc: "Izgara tavuk, mantar, biber.", price: "₺—", emoji: "🍗" },
    ],
  },
  {
    id: "gozleme",
    label: "Gözemeler",
    emoji: "🫓",
    items: [
      { name: "Peynirli Gözleme", desc: "Taze peynir, yufka, kızartma.", price: "₺—", emoji: "🧀" },
      { name: "Kaşarlı Gözleme", desc: "Erimiş kaşar, çıtır yufka.", price: "₺—", emoji: "🧀" },
      { name: "Patatesli Gözleme", desc: "Baharatlı patates dolgu.", price: "₺—", emoji: "🥔" },
      { name: "Otlu Peynirli Gözleme", desc: "Taze otlar, peynir karışımı.", price: "₺—", emoji: "🌿" },
    ],
  },
  {
    id: "tost",
    label: "Tostlar",
    emoji: "🥪",
    items: [
      { name: "Kaşarlı Tost", desc: "Bol kaşar, çıtır ekmek.", price: "₺—", emoji: "🧀" },
      { name: "Karışık Tost", desc: "Kaşar, sucuk, domates.", price: "₺—", emoji: "🥪" },
      { name: "Sucuklu Tost", desc: "Sucuk ve kaşar uyumu.", price: "₺—", emoji: "🌭" },
    ],
  },
  {
    id: "salata",
    label: "Salatalar",
    emoji: "🥗",
    items: [
      { name: "Mevsim Salatası", desc: "Taze sebzeler, zeytinyağı, nar ekşisi.", price: "₺—", emoji: "🥬" },
      { name: "Roka Salatası", desc: "Roka, cherry domates, Parmesan.", price: "₺—", emoji: "🍃" },
      { name: "İstanbul Salatası", desc: "Klasik İstanbul lezzeti.", price: "₺—", emoji: "🏙️" },
      { name: "Kinoa Salata", desc: "Kinoa, avokado, taze sebzeler.", price: "₺—", emoji: "🥑" },
      { name: "Beluga", desc: "Siyah mercimek, ezine peyniri.", price: "₺—", emoji: "🖤" },
      { name: "Sezar Salata", desc: "Marul, çıtır tavuk, Sezar sos.", price: "₺—", emoji: "🥗" },
      { name: "Çıtır Tavuklu Salata", desc: "Pane tavuk, sebze karışımı.", price: "₺—", emoji: "🍗" },
    ],
  },
  {
    id: "snacks",
    label: "Snacks / Aperitifler",
    emoji: "🍟",
    items: [
      { name: "Patates Kızartması", desc: "Altın sarısı, çıtır.", price: "₺—", emoji: "🍟" },
      { name: "Duble Patates", desc: "Çift porsiyon, çıtır keyif.", price: "₺—", emoji: "🍟" },
      { name: "Patates Kroket", desc: "İçi yumuşak, dışı çıtır.", price: "₺—", emoji: "🥔" },
      { name: "Bira Tabağı", desc: "Atıştırmalık çeşitleri, soslar.", price: "₺—", emoji: "🍺" },
      { name: "Çıtır Tavuk", desc: "Pane tavuk parçaları, sos.", price: "₺—", emoji: "🍗" },
      { name: "Çıtır Mantı", desc: "Kızarmış mantı, sarımsaklı yoğurt.", price: "₺—", emoji: "🥟" },
      { name: "Sigara Böreği", desc: "Peynirli, çıtır yufka.", price: "₺—", emoji: "🚬" },
      { name: "Paçanga Böreği", desc: "Pastırmalı, kaşarlı.", price: "₺—", emoji: "🌶️" },
      { name: "Kalamar", desc: "Çıtır kalamar, tarator.", price: "₺—", emoji: "🦑" },
      { name: "Karides", desc: "Izgara veya tava, baharatlı.", price: "₺—", emoji: "🍤" },
      { name: "Ciğer", desc: "Arnavut ciğeri, soğan sumak.", price: "₺—", emoji: "🥩" },
    ],
  },
  {
    id: "soguk-icecek",
    label: "Soğuk İçecekler",
    emoji: "🥤",
    items: [
      { name: "Fanta", desc: "Kutu.", price: "₺—", emoji: "🟠" },
      { name: "Sprite", desc: "Kutu.", price: "₺—", emoji: "🟢" },
      { name: "Coca-Cola Orijinal", desc: "Kırmızı kutu.", price: "₺—", emoji: "🔴" },
      { name: "Coca-Cola Zero Sugar", desc: "Siyah kutu.", price: "₺—", emoji: "⚫" },
      { name: "Fuse Tea Şeftali", desc: "Kutu.", price: "₺—", emoji: "🍑" },
      { name: "Fuse Tea Limon", desc: "Kutu.", price: "₺—", emoji: "🍋" },
      { name: "Fuse Tea Karpuz & Muz", desc: "Kutu.", price: "₺—", emoji: "🍉" },
      { name: "Fuse Tea Kavun & Çilek", desc: "Kutu.", price: "₺—", emoji: "🍈" },
      { name: "Fuse Tea Mango & Ananas", desc: "Kutu.", price: "₺—", emoji: "🥭" },
      { name: "Cappy Karışık", desc: "Kutu meyve suyu.", price: "₺—", emoji: "🧃" },
      { name: "Damla Minera Sade", desc: "Yeşil şişe, maden suyu.", price: "₺—", emoji: "💧" },
      { name: "Damla Minera Limonlu", desc: "Yeşil şişe, maden suyu.", price: "₺—", emoji: "🍋" },
      { name: "Mis Ayran", desc: "Şişe ve bardak.", price: "₺—", emoji: "🥛" },
      { name: "Doğanay Şalgam", desc: "Küçük şişe.", price: "₺—", emoji: "🟣" },
      { name: "Damla Su", desc: "Küçük ve büyük pet şişe.", price: "₺—", emoji: "💧" },
    ],
  },
  {
    id: "sarap-raki",
    label: "Şaraplar & Rakılar",
    emoji: "🍷",
    items: [
      { name: "Sava Classic 2025 Shiraz", desc: "Öküzgözü, Güney Denizli; kırmızı, sek.", price: "₺—", emoji: "🍷" },
      { name: "Sava Classic 2024 Kalecik", desc: "Kalecik Karası & Öküzgözü; roze, sek.", price: "₺—", emoji: "🌹" },
      { name: "Sava Beyaz Şarap", desc: "Sultaniye karışımı; beyaz, sek.", price: "₺—", emoji: "🥂" },
      { name: "Cielo Merlot", desc: "Yumuşak içim, kırmızı.", price: "₺—", emoji: "🍷" },
      { name: "Smyrna", desc: "Ege bağlarından; beyaz.", price: "₺—", emoji: "🥂" },
      { name: "Beylerbeyi Göbek Rakısı", desc: "Klasik ve hasır kaplamalı şişe.", price: "₺—", emoji: "🥃" },
      { name: "Tekirdağ Rakısı Altın Seri", desc: "Altın seri, yumuşak içim.", price: "₺—", emoji: "🥃" },
    ],
  },
];

const FEATURES = [
  { icon: "🌊", label: "Sahil Manzaralı Oturma" },
  { icon: "🥩", label: "Köfte & Burger Uzmanlığı" },
  { icon: "🍕", label: "Taş Fırın Pizza" },
  { icon: "🍷", label: "Türk Şarapları & Rakı" },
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
      <Gallery />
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
    { href: "#menu", label: "Menü" },
    { href: "#gallery", label: "Galeri" },
    { href: "#about", label: "Hakkımızda" },
    { href: "#reservations", label: "Rezervasyon" },
    { href: "#contact", label: "İletişim" },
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
            Masa Ayırt
          </a>
          <button
            type="button"
            aria-label="Menüyü aç/kapat"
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
                  Masa Ayırt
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
      <div className="absolute inset-0">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 80% at 50% 110%, color-mix(in oklab, var(--seaglass) 35%, var(--navy)) 0%, var(--navy) 55%, #0d1a23 100%)",
          }}
        />
        <div
          className="absolute left-1/2 top-[18%] h-[260px] w-[260px] -translate-x-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, color-mix(in oklab, var(--sand) 40%, transparent) 0%, transparent 65%)",
            filter: "blur(8px)",
          }}
        />
        <OceanWaves />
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
          Sahilin Tam Kenarında
        </motion.span>
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.45 }}
          className="mt-5 font-display italic text-[clamp(2.75rem,7vw,5.5rem)] leading-[1.02] tracking-tight text-background"
        >
          Dalgaların<br />Sofrayla Buluştuğu Yer
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.85 }}
          className="mt-6 max-w-xl text-base sm:text-lg text-background/80 leading-relaxed"
        >
          Özel köfteler, taze burgerlar, el yapımı makarna ve taş fırın pizzalar —
          dalgaların ayaklarınıza kadar geldiği bir sofrada.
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
            Menüyü Keşfet
          </a>
          <a
            href="#reservations"
            className="inline-flex items-center justify-center rounded-full border border-background/60 px-7 py-3.5 text-sm font-medium text-background transition-colors hover:bg-background/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-background"
          >
            Rezervasyon Yap
          </a>
        </motion.div>
      </div>

      <motion.a
        href="#menu"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 1 }}
        className="absolute bottom-24 left-1/2 z-10 -translate-x-1/2 text-background/70 hover:text-background"
        aria-label="Aşağı kaydır"
      >
        <div className="flex flex-col items-center gap-2">
          <span className="eyebrow text-background/70" style={{ color: "inherit" }}>Kaydır</span>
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
          <span className="eyebrow">Menümüz</span>
          <h2 className="mt-4 font-display text-4xl sm:text-5xl tracking-tight text-navy">
            Sofrada <em className="italic">Ne Var?</em>
          </h2>
          <p className="mt-4 text-foreground/70">
            Akdeniz ve Türk mutfağı; sade, sabırlı, el emeği. Sabah teknelerinden gelenle ve odun fırınından çıkanla kurulan bir sofra.
          </p>
        </motion.div>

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
              alt="Gün batımında kumsalda ahşap masalar, denize vuran fener ışığı"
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
          <span className="eyebrow">Hikâyemiz</span>
          <h2 className="mt-4 font-display italic text-4xl sm:text-5xl tracking-tight text-navy">
            Denizin kıyısında bir sofra
          </h2>
          <p className="mt-6 text-foreground/75 leading-relaxed">
            Moonsbeach, Akdeniz kıyılarında geçirilen uzun akşamlardan doğdu — sıcak kumda
            çıplak ayak, rüzgârda tuz tadı ve sabah teknelerinin getirdiğiyle kurulan
            bir mutfak. Evde nasıl yiyorsak öyle pişiriyoruz: sade, sabırlı, ellerimizle
            ve gözümüz hep denizde.
          </p>
          <blockquote className="mt-10 border-l-2 border-coral pl-6 font-display italic text-2xl sm:text-3xl leading-snug text-navy">
            "Deniz bizim kilerimiz.<br />Sahil ise yemek odamız."
          </blockquote>
        </motion.div>
      </div>
    </section>
  );
}

/* ----------------------------- gallery ---------------------------- */

const GALLERY: { src: string; alt: string; span?: string }[] = [
  {
    src: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=70&auto=format&fit=crop",
    alt: "Sahilde akşam yemeği, mum ışığı",
    span: "sm:col-span-2 sm:row-span-2",
  },
  {
    src: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=900&q=70&auto=format&fit=crop",
    alt: "Izgara balık ve limon",
  },
  {
    src: "https://images.unsplash.com/photo-1481931098730-318b6f776db0?w=900&q=70&auto=format&fit=crop",
    alt: "Taze el yapımı makarna",
  },
  {
    src: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=900&q=70&auto=format&fit=crop",
    alt: "Taş fırında pizza",
  },
  {
    src: "https://images.unsplash.com/photo-1502134249126-9f3755a50d78?w=900&q=70&auto=format&fit=crop",
    alt: "Buzlu rakı ve meze",
  },
  {
    src: "https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?w=1200&q=70&auto=format&fit=crop",
    alt: "Gün batımında deniz ve sahil",
    span: "sm:col-span-2",
  },
  {
    src: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=900&q=70&auto=format&fit=crop",
    alt: "Soğuk bira, sahil masası",
  },
];

function Gallery() {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? 0 : (i + 1) % GALLERY.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? 0 : (i - 1 + GALLERY.length) % GALLERY.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <section id="gallery" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          className="mx-auto max-w-2xl text-center"
        >
          <span className="eyebrow">Galeri</span>
          <h2 className="mt-4 font-display text-4xl sm:text-5xl tracking-tight text-navy">
            Sahilden <em className="italic">Kareler</em>
          </h2>
          <p className="mt-4 text-foreground/70">
            Mutfaktan tabağa, kumdan masaya — Moonsbeach'in günlük ritmi.
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.1 }}
          variants={{ show: { transition: { staggerChildren: 0.06 } } }}
          className="mt-12 grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[220px] sm:grid-cols-4 sm:gap-4"
        >
          {GALLERY.map((g, i) => (
            <motion.button
              key={g.src}
              type="button"
              onClick={() => setOpen(i)}
              custom={i}
              variants={fadeUp}
              className={`group relative overflow-hidden rounded-2xl shadow-card transition-all duration-500 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-coral ${g.span ?? ""}`}
            >
              <img
                src={g.src}
                alt={g.alt}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/55 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              <span className="pointer-events-none absolute bottom-3 left-3 right-3 text-left font-display text-sm italic text-background opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                {g.alt}
              </span>
            </motion.button>
          ))}
        </motion.div>
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/85 backdrop-blur-md p-4"
          >
            <button
              type="button"
              aria-label="Kapat"
              onClick={() => setOpen(null)}
              className="absolute top-5 right-5 grid h-11 w-11 place-items-center rounded-full bg-background/15 text-background hover:bg-background/25"
            >
              <span className="text-2xl leading-none">×</span>
            </button>
            <button
              type="button"
              aria-label="Önceki"
              onClick={(e) => { e.stopPropagation(); setOpen((i) => (i === null ? 0 : (i - 1 + GALLERY.length) % GALLERY.length)); }}
              className="absolute left-4 sm:left-8 grid h-11 w-11 place-items-center rounded-full bg-background/15 text-background hover:bg-background/25"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Sonraki"
              onClick={(e) => { e.stopPropagation(); setOpen((i) => (i === null ? 0 : (i + 1) % GALLERY.length)); }}
              className="absolute right-4 sm:right-8 grid h-11 w-11 place-items-center rounded-full bg-background/15 text-background hover:bg-background/25"
            >
              ›
            </button>
            <motion.img
              key={open}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              src={GALLERY[open].src.replace("w=900", "w=1600").replace("w=1200", "w=1800")}
              alt={GALLERY[open].alt}
              className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-card-hover"
            />
            <span className="absolute bottom-6 left-1/2 -translate-x-1/2 font-display italic text-background/85 text-sm sm:text-base">
              {GALLERY[open].alt}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-20">
        <TideWave />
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
          <span className="eyebrow" style={{ color: "var(--sand)" }}>Rezervasyon</span>
          <h2 className="mt-4 font-display text-4xl sm:text-5xl text-background">
            Bir <em className="italic">Akşam</em> Bize Katılın
          </h2>
          <p className="mt-4 text-background/70">
            Masanızı ayırtın, gerisini akşama bırakın.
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
            <span className="mb-2 block text-sm text-background/70">Ad Soyad</span>
            <input className={field} type="text" value={state.name} onChange={update("name")} placeholder="Adınız" />
          </label>
          <label className="sm:col-span-2">
            <span className="mb-2 block text-sm text-background/70">E-posta</span>
            <input className={field} type="email" value={state.email} onChange={update("email")} placeholder="ornek@eposta.com" />
          </label>
          <label>
            <span className="mb-2 block text-sm text-background/70">Tarih</span>
            <input className={field} type="date" value={state.date} onChange={update("date")} />
          </label>
          <label>
            <span className="mb-2 block text-sm text-background/70">Saat</span>
            <input className={field} type="time" value={state.time} onChange={update("time")} />
          </label>
          <label className="sm:col-span-2">
            <span className="mb-2 block text-sm text-background/70">Kişi Sayısı</span>
            <select className={field} value={state.guests} onChange={update("guests")}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n} className="text-foreground">
                  {n} kişi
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
              {sent ? "Talebiniz Alındı — Görüşmek üzere" : "Rezervasyon Talep Et"}
            </button>
            <p className="mt-3 text-center text-xs text-background/50">
              Birkaç saat içinde e-posta ile onay göndereceğiz.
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
              Dalgaların sofrayla buluştuğu yer.
            </p>
          </div>

          <div>
            <span className="eyebrow" style={{ color: "var(--sand)" }}>Ziyaret</span>
            <ul className="mt-4 space-y-2 text-sm text-background/80">
              <li>Her gün 12:00 – 23:00</li>
              <li>info@moonsbeach.com</li>
              <li>+90 555 000 00 00</li>
            </ul>
          </div>

          <div>
            <span className="eyebrow" style={{ color: "var(--sand)" }}>Sayfalar</span>
            <ul className="mt-4 grid grid-cols-2 gap-2 text-sm text-background/80">
              <li><a href="#menu" className="hover:text-coral">Menü</a></li>
              <li><a href="#about" className="hover:text-coral">Hakkımızda</a></li>
              <li><a href="#reservations" className="hover:text-coral">Rezervasyon</a></li>
              <li><a href="#contact" className="hover:text-coral">İletişim</a></li>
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
          <span>© {new Date().getFullYear()} Moonsbeach. Tüm hakları saklıdır.</span>
          <span className="font-mono uppercase tracking-widest">Sahilin Kenarında</span>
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
