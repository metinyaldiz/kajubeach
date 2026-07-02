import { createFileRoute } from "@tanstack/react-router";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { TideWave } from "@/components/TideWave";
import ambianceImg from "@/assets/ambiance.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "kajubeach — Dalgaların Sofrayla Buluştuğu Yer" },
      {
        name: "description",
        content:
          "Sahil kenarında açık hava restoranı. Özel köfteler, burgerlar, el yapımı makarna ve taş fırın pizza; dalgaların ayağınıza kadar geldiği bir sofrada.",
      },
      { property: "og:title", content: "kajubeach — Dalgaların Sofrayla Buluştuğu Yer" },
      {
        property: "og:description",
        content: "Köfte, burger, makarna, pizza ve Türk şarapları sahilin tam kenarında.",
      },
    ],
  }),
  component: KajubeachPage,
});

/* ------------------------------ data ------------------------------ */

type Dish = { name: string; emoji: string; image?: string; ingredients?: string; price?: number };
type Category = { id: string; label: string; emoji: string; items: Dish[]; hideDetails?: boolean };

const CATEGORIES_WITHOUT_DETAILS = new Set([
  "kahve",
  "soguk-kahve",
  "frozen",
  "icecek",
  "cay",
  "tatli",
  "bira",
  "atistirmalik",
  "sarap-raki",
]);

const IMG = {
  burger: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&q=70&auto=format&fit=crop",
  cheeseburger: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=1200&q=70&auto=format&fit=crop",
  mushroomBurger: "https://images.unsplash.com/photo-1585238342024-78d387f4a707?w=1200&q=70&auto=format&fit=crop",
  onionBurger: "https://images.unsplash.com/photo-1607013251379-e6eecfffe234?w=1200&q=70&auto=format&fit=crop",
  specialBurger: "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=1200&q=70&auto=format&fit=crop",
  chiliBurger: "https://images.unsplash.com/photo-1550317138-10000687a72b?w=1200&q=70&auto=format&fit=crop",
  kofte: "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=1200&q=70&auto=format&fit=crop",
  kofteGuvec: "https://images.unsplash.com/photo-1625938144755-652e08e359b7?w=1200&q=70&auto=format&fit=crop",
  kasarKofte: "https://images.unsplash.com/photo-1544025162-d76694265947?w=1200&q=70&auto=format&fit=crop",
  tavukSis: "https://images.unsplash.com/photo-1544025162-d76694265947?w=1200&q=70&auto=format&fit=crop",
  tavukPirzola: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=1200&q=70&auto=format&fit=crop",
  tavukKanat: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=1200&q=70&auto=format&fit=crop",
  snitzel: "https://images.unsplash.com/photo-1599921841143-819065a55cc6?w=1200&q=70&auto=format&fit=crop",
  tavukKori: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=1200&q=70&auto=format&fit=crop",
  tavukAci: "https://images.unsplash.com/photo-1608039755401-742074f0548d?w=1200&q=70&auto=format&fit=crop",
  pasta: "https://images.unsplash.com/photo-1481931098730-318b6f776db0?w=1200&q=70&auto=format&fit=crop",
  bolonez: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=1200&q=70&auto=format&fit=crop",
  alfredo: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?w=1200&q=70&auto=format&fit=crop",
  arabiata: "https://images.unsplash.com/photo-1572441713132-c542fc4fe282?w=1200&q=70&auto=format&fit=crop",
  lazanya: "https://images.unsplash.com/photo-1619895092538-128f4d2fdef5?w=1200&q=70&auto=format&fit=crop",
  manti: "https://images.unsplash.com/photo-1626844131082-256783844137?w=1200&q=70&auto=format&fit=crop",
  pizza: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200&q=70&auto=format&fit=crop",
  margarita: "https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=1200&q=70&auto=format&fit=crop",
  pizzaMantar: "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=1200&q=70&auto=format&fit=crop",
  pizzaSucuk: "https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=1200&q=70&auto=format&fit=crop",
  pizzaTuna: "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=1200&q=70&auto=format&fit=crop",
  pizzaTavuk: "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=1200&q=70&auto=format&fit=crop",
  gozleme: "https://images.unsplash.com/photo-1631898039984-fd5b6b1a9d04?w=1200&q=70&auto=format&fit=crop",
  gozlemePatates: "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=1200&q=70&auto=format&fit=crop",
  tost: "https://images.unsplash.com/photo-1528736235302-52922df5c122?w=1200&q=70&auto=format&fit=crop",
  tostSucuk: "https://images.unsplash.com/photo-1619096252214-ef06c45683e3?w=1200&q=70&auto=format&fit=crop",
  salata: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200&q=70&auto=format&fit=crop",
  sezar: "https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=1200&q=70&auto=format&fit=crop",
  roka: "https://images.unsplash.com/photo-1607532941433-304659e8198a?w=1200&q=70&auto=format&fit=crop",
  kinoa: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200&q=70&auto=format&fit=crop",
  istanbul: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1200&q=70&auto=format&fit=crop",
  beluga: "https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=1200&q=70&auto=format&fit=crop",
  citir: "https://images.unsplash.com/photo-1562967914-608f82629710?w=1200&q=70&auto=format&fit=crop",
  levrek: "https://images.unsplash.com/photo-1535140728325-a4d3707eee94?w=1200&q=70&auto=format&fit=crop",
  cupra: "https://images.unsplash.com/photo-1611599537845-1c7aca0091c0?w=1200&q=70&auto=format&fit=crop",
  sardalya: "https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?w=1200&q=70&auto=format&fit=crop",
  somon: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=1200&q=70&auto=format&fit=crop",
  karides: "https://images.unsplash.com/photo-1625944525533-473f1b3d9684?w=1200&q=70&auto=format&fit=crop",
  kalamar: "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=1200&q=70&auto=format&fit=crop",
};

const MENU: Category[] = [
  {
    id: "kahve",
    label: "Kahveler",
    emoji: "☕",
    items: [
      { name: "Nescafe", emoji: "☕", price: 60 },
      { name: "Sütlü Nescafe", emoji: "🥛", price: 70 },
      { name: "Türk Kahvesi", emoji: "☕", price: 80 },
      { name: "Filtre Kahve", emoji: "☕", price: 200 },
      { name: "Americano", emoji: "☕", price: 200 },
      { name: "Cappuccino", emoji: "☕", price: 250 },
      { name: "Latte", emoji: "🥛", price: 250 },
      { name: "Latte Karamel", emoji: "🍯", price: 300 },
      { name: "Cafe Mocha", emoji: "🍫", price: 300 },
    ],
  },
  {
    id: "soguk-kahve",
    label: "Soğuk Kahveler",
    emoji: "🧊",
    items: [
      { name: "Ice Americano", emoji: "🧊", price: 250 },
      { name: "Ice Filtre", emoji: "🧊", price: 250 },
      { name: "Ice Latte", emoji: "🥤", price: 300 },
      { name: "Ice Latte Karamel", emoji: "🍯", price: 350 },
      { name: "Ice Mocha", emoji: "🍫", price: 350 },
      { name: "Frappe (Karamel / Çikolata)", emoji: "🥤", price: 425 },
    ],
  },
  {
    id: "frozen",
    label: "Frozen",
    emoji: "🍧",
    items: [
      { name: "Ananas", emoji: "🍍", price: 350 },
      { name: "Mango", emoji: "🥭", price: 350 },
      { name: "Strawberry", emoji: "🍓", price: 350 },
      { name: "Orman Meyveli", emoji: "🫐", price: 350 },
    ],
  },
  {
    id: "cay",
    label: "Çaylar",
    emoji: "🍵",
    items: [
      { name: "Çay Demleme", emoji: "🍵", price: 35 },
      { name: "Yeşil Çay", emoji: "🍃", price: 50 },
      { name: "Hibiscus", emoji: "🌺", price: 50 },
      { name: "Ihlamur", emoji: "🌼", price: 50 },
      { name: "Papatya", emoji: "🌼", price: 50 },
      { name: "Adaçayı", emoji: "🌿", price: 50 },
    ],
  },
  {
    id: "icecek",
    label: "İçecekler",
    emoji: "🥤",
    items: [
      { name: "Su Küçük 330ml", emoji: "💧", price: 35 },
      { name: "Soda", emoji: "🫧", price: 50 },
      { name: "Meyveli Soda (Limonlu / Elmalı)", emoji: "🍋", price: 60 },
      { name: "Ayran", emoji: "🥛", price: 60 },
      { name: "Şalgam Küçük (Açık / Acılı)", emoji: "🟣", price: 60 },
      { name: "Su Büyük 1.5L", emoji: "💧", price: 100 },
      { name: "Coca Cola", emoji: "🔴", price: 130 },
      { name: "Coca Cola Zero", emoji: "⚫", price: 130 },
      { name: "Fanta", emoji: "🟠", price: 130 },
      { name: "Sprite", emoji: "🟢", price: 130 },
      { name: "Fusetea (Şeftali / Limon / Mango)", emoji: "🍑", price: 130 },
      { name: "Cappy (Vişne / Şeftali / Karışık)", emoji: "🧃", price: 130 },
      { name: "Şalgam Büyük (Açık / Acılı)", emoji: "🟣", price: 250 },
    ],
  },
  {
    id: "tatli",
    label: "Tatlılar",
    emoji: "🍰",
    items: [
      { name: "Cookie", emoji: "🍪", price: 150 },
      { name: "Sütlaç", emoji: "🍮", price: 225 },
      { name: "Mozaik", emoji: "🍫", price: 250 },
      { name: "Limonlu Cheesecake", emoji: "🍋", price: 300 },
      { name: "Frambuazlı Cheesecake", emoji: "🍰", price: 300 },
      { name: "Kara Orman Meyveli Pasta", emoji: "🍒", price: 300 },
      { name: "Çikolata Dünyası", emoji: "🍫", price: 350 },
      { name: "Oreolu Velvet", emoji: "🖤", price: 350 },
      { name: "Beyaz Çikolatalı Bella Vista", emoji: "🤍", price: 350 },
      { name: "Yer Fıstıklı Mono", emoji: "🥜", price: 350 },
      { name: "Lotus Kubbe", emoji: "🍯", price: 350 },
      { name: "San Sebastian", emoji: "🧀", price: 375 },
      { name: "Mango Rüyası", emoji: "🥭", price: 425 },
    ],
  },
  {
    id: "bira",
    label: "Biralar",
    emoji: "🍺",
    items: [
      { name: "Tuborg Gold", emoji: "🍺", price: 275 },
      { name: "Carlsberg", emoji: "🍺", price: 275 },
      { name: "Tuborg Ice", emoji: "🧊", price: 275 },
      { name: "Tuborg Filtresiz", emoji: "🍺", price: 275 },
      { name: "Sol", emoji: "🍋", price: 300 },
      { name: "Blanc", emoji: "🤍", price: 300 },
      { name: "Weihenstephan", emoji: "🍺", price: 300 },
      { name: "Efes +1", emoji: "🍺", price: 275 },
      { name: "Efes Malt", emoji: "🌾", price: 275 },
      { name: "Efes Green", emoji: "🟢", price: 275 },
      { name: "Bomonti Filtresiz", emoji: "🍺", price: 275 },
      { name: "Belfast", emoji: "🍺", price: 250 },
      { name: "Miller", emoji: "🍺", price: 300 },
      { name: "Corona", emoji: "🍋", price: 300 },
      { name: "Amsterdam", emoji: "🍺", price: 300 },
    ],
  },
  {
    id: "atistirmalik",
    label: "Atıştırmalıklar",
    emoji: "🍟",
    items: [
      { name: "Patates Kızartması", emoji: "🍟", price: 230 },
      { name: "Double Patates Kızartması", emoji: "🍟", price: 350 },
      { name: "Patates Kroket", emoji: "🥔", price: 300 },
      { name: "Sigara Böreği", emoji: "🥟", price: 300 },
      { name: "Çıtır Tavuk", emoji: "🍗", price: 450 },
      { name: "Bira Tabağı", emoji: "🍺", price: 650 },
    ],
  },
  {
    id: "tost",
    label: "Tostlar",
    emoji: "🥪",
    items: [
      { name: "Kaşarlı", emoji: "🧀", image: IMG.tost, ingredients: "Tost ekmeği, kaşar peyniri, tereyağı.", price: 250 },
      { name: "Sucuklu", emoji: "🌭", image: IMG.tostSucuk, ingredients: "Tost ekmeği, dilim sucuk, kaşar peyniri.", price: 275 },
      { name: "Karışık", emoji: "🥪", image: IMG.tostSucuk, ingredients: "Tost ekmeği, kaşar peyniri, sucuk, tereyağı.", price: 300 },
    ],
  },
  {
    id: "gozleme",
    label: "Gözlemeler",
    emoji: "🫓",
    items: [
      { name: "Peynirli", emoji: "🧀", image: IMG.gozleme, ingredients: "El açması yufka, beyaz peynir, maydanoz; sac üstünde.", price: 300 },
      { name: "Otlu Peynirli", emoji: "🌿", image: IMG.gozleme, ingredients: "El açması yufka, beyaz peynir, mevsim otları.", price: 300 },
      { name: "Kaşarlı", emoji: "🧀", image: IMG.gozleme, ingredients: "El açması yufka, eritilmiş kaşar peyniri.", price: 300 },
      { name: "Patatesli", emoji: "🥔", image: IMG.gozlemePatates, ingredients: "El açması yufka, baharatlı patates, soğan.", price: 300 },
    ],
  },
  {
    id: "pizza",
    label: "Pizzalar",
    emoji: "🍕",
    items: [
      { name: "Margarita", emoji: "🍅", image: IMG.margarita, ingredients: "Domates sos, fior di latte mozzarella, taze fesleğen, zeytinyağı.", price: 450 },
      { name: "Sucuklu", emoji: "🌭", image: IMG.pizzaSucuk, ingredients: "Domates sos, mozzarella, dilim sucuk, kekik.", price: 500 },
      { name: "Mantarlı", emoji: "🍄", image: IMG.pizzaMantar, ingredients: "Domates sos, mozzarella, taze mantar, kekik.", price: 500 },
      { name: "Ton Balıklı", emoji: "🐟", image: IMG.pizzaTuna, ingredients: "Domates sos, mozzarella, ton balığı, soğan, zeytin.", price: 500 },
      { name: "Karışık", emoji: "🍕", image: IMG.pizza, ingredients: "Domates sos, mozzarella, sucuk, sosis, mantar, biber, zeytin.", price: 525 },
    ],
  },
  {
    id: "burger",
    label: "Burgerler",
    emoji: "🍔",
    items: [
      { name: "Hamburger", emoji: "🍔", image: IMG.burger, ingredients: "Dana köfte, marul, domates, soğan, turşu, ev yapımı burger sosu, susamlı brioche ekmek.", price: 450 },
      { name: "Cheeseburger", emoji: "🧀", image: IMG.cheeseburger, ingredients: "Dana köfte, cheddar peyniri, marul, domates, soğan, turşu, burger sosu, brioche ekmek.", price: 475 },
      { name: "Mushroom", emoji: "🍄", image: IMG.mushroomBurger, ingredients: "Dana köfte, tereyağında sote mantar, cheddar, marul, kremalı mantar sos, brioche ekmek.", price: 475 },
      { name: "Karamelize Soğanlı", emoji: "🧅", image: IMG.onionBurger, ingredients: "Dana köfte, balzamik ile karamelize soğan, cheddar, roka, brioche ekmek.", price: 475 },
      { name: "Chili", emoji: "🌶️", image: IMG.chiliBurger, ingredients: "Dana köfte, jalapeño, cheddar, acı chili sos, marul, domates, brioche ekmek.", price: 500 },
    ],
  },
  {
    id: "ara-sicak",
    label: "Ara Sıcaklar",
    emoji: "🔥",
    items: [
      { name: "İçli Köfte", emoji: "🥟", image: IMG.kofte, ingredients: "Bulgurdan hazırlanan kabuk, ceviz-baharatlı kıyma iç harcı.", price: 90 },
      { name: "Paçanga", emoji: "🌯", image: IMG.tostSucuk, ingredients: "Yufka içinde pastırma, kaşar, közlenmiş biber; kızartılır.", price: 250 },
      { name: "Çıtır Mantı", emoji: "🥟", image: IMG.manti, ingredients: "Ev mantısı çıtır kızartılır; sarımsaklı yoğurt ve pul biber sos.", price: 425 },
      { name: "Ciğer Tava", emoji: "🥩", image: IMG.kofte, ingredients: "Un ve baharatla kızartılmış dana ciğeri, soğan piyazı ve limon.", price: 600 },
      { name: "Kalamar", emoji: "🦑", image: IMG.kalamar, ingredients: "Çıtır kalamar halkaları, tartar sos, limon.", price: 775 },
      { name: "Karides", emoji: "🍤", image: IMG.karides, ingredients: "Iri karides, sarımsak, tereyağı, taze maydanoz; güveçte.", price: 850 },
    ],
  },
  {
    id: "makarna",
    label: "Makarnalar",
    emoji: "🍝",
    items: [
      { name: "Fettucini", emoji: "🍜", image: IMG.alfredo, ingredients: "Fettucini, tereyağı, krema, parmesan; karabiber.", price: 400 },
      { name: "Spagetti Napoliten", emoji: "🍅", image: IMG.pasta, ingredients: "Spagetti, taze domates sos, sarımsak, fesleğen, zeytinyağı.", price: 400 },
      { name: "Penne Arabiata", emoji: "🌶️", image: IMG.arabiata, ingredients: "Penne, acı domates sos, sarımsak, pul biber, maydanoz.", price: 400 },
      { name: "Spagetti Bolonez", emoji: "🍝", image: IMG.bolonez, ingredients: "Spagetti, dana kıyma bolonez sos, parmesan.", price: 450 },
      { name: "Tagliatelle Bolonez", emoji: "🍝", image: IMG.bolonez, ingredients: "Tagliatelle, dana kıyma bolonez sos, parmesan, taze fesleğen.", price: 400 },
      { name: "Pipette Kremalı Mantarlı", emoji: "🍄", image: IMG.alfredo, ingredients: "Pipette makarna, sote mantar, krema, parmesan.", price: 450 },
      { name: "Lazanya", emoji: "🧀", image: IMG.lazanya, ingredients: "Kat kat hamur, bolonez, beşamel, mozzarella; fırında.", price: 450 },
      { name: "Ev Mantısı", emoji: "🥟", image: IMG.manti, ingredients: "El açması mantı, sarımsaklı yoğurt, tereyağında pul biber sos.", price: 400 },
    ],
  },
  {
    id: "salata",
    label: "Salatalar",
    emoji: "🥗",
    items: [
      { name: "Mevsim", emoji: "🥬", image: IMG.salata, ingredients: "Marul, domates, salatalık, biber, soğan, zeytinyağı-limon sos.", price: 325 },
      { name: "Roka", emoji: "🍃", image: IMG.roka, ingredients: "Roka, cherry domates, parmesan, ceviz, balzamik glaze.", price: 325 },
      { name: "İstanbul", emoji: "🏙️", image: IMG.istanbul, ingredients: "Marul, közlenmiş biber, beyaz peynir, zeytin, nar ekşili sos.", price: 350 },
      { name: "Gavurdağı", emoji: "🌶️", image: IMG.salata, ingredients: "İnce doğranmış domates, biber, soğan, ceviz, nar ekşisi.", price: 400 },
      { name: "Kinoa", emoji: "🥑", image: IMG.kinoa, ingredients: "Kinoa, avokado, nar, maydanoz, limon-zeytinyağı sos.", price: 400 },
      { name: "Bellugia", emoji: "🖤", image: IMG.beluga, ingredients: "Beluga mercimek, közlenmiş biber, taze otlar, hardallı vinegret.", price: 400 },
      { name: "Sezar", emoji: "🥗", image: IMG.sezar, ingredients: "Marul, kruton, parmesan, sezar sos.", price: 450 },
      { name: "Çıtır Tavuklu", emoji: "🍗", image: IMG.citir, ingredients: "Karışık yeşillik, çıtır tavuk, parmesan, kruton, sezar sos.", price: 450 },
      { name: "Ton Balıklı", emoji: "🐟", image: IMG.salata, ingredients: "Marul, ton balığı, mısır, zeytin, soğan, limon-zeytinyağı sos.", price: 450 },
    ],
  },
  {
    id: "kofte",
    label: "Köfteler",
    emoji: "🥩",
    items: [
      { name: "Izgara Köfte", emoji: "🥩", image: IMG.kofte, ingredients: "El yoğrulmuş dana köfte, közlenmiş biber-domates, kızarmış patates.", price: 550 },
      { name: "Kayık Köfte", emoji: "🍢", image: IMG.kofteGuvec, ingredients: "Şiş köfte, süzme yoğurt, tereyağlı domates sos, pide parçaları; güveçte.", price: 550 },
      { name: "Rodop Köfte", emoji: "🥔", image: IMG.kofte, ingredients: "Rodop usulü baharatlı köfte, ev kızartması patatesle servis.", price: 550 },
      { name: "Kaşarlı Köfte", emoji: "🧀", image: IMG.kasarKofte, ingredients: "Dana köfte, eritilmiş kaşar peyniri, közlenmiş biber-domates, patates.", price: 600 },
      { name: "Enginarlı Köfte", emoji: "🍃", image: IMG.kofte, ingredients: "Dana köfte, zeytinyağında enginar, közlenmiş biber-domates.", price: 600 },
      { name: "Beğendili Köfte", emoji: "🍆", image: IMG.kofteGuvec, ingredients: "Dana köfte, közde patlıcan beğendi, kaşar; fırınlanır.", price: 700 },
    ],
  },
  {
    id: "tavuk",
    label: "Tavuklar",
    emoji: "🍗",
    items: [
      { name: "Tavuk Şiş", emoji: "🍢", image: IMG.tavukSis, ingredients: "Marine tavuk göğsü şiş, közlenmiş biber-domates, pilav veya patates.", price: 425 },
      { name: "Tavuk Pirzola", emoji: "🍗", image: IMG.tavukPirzola, ingredients: "Kekikli marine tavuk pirzola, ızgara sebze ve limon.", price: 475 },
      { name: "Kekikli", emoji: "🌿", image: IMG.tavukPirzola, ingredients: "Taze kekik, sarımsak ve zeytinyağında marine tavuk; ızgara.", price: 475 },
      { name: "Acı Soslu", emoji: "🌶️", image: IMG.tavukAci, ingredients: "Çıtır tavuk parçaları, ev yapımı acı buffalo sos.", price: 475 },
      { name: "Köri Soslu", emoji: "🥘", image: IMG.tavukKori, ingredients: "Hindistan cevizli köri sos içinde tavuk parçaları, pilav ile.", price: 500 },
      { name: "Şnitzel", emoji: "🍴", image: IMG.snitzel, ingredients: "Galeta unu kaplı çıtır tavuk şnitzel, patates kızartması ve limon.", price: 550 },
      { name: "Beğendili Tavuk", emoji: "🍆", image: IMG.tavukKori, ingredients: "Tavuk göğsü, közde patlıcan beğendi, kaşar; fırında.", price: 550 },
    ],
  },
  {
    id: "balik",
    label: "Balıklar",
    emoji: "🐟",
    items: [
      { name: "Levrek", emoji: "🐟", image: IMG.levrek, ingredients: "Taze levrek, zeytinyağı, limon, kekik; ızgarada. Yanında mevsim salatası." },
      { name: "Çupra", emoji: "🐠", image: IMG.cupra, ingredients: "Taze çupra, deniz tuzu, limon, taze otlar; ızgarada. Yanında roka." },
      { name: "Sardalya", emoji: "🐟", image: IMG.sardalya, ingredients: "Taze sardalya, kaya tuzu, limon; ızgarada. Soğan piyazı ile." },
      { name: "Somon", emoji: "🍣", image: IMG.somon, ingredients: "Somon fileto, tereyağı-limon sos, ızgara sebze eşliğinde." },
      { name: "Karides", emoji: "🍤", image: IMG.karides, ingredients: "Iri karides, sarımsak, tereyağı, taze maydanoz; güveçte." },
      { name: "Kalamar", emoji: "🦑", image: IMG.kalamar, ingredients: "Çıtır kalamar halkaları, tartar sos, limon." },
    ],
  },
  {
    id: "sarap-raki",
    label: "Şaraplar & Rakılar",
    emoji: "🍷",
    items: [
      { name: "Sava Classic 2025 Shiraz Öküzgözü Güney Denizli (Kırmızı Sek Şarap)", emoji: "🍷" },
      { name: "Sava Classic 2024 Kalecik Karası Öküzgözü Güney Denizli (Roze Sek Şarap)", emoji: "🌹" },
      { name: "Sava Beyaz Şarap", emoji: "🥂" },
      { name: "Cielo Merlot", emoji: "🍷" },
      { name: "Smyrna", emoji: "🥂" },
      { name: "Beylerbeyi Göbek Rakısı (Klasik Şişe ve Hasır Kaplamalı Şişe)", emoji: "🥃" },
      { name: "Tekirdağ Rakısı Altın Seri", emoji: "🥃" },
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

function KajubeachPage() {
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
            kajubeach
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
  const [openDish, setOpenDish] = useState<Dish | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const cat = MENU.find((c) => c.id === active)!;
  const showDetails = !CATEGORIES_WITHOUT_DETAILS.has(cat.id);

  const selectCategory = (id: string) => {
    setActive(id);
    requestAnimationFrame(() => {
      const el = gridRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: "smooth" });
    });
  };

  useEffect(() => {
    if (!openDish) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenDish(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openDish]);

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
          <p className="mt-3 text-xs uppercase tracking-widest text-foreground/50">
            * Ürün görselleri temsilidir.
          </p>
        </motion.div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {MENU.map((c) => {
            const isActive = c.id === active;
            return (
              <button
                key={c.id}
                onClick={() => selectCategory(c.id)}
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
          ref={gridRef}
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.07 } } }}
          className="mt-12 scroll-mt-24 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {cat.items.map((d, i) => {
            const clickable = showDetails;
            const Wrapper: any = clickable ? motion.button : motion.article;
            return (
              <Wrapper
                key={d.name}
                custom={i}
                variants={fadeUp}
                {...(clickable
                  ? { type: "button", onClick: () => setOpenDish(d) }
                  : {})}
                className={`group relative overflow-hidden rounded-2xl border border-border bg-card p-6 pr-24 text-left shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-coral ${
                  clickable ? "cursor-pointer w-full" : ""
                }`}
              >
                <div className="flex items-start gap-4">
                  <div>
                    <span className="text-2xl">{d.emoji}</span>
                    <h3 className="relative mt-3 inline-block font-display text-xl text-navy">
                      {d.name}
                      <span className="pointer-events-none absolute -bottom-1 left-0 h-[2px] w-full origin-left scale-x-0 bg-coral transition-transform duration-500 group-hover:scale-x-100" />
                    </h3>
                    {clickable && (
                      <p className="mt-2 text-xs uppercase tracking-widest text-coral/80">
                        Detay için tıklayın →
                      </p>
                    )}
                  </div>
                </div>
                {typeof d.price === "number" && (
                  <span className="pointer-events-none absolute bottom-4 right-5 font-display text-lg font-semibold text-coral">
                    ₺{d.price}
                  </span>
                )}
              </Wrapper>
            );
          })}
        </motion.div>
      </div>

      <AnimatePresence>
        {openDish && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpenDish(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-navy/85 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl overflow-hidden rounded-3xl bg-background shadow-card-hover"
            >
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setOpenDish(null)}
                className="absolute top-4 right-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-background/90 text-navy shadow-card hover:bg-background"
              >
                <span className="text-2xl leading-none">×</span>
              </button>
              {openDish.image && (
                <img
                  src={openDish.image}
                  alt={openDish.name}
                  className="h-64 w-full object-cover sm:h-80"
                />
              )}
              <div className="p-7 sm:p-9">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-3xl">{openDish.emoji}</span>
                    <h3 className="mt-2 font-display text-2xl sm:text-3xl text-navy">
                      {openDish.name}
                    </h3>
                  </div>
                  {typeof openDish.price === "number" && (
                    <span className="font-display text-2xl font-semibold text-coral">
                      ₺{openDish.price}
                    </span>
                  )}
                </div>
                <div className="mt-5">
                  <span className="eyebrow">İçindekiler</span>
                  <p className="mt-3 text-foreground/80 leading-relaxed">
                    {openDish.ingredients ?? "Detaylar yakında."}
                  </p>
                  {openDish.image && (
                    <p className="mt-4 text-xs uppercase tracking-widest text-foreground/50">
                      * Görsel temsilidir.
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
            kajubeach, Akdeniz kıyılarında geçirilen uzun akşamlardan doğdu — sıcak kumda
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
            Mutfaktan tabağa, kumdan masaya — kajubeach'in günlük ritmi.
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
              <span className="font-display italic text-2xl">kajubeach</span>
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
          <span>© {new Date().getFullYear()} kajubeach. Tüm hakları saklıdır.</span>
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
