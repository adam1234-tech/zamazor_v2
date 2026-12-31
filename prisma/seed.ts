import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  CodCollectionStatus,
  DiscountType,
  OrderStatus,
  PaymentMethod,
  PrismaClient,
  Role,
  StockReason,
} from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { SHIPPING_ZONE_DEFAULTS } from "../src/lib/morocco";

const prisma = new PrismaClient();

interface SeedCategory {
  slug: string;
  nameFr: string;
  nameAr: string;
  nameEn: string;
  descriptionFr: string;
  descriptionAr: string;
  descriptionEn: string;
  accent: string;
  sortOrder: number;
}

interface SeedVariant {
  sku: string;
  label: string;
  color?: string;
  size?: string;
  spec?: string;
  priceCentimes: number;
  compareAtPriceCentimes?: number;
  stockQty: number;
  lowStockThreshold?: number;
  isDefault?: boolean;
}

interface SeedProduct {
  slug: string;
  sku: string;
  barcode: string;
  categorySlug: string;
  brand: string;
  titleFr: string;
  titleAr: string;
  titleEn: string;
  descriptionFr: string;
  descriptionAr: string;
  descriptionEn: string;
  specs: Array<{ label: string; value: string }>;
  tags: string[];
  ratingAvg: number;
  reviewCount: number;
  isFeatured: boolean;
  isDeal: boolean;
  soldCount: number;
  accent: string;
  motif: string;
  variants: SeedVariant[];
}

const CATEGORIES: SeedCategory[] = [
  {
    slug: "electronique",
    nameFr: "Électronique",
    nameAr: "إلكترونيات",
    nameEn: "Electronics",
    descriptionFr: "Audio, accessoires smartphone, chargeurs rapides et objets connectés.",
    descriptionAr: "سماعات، إكسسوارات الهواتف، شواحن سريعة وأجهزة ذكية.",
    descriptionEn: "Audio gear, phone accessories, fast chargers, and smart devices.",
    accent: "#1D4ED8",
    sortOrder: 1,
  },
  {
    slug: "maison-cuisine",
    nameFr: "Maison & Cuisine",
    nameAr: "المنزل والمطبخ",
    nameEn: "Home & Kitchen",
    descriptionFr: "Petit électroménager, rangement pratique et essentiels de cuisine.",
    descriptionAr: "أجهزة منزلية صغيرة، حلول تخزين ومستلزمات المطبخ.",
    descriptionEn: "Small appliances, smart storage, and everyday kitchen essentials.",
    accent: "#0F766E",
    sortOrder: 2,
  },
  {
    slug: "beaute-soins",
    nameFr: "Beauté & Soins",
    nameAr: "الجمال والعناية",
    nameEn: "Beauty & Care",
    descriptionFr: "Soins du visage, huile d'argan pure, coiffure et bien-être quotidien.",
    descriptionAr: "العناية بالبشرة، زيت الأركان النقي، تصفيف الشعر والعناية اليومية.",
    descriptionEn: "Skincare, pure Moroccan argan oil, hair styling, and daily wellness.",
    accent: "#B45309",
    sortOrder: 3,
  },
  {
    slug: "mode-accessoires",
    nameFr: "Mode & Accessoires",
    nameAr: "الأزياء والإكسسوارات",
    nameEn: "Fashion & Accessories",
    descriptionFr: "Sacs, montres, lunettes et basiques urbains intemporels.",
    descriptionAr: "حقائب، ساعات، نظارات وقطع عصرية يومية.",
    descriptionEn: "Bags, watches, sunglasses, and timeless urban essentials.",
    accent: "#334155",
    sortOrder: 4,
  },
  {
    slug: "sport-fitness",
    nameFr: "Sport & Fitness",
    nameAr: "الرياضة واللياقة",
    nameEn: "Sports & Fitness",
    descriptionFr: "Équipements d'entraînement à domicile, tapis, haltères et hydratation.",
    descriptionAr: "معدات التمارين المنزلية، حصائر، أوزان وقارورات مياه.",
    descriptionEn: "Home workout gear, mats, resistance sets, and hydration.",
    accent: "#047857",
    sortOrder: 5,
  },
  {
    slug: "auto-bricolage",
    nameFr: "Auto & Bricolage",
    nameAr: "السيارات والأدوات",
    nameEn: "Auto & Tools",
    descriptionFr: "Supports voiture, compresseurs portables, outillage précis et sécurité.",
    descriptionAr: "حوامل سيارات، ضواغط هواء محمولة، أدوات صيانة وسلامة.",
    descriptionEn: "Car mounts, portable inflators, precision tools, and safety gear.",
    accent: "#475569",
    sortOrder: 6,
  },
];

const PRODUCTS: SeedProduct[] = [
  // 1. ÉLECTRONIQUE (4)
  {
    slug: "ecouteurs-anc-pro-x2",
    sku: "ZMZ-EL-001",
    barcode: "6111000001012",
    categorySlug: "electronique",
    brand: "SoundPeak",
    titleFr: "Écouteurs sans fil ANC Pro X2 — Bluetooth 5.3",
    titleAr: "سماعات لاسلكية ANC Pro X2 بعزل الضوضاء",
    titleEn: "ANC Pro X2 Wireless Earbuds — Bluetooth 5.3",
    descriptionFr:
      "Réduction active du bruit jusqu'à 38 dB, autonomie totale de 32 heures avec boîtier USB-C et résistance à la pluie IPX5. Idéal pour les appels clairs et les déplacements quotidiens au Maroc.",
    descriptionAr:
      "عزل ضوضاء نشط حتى 38 ديسيبل، بطارية تدوم حتى 32 ساعة مع علبة الشحن السريع ومقاومة للرذاذ IPX5.",
    descriptionEn:
      "Active noise cancellation up to 38 dB, 32-hour total battery life with USB-C fast charging, and IPX5 splash resistance.",
    specs: [
      { label: "Connectivité", value: "Bluetooth 5.3 (portée 12 m)" },
      { label: "Autonomie", value: "8h écoute + 24h boîtier" },
      { label: "Charge", value: "USB-C rapide (10 min = 2h)" },
      { label: "Étanchéité", value: "IPX5" },
    ],
    tags: ["audio", "bluetooth", "ecouteurs", "anc"],
    ratingAvg: 4.7,
    reviewCount: 128,
    isFeatured: true,
    isDeal: true,
    soldCount: 342,
    accent: "#1D4ED8",
    motif: "AUDIO",
    variants: [
      { sku: "ZMZ-EL-001-BLK", label: "Noir Mat", color: "Noir", priceCentimes: 34900, compareAtPriceCentimes: 44900, stockQty: 24, isDefault: true },
      { sku: "ZMZ-EL-001-WHT", label: "Blanc Perle", color: "Blanc", priceCentimes: 34900, compareAtPriceCentimes: 44900, stockQty: 14 },
    ],
  },
  {
    slug: "chargeur-gan-65w-3-ports",
    sku: "ZMZ-EL-002",
    barcode: "6111000001029",
    categorySlug: "electronique",
    brand: "VoltCore",
    titleFr: "Chargeur Rapide GaN 65W — 2x USB-C + 1x USB-A",
    titleAr: "شاحن سريع GaN بقوة 65 واط — 3 منافذ",
    titleEn: "GaN 65W Fast Charger — Dual USB-C + USB-A",
    descriptionFr:
      "Compact et puissant, ce chargeur GaN recharge simultanément votre PC portable, smartphone et écouteurs avec protection contre les surtensions.",
    descriptionAr:
      "شاحن مدمج وقوي بتقنية GaN يشحن الحاسوب المحمول والهاتف معاً مع حماية من ارتفاع التيار.",
    descriptionEn:
      "Compact gallium nitride wall charger capable of powering a laptop, phone, and earbuds simultaneously with surge protection.",
    specs: [
      { label: "Puissance max", value: "65W PD 3.0 / PPS" },
      { label: "Ports", value: "2x USB-C + 1x USB-A" },
      { label: "Prise", value: "EU / Maroc Type C" },
      { label: "Sécurité", value: "Protection thermique & surtension" },
    ],
    tags: ["chargeur", "usb-c", "gan", "rapide"],
    ratingAvg: 4.8,
    reviewCount: 94,
    isFeatured: true,
    isDeal: false,
    soldCount: 289,
    accent: "#0F172A",
    motif: "POWER",
    variants: [
      { sku: "ZMZ-EL-002-BLK", label: "Noir 65W", color: "Noir", priceCentimes: 21900, compareAtPriceCentimes: 27900, stockQty: 31, isDefault: true },
      { sku: "ZMZ-EL-002-CBL", label: "Noir 65W + Câble 2m", spec: "Avec câble 100W", priceCentimes: 26900, compareAtPriceCentimes: 32900, stockQty: 3, lowStockThreshold: 5 },
    ],
  },
  {
    slug: "montre-connectee-atlas-fit",
    sku: "ZMZ-EL-003",
    barcode: "6111000001036",
    categorySlug: "electronique",
    brand: "AtlasTech",
    titleFr: "Montre Connectée Atlas Fit AMOLED — Appels Bluetooth",
    titleAr: "ساعة ذكية Atlas Fit بشاشة AMOLED ومكالمات بلوتوث",
    titleEn: "Atlas Fit AMOLED Smartwatch — Bluetooth Calls",
    descriptionFr:
      "Écran AMOLED lumineux 1,96 pouce, suivi du sommeil et du rythme cardiaque, 100 modes sport et notifications WhatsApp/appels en français et arabe.",
    descriptionAr:
      "شاشة AMOLED واضحة، تتبع النوم ونبض القلب، أكثر من 100 وضع رياضي وإشعارات واتساب بالعربية والفرنسية.",
    descriptionEn:
      "Bright 1.96-inch AMOLED display, heart-rate and sleep tracking, 100+ workout modes, and Arabic/French notifications.",
    specs: [
      { label: "Écran", value: "1,96\" AMOLED (410×502)" },
      { label: "Autonomie", value: "7 à 10 jours" },
      { label: "Compatibilité", value: "Android & iOS" },
      { label: "Résistance", value: "IP68" },
    ],
    tags: ["montre", "smartwatch", "amoled", "sport"],
    ratingAvg: 4.5,
    reviewCount: 73,
    isFeatured: true,
    isDeal: true,
    soldCount: 198,
    accent: "#2563EB",
    motif: "WATCH",
    variants: [
      { sku: "ZMZ-EL-003-BLK", label: "Noir Graphite", color: "Noir", priceCentimes: 42900, compareAtPriceCentimes: 54900, stockQty: 18, isDefault: true },
      { sku: "ZMZ-EL-003-SLV", label: "Argent Titanium", color: "Argent", priceCentimes: 44900, compareAtPriceCentimes: 54900, stockQty: 0 },
    ],
  },
  {
    slug: "batterie-externe-20000mah-pd",
    sku: "ZMZ-EL-004",
    barcode: "6111000001043",
    categorySlug: "electronique",
    brand: "VoltCore",
    titleFr: "Batterie Externe 20 000 mAh — Charge Rapide 22.5W",
    titleAr: "باور بانك 20000mAh بشحن سريع 22.5 واط",
    titleEn: "20,000mAh Power Bank — 22.5W Fast Charge",
    descriptionFr:
      "Affichage numérique précis du pourcentage restant, double sortie USB et USB-C bidirectionnel pour recharger jusqu'à 4 fois un smartphone standard.",
    descriptionAr:
      "شاشة رقمية لنسبة البطارية، مخارج متعددة وشحن سريع يكفي حتى 4 شحنات كاملة للهاتف.",
    descriptionEn:
      "Digital battery percentage readout, dual USB outputs and bidirectional USB-C delivering up to 4 full phone charges.",
    specs: [
      { label: "Capacité", value: "20 000 mAh (74 Wh)" },
      { label: "Sortie max", value: "22.5W QC / PD" },
      { label: "Poids", value: "385 g" },
      { label: "Écran", value: "LED pourcentage" },
    ],
    tags: ["powerbank", "batterie", "voyage"],
    ratingAvg: 4.6,
    reviewCount: 61,
    isFeatured: false,
    isDeal: false,
    soldCount: 165,
    accent: "#1E40AF",
    motif: "BATTERY",
    variants: [
      { sku: "ZMZ-EL-004-BLK", label: "Noir 20000 mAh", color: "Noir", priceCentimes: 25900, stockQty: 19, isDefault: true },
    ],
  },

  // 2. MAISON & CUISINE (4)
  {
    slug: "air-fryer-digital-5-5l",
    sku: "ZMZ-MC-001",
    barcode: "6111000002019",
    categorySlug: "maison-cuisine",
    brand: "DarChef",
    titleFr: "Friteuse sans huile Air Fryer 5,5L — Panneau Tactile LED",
    titleAr: "قلاية هوائية رقمية 5.5 لتر بدون زيت",
    titleEn: "Digital Air Fryer 5.5L — LED Touch Panel",
    descriptionFr:
      "Cuisinez frites, briouates, poulet rôti et légumes croustillants avec jusqu'à 85% d'huile en moins. Panier antiadhésif amovible compatible lave-vaisselle.",
    descriptionAr:
      "حضّر البطاطس، البريوات والدجاج المقرمش بنسبة زيت أقل بـ85%. سلة مانعة للالتصاق سهلة التنظيف.",
    descriptionEn:
      "Cook crispy fries, pastries, roasted chicken, and vegetables with up to 85% less oil. Dishwasher-safe non-stick basket.",
    specs: [
      { label: "Capacité", value: "5,5 Litres (famille 4–6 pers.)" },
      { label: "Puissance", value: "1700W — 80°C à 200°C" },
      { label: "Programmes", value: "8 préréglages tactiles" },
      { label: "Garantie", value: "12 mois Maroc" },
    ],
    tags: ["cuisine", "airfryer", "friteuse", "electromenager"],
    ratingAvg: 4.9,
    reviewCount: 184,
    isFeatured: true,
    isDeal: true,
    soldCount: 410,
    accent: "#0F766E",
    motif: "APPLIANCE",
    variants: [
      { sku: "ZMZ-MC-001-BLK", label: "Noir & Inox", color: "Noir", priceCentimes: 69900, compareAtPriceCentimes: 89900, stockQty: 12, isDefault: true },
      { sku: "ZMZ-MC-001-CRM", label: "Crème Sable", color: "Crème", priceCentimes: 71900, compareAtPriceCentimes: 89900, stockQty: 2, lowStockThreshold: 4 },
    ],
  },
  {
    slug: "bouilloire-electrique-inox-1-7l",
    sku: "ZMZ-MC-002",
    barcode: "6111000002026",
    categorySlug: "maison-cuisine",
    brand: "DarChef",
    titleFr: "Bouilloire Électrique Inox 1,7L — Arrêt Automatique",
    titleAr: "غلاية كهربائية ستانلس ستيل 1.7 لتر",
    titleEn: "Stainless Steel Electric Kettle 1.7L — Auto Shut-Off",
    descriptionFr:
      "Cuve intérieure 100% acier inoxydable alimentaire sans contact plastique, base pivotante 360° et ébullition rapide en moins de 4 minutes.",
    descriptionAr:
      "هيكل داخلي من الفولاذ المقاوم للصدأ الآمن غذائياً، قاعدة دوارة 360 درجة وغليان سريع.",
    descriptionEn:
      "BPA-free food-grade stainless steel interior, 360° swivel base, and rapid boiling in under 4 minutes.",
    specs: [
      { label: "Capacité", value: "1,7 Litre" },
      { label: "Puissance", value: "2200W" },
      { label: "Matériau", value: "Inox 304" },
      { label: "Sécurité", value: "Arrêt auto anti-surchauffe" },
    ],
    tags: ["bouilloire", "the", "cuisine", "inox"],
    ratingAvg: 4.6,
    reviewCount: 82,
    isFeatured: false,
    isDeal: false,
    soldCount: 224,
    accent: "#115E59",
    motif: "KETTLE",
    variants: [
      { sku: "ZMZ-MC-002-SLV", label: "Inox Brossé", color: "Inox", priceCentimes: 22900, compareAtPriceCentimes: 27900, stockQty: 26, isDefault: true },
    ],
  },
  {
    slug: "mixeur-plongeant-3-en-1-800w",
    sku: "ZMZ-MC-003",
    barcode: "6111000002033",
    categorySlug: "maison-cuisine",
    brand: "CasaBlend",
    titleFr: "Mixeur Plongeant 3-en-1 800W — Hachoir & Fouet",
    titleAr: "خلاط يدوي 3 في 1 بقوة 800 واط مع مفرمة وخفاقة",
    titleEn: "3-in-1 Immersion Blender 800W — Chopper & Whisk",
    descriptionFr:
      "Parfait pour la harira, les smoothies, sauces et herbes fraîches. Variateur de vitesse progressif, mode Turbo et lames inox 4 ailettes.",
    descriptionAr:
      "مثالي للحريرة، العصائر والصلصات. تحكم في السرعة، زر توربو وشفرات فولاذية قوية.",
    descriptionEn:
      "Ideal for soups, smoothies, and sauces with stepless speed control, Turbo button, and 4-blade stainless shaft.",
    specs: [
      { label: "Puissance", value: "800W cuivre pur" },
      { label: "Accessoires", value: "Bol 600 ml, hachoir 500 ml, fouet" },
      { label: "Vitesses", value: "Progressif + Turbo" },
    ],
    tags: ["mixeur", "blender", "cuisine", "ramadan"],
    ratingAvg: 4.7,
    reviewCount: 55,
    isFeatured: false,
    isDeal: true,
    soldCount: 173,
    accent: "#0D9488",
    motif: "BLEND",
    variants: [
      { sku: "ZMZ-MC-003-BLK", label: "Noir / Inox", color: "Noir", priceCentimes: 31900, compareAtPriceCentimes: 39900, stockQty: 15, isDefault: true },
    ],
  },
  {
    slug: "lot-boites-rangement-cuisine-6",
    sku: "ZMZ-MC-004",
    barcode: "6111000002040",
    categorySlug: "maison-cuisine",
    brand: "OrganiHome",
    titleFr: "Lot de 6 Boîtes Hermétiques Empilables — Sans BPA",
    titleAr: "طقم 6 علب تخزين محكمة الإغلاق للمطبخ",
    titleEn: "Set of 6 Airtight Stackable Kitchen Containers",
    descriptionFr:
      "Conservez épices, légumineuses, pâtes, café et fruits secs à l'abri de l'humidité grâce à un joint silicone double verrouillage.",
    descriptionAr:
      "لحفظ التوابل، القطاني، القهوة والفواكه الجافة بعيداً عن الرطوبة بفضل الغطاء المحكم.",
    descriptionEn:
      "Keep dry goods, coffee, spices, and grains fresh with double-lock silicone seals and modular stackable design.",
    specs: [
      { label: "Contenu", value: "6 boîtes (0,8L à 2,8L)" },
      { label: "Matériau", value: "Plastique alimentaire sans BPA" },
      { label: "Inclus", value: "Étiquettes réutilisables + feutre" },
    ],
    tags: ["rangement", "cuisine", "boites"],
    ratingAvg: 4.4,
    reviewCount: 41,
    isFeatured: false,
    isDeal: false,
    soldCount: 140,
    accent: "#14B8A6",
    motif: "BOX",
    variants: [
      { sku: "ZMZ-MC-004-CLR", label: "Transparent / Blanc", priceCentimes: 19900, stockQty: 30, isDefault: true },
    ],
  },

  // 3. BEAUTÉ & SOINS (4)
  {
    slug: "huile-argan-bio-cosmetique-100ml",
    sku: "ZMZ-BS-001",
    barcode: "6111000003016",
    categorySlug: "beaute-soins",
    brand: "SoussPure",
    titleFr: "Huile d'Argan Bio Pure Pressée à Froid — 100 ml",
    titleAr: "زيت الأركان العضوي النقي معصور على البارد — 100 مل",
    titleEn: "Pure Organic Cold-Pressed Argan Oil — 100 ml",
    descriptionFr:
      "Récoltée et pressée dans la région de Souss-Massa, conditionnée en flacon verre ambré anti-UV avec pipette compte-gouttes. Visage, cheveux et ongles.",
    descriptionAr:
      "زيت أركان أصلي من سوس ماسة في قارورة زجاجية داكنة مع قطارة للعناية بالبشرة والشعر والأظافر.",
    descriptionEn:
      "Harvested and cold-pressed in Souss-Massa, bottled in UV-protective amber glass with precision dropper.",
    specs: [
      { label: "Origine", value: "Taroudant / Souss-Massa, Maroc" },
      { label: "Contenance", value: "100 ml" },
      { label: "Composition", value: "100% Argania Spinosa Kernel Oil" },
    ],
    tags: ["argan", "bio", "soin", "maroc"],
    ratingAvg: 4.9,
    reviewCount: 215,
    isFeatured: true,
    isDeal: false,
    soldCount: 492,
    accent: "#B45309",
    motif: "BOTTLE",
    variants: [
      { sku: "ZMZ-BS-001-100", label: "Flacon 100 ml", size: "100 ml", priceCentimes: 16900, compareAtPriceCentimes: 21900, stockQty: 40, isDefault: true },
      { sku: "ZMZ-BS-001-200", label: "Format Familial 200 ml", size: "200 ml", priceCentimes: 28900, compareAtPriceCentimes: 36900, stockQty: 16 },
    ],
  },
  {
    slug: "brosse-soufflante-ionique-5-en-1",
    sku: "ZMZ-BS-002",
    barcode: "6111000003023",
    categorySlug: "beaute-soins",
    brand: "LuxeHair",
    titleFr: "Brosse Soufflante Ionique 5-en-1 — Brushing Sans Frisottis",
    titleAr: "فرشاة تجفيف وتصفيف الشعر الأيونية 5 في 1",
    titleEn: "5-in-1 Ionic Hot Air Brush Styler",
    descriptionFr:
      "Séchez, lissez, donnez du volume ou bouclez en un seul geste. 3 niveaux de température et revêtement céramique protecteur.",
    descriptionAr:
      "جفف، صفف وامنح شعرك حجماً ولمعاناً بأداة واحدة مع 3 مستويات حرارة وطبقة سيراميك.",
    descriptionEn:
      "Dry, smooth, volumize, or curl with one tool featuring 3 heat settings and protective ceramic coating.",
    specs: [
      { label: "Puissance", value: "1000W" },
      { label: "Embouts", value: "5 têtes interchangeables" },
      { label: "Cordon", value: "Rotatif 360° (2 m)" },
    ],
    tags: ["coiffure", "brosse", "cheveux", "beaute"],
    ratingAvg: 4.5,
    reviewCount: 68,
    isFeatured: false,
    isDeal: true,
    soldCount: 205,
    accent: "#D97706",
    motif: "BRUSH",
    variants: [
      { sku: "ZMZ-BS-002-GLD", label: "Champagne / Rose Gold", color: "Or Rose", priceCentimes: 29900, compareAtPriceCentimes: 42900, stockQty: 11, isDefault: true },
    ],
  },
  {
    slug: "serum-vitamine-c-eclat-30ml",
    sku: "ZMZ-BS-003",
    barcode: "6111000003030",
    categorySlug: "beaute-soins",
    brand: "DermaAtlas",
    titleFr: "Sérum Vitamine C 15% + Acide Hyaluronique — 30 ml",
    titleAr: "سيروم فيتامين سي 15% مع حمض الهيالورونيك — 30 مل",
    titleEn: "Vitamin C 15% + Hyaluronic Acid Glow Serum — 30 ml",
    descriptionFr:
      "Formule légère non grasse qui unifie le teint, atténue les taches pigmentaires et hydrate intensément au quotidien.",
    descriptionAr:
      "تركيبة خفيفة غير دهنية لتوحيد لون البشرة، تقليل البقع ومنح ترطيب عميق.",
    descriptionEn:
      "Lightweight non-greasy formula targeting uneven tone, dark spots, and daily hydration.",
    specs: [
      { label: "Actifs", value: "Vitamine C 15%, Vitamine E, HA" },
      { label: "Type de peau", value: "Tous types de peaux" },
      { label: "Contenance", value: "30 ml" },
    ],
    tags: ["serum", "visage", "vitamine-c", "skincare"],
    ratingAvg: 4.6,
    reviewCount: 49,
    isFeatured: false,
    isDeal: false,
    soldCount: 156,
    accent: "#EA580C",
    motif: "SERUM",
    variants: [
      { sku: "ZMZ-BS-003-30", label: "Flacon 30 ml", size: "30 ml", priceCentimes: 14900, compareAtPriceCentimes: 19900, stockQty: 4, lowStockThreshold: 5, isDefault: true },
    ],
  },
  {
    slug: "tondeuse-barbe-precision-usb",
    sku: "ZMZ-BS-004",
    barcode: "6111000003047",
    categorySlug: "beaute-soins",
    brand: "BladePro",
    titleFr: "Tondeuse Barbe & Cheveux de Précision — Corps Métallique USB",
    titleAr: "ماكينة حلاقة وتحديد اللحية الاحترافية القابلة للشحن",
    titleEn: "Precision Cordless Beard & Hair Trimmer — USB-C",
    descriptionFr:
      "Lame en T en acier carbone pour des contours nets, batterie 180 minutes et 4 sabots de coupe (1,5 à 4 mm).",
    descriptionAr:
      "شفرة حادة من الفولاذ الكربوني لتحديد دقيق، بطارية حتى 180 دقيقة و4 أمشاط.",
    descriptionEn:
      "Sharp carbon-steel T-blade for crisp edges, 180-minute runtime, and 4 precision guide combs.",
    specs: [
      { label: "Autonomie", value: "180 min" },
      { label: "Sabots", value: "1.5 / 2 / 3 / 4 mm" },
      { label: "Recharge", value: "USB-C" },
    ],
    tags: ["tondeuse", "homme", "barbe"],
    ratingAvg: 4.4,
    reviewCount: 77,
    isFeatured: false,
    isDeal: false,
    soldCount: 191,
    accent: "#78350F",
    motif: "TRIM",
    variants: [
      { sku: "ZMZ-BS-004-BLK", label: "Noir / Bronze", color: "Noir", priceCentimes: 17900, stockQty: 22, isDefault: true },
    ],
  },

  // 4. MODE & ACCESSOIRES (4)
  {
    slug: "sac-a-dos-urbain-impermeable-pc-15",
    sku: "ZMZ-MA-001",
    barcode: "6111000004013",
    categorySlug: "mode-accessoires",
    brand: "NomadMA",
    titleFr: "Sac à Dos Urbain Imperméable — PC 15,6\" & Port USB",
    titleAr: "حقيبة ظهر عصرية مقاومة للماء للحاسوب المحمول 15.6 بوصة",
    titleEn: "Waterproof Urban Laptop Backpack — 15.6\" & USB Port",
    descriptionFr:
      "Tissu Oxford déperlant haute densité, compartiment matelassé pour ordinateur 15,6 pouces, poche antivol dorsale et sangle valise.",
    descriptionAr:
      "قماش مقاوم للماء، قسم مبطن للحاسوب المحمول، جيب سري ضد السرقة وحزام لتثبيتها على حقيبة السفر.",
    descriptionEn:
      "High-density water-repellent Oxford fabric, padded 15.6-inch laptop sleeve, hidden anti-theft pocket, and luggage strap.",
    specs: [
      { label: "Capacité", value: "24 Litres" },
      { label: "Compatibilité", value: "PC jusqu'à 15,6\"" },
      { label: "Matière", value: "Oxford déperlant" },
    ],
    tags: ["sac", "pc", "voyage", "urbain"],
    ratingAvg: 4.8,
    reviewCount: 112,
    isFeatured: true,
    isDeal: true,
    soldCount: 278,
    accent: "#334155",
    motif: "BAG",
    variants: [
      { sku: "ZMZ-MA-001-GRY", label: "Gris Anthracite", color: "Gris", priceCentimes: 27900, compareAtPriceCentimes: 35900, stockQty: 20, isDefault: true },
      { sku: "ZMZ-MA-001-BLK", label: "Noir Profond", color: "Noir", priceCentimes: 27900, compareAtPriceCentimes: 35900, stockQty: 17 },
    ],
  },
  {
    slug: "lunettes-soleil-polarisees-uv400",
    sku: "ZMZ-MA-002",
    barcode: "6111000004020",
    categorySlug: "mode-accessoires",
    brand: "SolRif",
    titleFr: "Lunettes de Soleil Polarisées UV400 — Monture Légère",
    titleAr: "نظارات شمسية مستقطبة UV400 بإطار خفيف",
    titleEn: "Polarized UV400 Sunglasses — Lightweight Frame",
    descriptionFr:
      "Verres polarisés antireflets idéaux pour la conduite sous le soleil marocain. Livrées avec étui rigide et chiffon microfibre.",
    descriptionAr:
      "عدسات مستقطبة مضادة للانعكاس مثالية للقيادة، تأتي مع علبة صلبة ومنديل تنظيف.",
    descriptionEn:
      "Anti-glare polarized lenses ideal for bright coastal and highway driving. Includes hard case and cloth.",
    specs: [
      { label: "Protection", value: "100% UVA / UVB (UV400)" },
      { label: "Poids", value: "24 g" },
      { label: "Accessoires", value: "Étui rigide + chiffon" },
    ],
    tags: ["lunettes", "soleil", "mode"],
    ratingAvg: 4.5,
    reviewCount: 44,
    isFeatured: false,
    isDeal: false,
    soldCount: 152,
    accent: "#475569",
    motif: "GLASSES",
    variants: [
      { sku: "ZMZ-MA-002-BLK", label: "Noir Classic", color: "Noir", priceCentimes: 15900, stockQty: 28, isDefault: true },
      { sku: "ZMZ-MA-002-TOR", label: "Écaille Havane", color: "Marron", priceCentimes: 16900, stockQty: 9 },
    ],
  },
  {
    slug: "portefeuille-cuir-veritable-rfid",
    sku: "ZMZ-MA-003",
    barcode: "6111000004037",
    categorySlug: "mode-accessoires",
    brand: "FèsLeather",
    titleFr: "Portefeuille Cuir Véritable Slim — Protection RFID",
    titleAr: "محفظة جلد طبيعي رفيعة بحماية RFID",
    titleEn: "Slim Genuine Leather Wallet — RFID Blocking",
    descriptionFr:
      "Conception compacte pouvant accueillir 8 cartes, billets et poche monnaie discrète, livrée dans une boîte cadeau élégante.",
    descriptionAr:
      "تصميم أنيق وخفيف يتسع لـ8 بطاقات وأوراق نقدية، تأتي داخل علبة هدايا فاخرة.",
    descriptionEn:
      "Slim silhouette holding 8 cards, bills, and discreet coin pocket, presented in a gift box.",
    specs: [
      { label: "Matière", value: "Cuir pleine fleur" },
      { label: "Sécurité", value: "Doublure anti-RFID" },
      { label: "Dimensions", value: "10,5 × 8 × 1,2 cm" },
    ],
    tags: ["cuir", "portefeuille", "cadeau"],
    ratingAvg: 4.8,
    reviewCount: 63,
    isFeatured: false,
    isDeal: false,
    soldCount: 185,
    accent: "#713F12",
    motif: "WALLET",
    variants: [
      { sku: "ZMZ-MA-003-BRN", label: "Marron Cognac", color: "Marron", priceCentimes: 18900, compareAtPriceCentimes: 24900, stockQty: 15, isDefault: true },
      { sku: "ZMZ-MA-003-BLK", label: "Noir", color: "Noir", priceCentimes: 18900, compareAtPriceCentimes: 24900, stockQty: 12 },
    ],
  },
  {
    slug: "montre-minimaliste-acier-40mm",
    sku: "ZMZ-MA-004",
    barcode: "6111000004044",
    categorySlug: "mode-accessoires",
    brand: "CasablancaTime",
    titleFr: "Montre Analogique Minimaliste 40 mm — Bracelet Acier",
    titleAr: "ساعة يد كلاسيكية 40 ملم بسوار فولاذي",
    titleEn: "Minimalist 40mm Analog Watch — Steel Mesh Strap",
    descriptionFr:
      "Mouvement quartz japonais précis, cadran épuré haute lisibilité et étanchéité 3 ATM pour le quotidien et les occasions.",
    descriptionAr:
      "حركة كوارتز يابانية دقيقة، ميناء أنيق ومقاومة لرذاذ الماء 3 ATM.",
    descriptionEn:
      "Reliable Japanese quartz movement, clean dial, and 3 ATM everyday splash resistance.",
    specs: [
      { label: "Boîtier", value: "40 mm acier inox" },
      { label: "Verre", value: "Minéral durci" },
      { label: "Étanchéité", value: "3 ATM" },
    ],
    tags: ["montre", "mode", "cadeau", "homme"],
    ratingAvg: 4.6,
    reviewCount: 38,
    isFeatured: false,
    isDeal: true,
    soldCount: 121,
    accent: "#1E293B",
    motif: "TIME",
    variants: [
      { sku: "ZMZ-MA-004-SLV", label: "Cadran Blanc / Acier", color: "Argent", priceCentimes: 32900, compareAtPriceCentimes: 44900, stockQty: 0, isDefault: true },
    ],
  },

  // 5. SPORT & FITNESS (4)
  {
    slug: "tapis-yoga-fitness-tpe-8mm",
    sku: "ZMZ-SF-001",
    barcode: "6111000005010",
    categorySlug: "sport-fitness",
    brand: "AtlasFit",
    titleFr: "Tapis de Yoga & Fitness Antidérapant TPE — 8 mm",
    titleAr: "حصيرة يوغا وتمارين مانعة للانزلاق TPE — 8 ملم",
    titleEn: "Non-Slip TPE Yoga & Fitness Mat — 8 mm",
    descriptionFr:
      "Mousse TPE écologique double couche offrant un excellent amorti pour les articulations. Livré avec sangle de transport.",
    descriptionAr:
      "إسفنج TPE مزدوج الطبقات يمنح راحة عالية للمفاصل، يأتي مع حزام حمل.",
    descriptionEn:
      "Dual-layer eco-friendly TPE foam with superior joint cushioning and included carry strap.",
    specs: [
      { label: "Dimensions", value: "183 × 61 cm" },
      { label: "Épaisseur", value: "8 mm" },
      { label: "Matière", value: "TPE sans PVC" },
    ],
    tags: ["yoga", "fitness", "sport", "tapis"],
    ratingAvg: 4.7,
    reviewCount: 79,
    isFeatured: false,
    isDeal: false,
    soldCount: 230,
    accent: "#047857",
    motif: "MAT",
    variants: [
      { sku: "ZMZ-SF-001-GRN", label: "Vert Sauge", color: "Vert", priceCentimes: 19900, compareAtPriceCentimes: 24900, stockQty: 27, isDefault: true },
      { sku: "ZMZ-SF-001-BLK", label: "Noir", color: "Noir", priceCentimes: 19900, compareAtPriceCentimes: 24900, stockQty: 18 },
    ],
  },
  {
    slug: "kit-bandes-resistance-11-pieces",
    sku: "ZMZ-SF-002",
    barcode: "6111000005027",
    categorySlug: "sport-fitness",
    brand: "AtlasFit",
    titleFr: "Kit Élastiques de Musculation 11 Pièces — Jusqu'à 68 kg",
    titleAr: "طقم أربطة مقاومة للتمارين المنزلية 11 قطعة",
    titleEn: "11-Piece Resistance Bands Set — Up to 68 kg",
    descriptionFr:
      "5 tubes en latex naturel combinables avec poignées mousse, sangles de cheville, ancrage de porte et sac de rangement.",
    descriptionAr:
      "5 أربطة مقاومة قابلة للدمج مع مقابض مريحة، أحزمة كاحل ومثبت للباب.",
    descriptionEn:
      "5 stackable natural latex tubes with cushioned handles, ankle straps, door anchor, and carry pouch.",
    specs: [
      { label: "Résistance totale", value: "Jusqu'à 68 kg combinés" },
      { label: "Contenu", value: "5 bandes, 2 poignées, 2 sangles, ancrage, sac" },
    ],
    tags: ["musculation", "elastiques", "fitness", "maison"],
    ratingAvg: 4.6,
    reviewCount: 64,
    isFeatured: true,
    isDeal: true,
    soldCount: 256,
    accent: "#059669",
    motif: "BANDS",
    variants: [
      { sku: "ZMZ-SF-002-SET", label: "Kit Complet 11 pcs", priceCentimes: 17900, compareAtPriceCentimes: 24900, stockQty: 33, isDefault: true },
    ],
  },
  {
    slug: "gourde-isotherme-inox-1l",
    sku: "ZMZ-SF-003",
    barcode: "6111000005034",
    categorySlug: "sport-fitness",
    brand: "HydroPeak",
    titleFr: "Gourde Isotherme Inox Double Paroi — 1 Litre (24h Frais)",
    titleAr: "قارورة حرارية ستانلس ستيل 1 لتر تحفظ البرودة 24 ساعة",
    titleEn: "Double-Wall Insulated Stainless Bottle — 1L",
    descriptionFr:
      "Garde l'eau fraîche 24h et le thé/café chaud 12h. Finition poudrée antidérapante et bouchon étanche garanti sans fuite.",
    descriptionAr:
      "تحفظ الماء بارداً 24 ساعة والمشروبات الساخنة 12 ساعة بغطاء محكم مانع للتسرب.",
    descriptionEn:
      "Keeps drinks cold for 24h or hot for 12h with powder-coated grip and leak-proof lid.",
    specs: [
      { label: "Contenance", value: "1000 ml" },
      { label: "Matériau", value: "Inox 304 double paroi" },
      { label: "Isolation", value: "24h froid / 12h chaud" },
    ],
    tags: ["gourde", "isotherme", "sport", "rando"],
    ratingAvg: 4.8,
    reviewCount: 91,
    isFeatured: false,
    isDeal: false,
    soldCount: 214,
    accent: "#065F46",
    motif: "FLASK",
    variants: [
      { sku: "ZMZ-SF-003-BLK", label: "Noir Mat 1L", color: "Noir", priceCentimes: 16900, stockQty: 25, isDefault: true },
      { sku: "ZMZ-SF-003-NVY", label: "Bleu Nuit 1L", color: "Bleu", priceCentimes: 16900, stockQty: 3, lowStockThreshold: 5 },
    ],
  },
  {
    slug: "corde-a-sauter-roulements-acier",
    sku: "ZMZ-SF-004",
    barcode: "6111000005041",
    categorySlug: "sport-fitness",
    brand: "AtlasFit",
    titleFr: "Corde à Sauter Rapide à Roulements — Câble Ajustable",
    titleAr: "حبل قفز احترافي سريع قابل للتعديل",
    titleEn: "Speed Jump Rope with Ball Bearings — Adjustable",
    descriptionFr:
      "Poignées ergonomiques antidérapantes et câble acier gainé ajustable en secondes pour cardio, boxe et HIIT.",
    descriptionAr:
      "مقابض مريحة مانعة للانزلاق وسلك فولاذي مغلف قابل للتعديل لتمارين الكارديو والملاكمة.",
    descriptionEn:
      "Ergonomic non-slip handles with smooth ball bearings and adjustable coated steel cable for HIIT and boxing.",
    specs: [
      { label: "Longueur", value: "3 m (ajustable)" },
      { label: "Câble", value: "Acier gainé PVC" },
    ],
    tags: ["cardio", "boxe", "corde"],
    ratingAvg: 4.5,
    reviewCount: 33,
    isFeatured: false,
    isDeal: false,
    soldCount: 118,
    accent: "#10B981",
    motif: "ROPE",
    variants: [
      { sku: "ZMZ-SF-004-BLK", label: "Noir / Rouge", priceCentimes: 9900, stockQty: 44, isDefault: true },
    ],
  },

  // 6. AUTO & BRICOLAGE (4)
  {
    slug: "compresseur-air-portable-sans-fil",
    sku: "ZMZ-AB-001",
    barcode: "6111000006017",
    categorySlug: "auto-bricolage",
    brand: "DriveSafe",
    titleFr: "Compresseur d'Air Portable Sans Fil — 150 PSI Numérique",
    titleAr: "مضخة هواء رقمية محمولة للسيارة والدراجة 150 PSI",
    titleEn: "Cordless Portable Tire Inflator — 150 PSI Digital",
    descriptionFr:
      "Gonfle pneus de voiture, moto, vélo et ballons avec arrêt automatique à la pression choisie. Lampe LED d'urgence intégrée.",
    descriptionAr:
      "مثالية لإطارات السيارة، الدراجة والكرات مع توقف تلقائي عند الضغط المحدد ومصباح طوارئ LED.",
    descriptionEn:
      "Inflate car, motorcycle, bike tires, and balls with auto shut-off at target PSI plus emergency LED light.",
    specs: [
      { label: "Pression max", value: "150 PSI (10,3 bar)" },
      { label: "Batterie", value: "4000 mAh USB-C" },
      { label: "Embouts", value: "4 adaptateurs inclus" },
    ],
    tags: ["auto", "compresseur", "pneu", "voyage"],
    ratingAvg: 4.8,
    reviewCount: 103,
    isFeatured: true,
    isDeal: true,
    soldCount: 247,
    accent: "#475569",
    motif: "PUMP",
    variants: [
      { sku: "ZMZ-AB-001-BLK", label: "Noir 150 PSI", color: "Noir", priceCentimes: 34900, compareAtPriceCentimes: 44900, stockQty: 14, isDefault: true },
    ],
  },
  {
    slug: "support-telephone-voiture-magsafe",
    sku: "ZMZ-AB-002",
    barcode: "6111000006024",
    categorySlug: "auto-bricolage",
    brand: "DriveSafe",
    titleFr: "Support Téléphone Voiture Magnétique — Grille d'Aération",
    titleAr: "حامل هاتف مغناطيسي قوي للسيارة",
    titleEn: "Magnetic Car Phone Mount — Air Vent Lock",
    descriptionFr:
      "Aimants néodyme haute puissance assurant un maintien ferme même sur routes accidentées. Rotation 360° d'une seule main.",
    descriptionAr:
      "مغناطيس قوي يثبت الهاتف بإحكام مع إمكانية الدوران 360 درجة بيد واحدة.",
    descriptionEn:
      "Strong neodymium magnets hold phones securely over bumpy roads with 360° one-hand adjustment.",
    specs: [
      { label: "Fixation", value: "Crochet grille acier" },
      { label: "Compatibilité", value: "MagSafe + 2 anneaux inclus" },
    ],
    tags: ["auto", "support", "telephone"],
    ratingAvg: 4.6,
    reviewCount: 87,
    isFeatured: false,
    isDeal: false,
    soldCount: 295,
    accent: "#334155",
    motif: "MOUNT",
    variants: [
      { sku: "ZMZ-AB-002-BLK", label: "Noir Aluminium", priceCentimes: 11900, compareAtPriceCentimes: 15900, stockQty: 38, isDefault: true },
    ],
  },
  {
    slug: "coffret-tournevis-precision-48-en-1",
    sku: "ZMZ-AB-003",
    barcode: "6111000006031",
    categorySlug: "auto-bricolage",
    brand: "CraftPro",
    titleFr: "Coffret Tournevis de Précision Magnétique 48-en-1",
    titleAr: "طقم مفكات دقيقة مغناطيسية 48 في 1",
    titleEn: "48-in-1 Magnetic Precision Screwdriver Set",
    descriptionFr:
      "Embouts acier S2 ultra-résistant dans un boîtier aluminium coulissant. Indispensable pour smartphones, PC, lunettes et petit bricolage.",
    descriptionAr:
      "رؤوس فولاذية S2 عالية المتانة داخل علبة ألمنيوم أنيقة لإصلاح الهواتف والحواسيب.",
    descriptionEn:
      "Hardened S2 steel bits housed in a sleek pop-up aluminum case for phones, laptops, glasses, and gadgets.",
    specs: [
      { label: "Acier", value: "S2 trempé" },
      { label: "Embouts", value: "48 pièces magnétiques" },
      { label: "Boîtier", value: "Aluminium anodisé" },
    ],
    tags: ["bricolage", "outils", "tournevis"],
    ratingAvg: 4.9,
    reviewCount: 72,
    isFeatured: false,
    isDeal: false,
    soldCount: 162,
    accent: "#64748B",
    motif: "TOOLS",
    variants: [
      { sku: "ZMZ-AB-003-GRY", label: "Gris Aluminium", priceCentimes: 18900, stockQty: 21, isDefault: true },
    ],
  },
  {
    slug: "aspirateur-voiture-sans-fil-12000pa",
    sku: "ZMZ-AB-004",
    barcode: "6111000006048",
    categorySlug: "auto-bricolage",
    brand: "DriveSafe",
    titleFr: "Aspirateur Voiture Sans Fil 12 000 Pa — Filtre HEPA",
    titleAr: "مكنسة سيارة لاسلكية قوية 12000Pa مع فلتر HEPA",
    titleEn: "Cordless Car Vacuum Cleaner 12,000 Pa — HEPA Filter",
    descriptionFr:
      "Aspiration cyclonique puissante pour sable, poussière et miettes dans l'habitacle. Filtre HEPA lavable et 3 embouts dédiés.",
    descriptionAr:
      "شفط قوي للغبار والرمل داخل السيارة مع فلتر HEPA قابل للغسل و3 رؤوس تنظيف.",
    descriptionEn:
      "Cyclonic suction lifts sand, dust, and crumbs easily with washable HEPA filter and 3 attachments.",
    specs: [
      { label: "Aspiration", value: "12 000 Pa" },
      { label: "Autonomie", value: "25 min (USB-C)" },
      { label: "Filtre", value: "HEPA lavable" },
    ],
    tags: ["auto", "aspirateur", "nettoyage"],
    ratingAvg: 4.5,
    reviewCount: 51,
    isFeatured: false,
    isDeal: true,
    soldCount: 149,
    accent: "#1E293B",
    motif: "VAC",
    variants: [
      { sku: "ZMZ-AB-004-BLK", label: "Noir 12000 Pa", priceCentimes: 28900, compareAtPriceCentimes: 37900, stockQty: 2, lowStockThreshold: 5, isDefault: true },
    ],
  },
];

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function buildProductSvg(title: string, brand: string, motif: string, accent: string): string {
  const safeBrand = escapeXml(brand.toUpperCase());
  const safeMotif = escapeXml(motif.toUpperCase());
  const safeTitle = escapeXml(title.length > 34 ? `${title.slice(0, 31)}...` : title);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="#FFFFFF"/>
  <rect x="24" y="24" width="552" height="552" rx="16" fill="#F7F8F8" stroke="#EAEDED" stroke-width="2"/>
  <circle cx="300" cy="260" r="132" fill="#FFFFFF" stroke="#D5D9D9" stroke-width="2"/>
  <rect x="220" y="185" width="160" height="150" rx="24" fill="${accent}" fill-opacity="0.10" stroke="${accent}" stroke-width="3"/>
  <text x="300" y="255" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="800" fill="${accent}" letter-spacing="2">${safeMotif}</text>
  <rect x="245" y="280" width="110" height="6" rx="3" fill="${accent}" fill-opacity="0.35"/>
  <text x="300" y="452" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" fill="#565959" letter-spacing="3">${safeBrand}</text>
  <text x="300" y="486" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" fill="#0F1111">${safeTitle}</text>
  <text x="300" y="534" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600" fill="#888C8C" letter-spacing="2">ZAMAZOR · MAROC</text>
</svg>`;
}

function buildCategorySvg(label: string, accent: string): string {
  const safeLabel = escapeXml(label);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
  <rect width="400" height="300" fill="#F7F8F8"/>
  <circle cx="200" cy="126" r="64" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-width="2.5"/>
  <circle cx="200" cy="126" r="24" fill="${accent}" fill-opacity="0.28"/>
  <text x="200" y="232" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" fill="#0F1111">${safeLabel}</text>
  <text x="200" y="260" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" fill="#565959" letter-spacing="2">ZAMAZOR</text>
</svg>`;
}

async function ensureLocalSeedAssets() {
  const productsDir = path.resolve(process.cwd(), "public/products");
  const categoriesDir = path.resolve(process.cwd(), "public/categories");
  await mkdir(productsDir, { recursive: true });
  await mkdir(categoriesDir, { recursive: true });

  await writeFile(
    path.join(productsDir, "placeholder.svg"),
    buildProductSvg("Produit Zamazor", "Zamazor", "ITEM", "#334155"),
    "utf8",
  );

  for (const cat of CATEGORIES) {
    await writeFile(
      path.join(categoriesDir, `${cat.slug}.svg`),
      buildCategorySvg(cat.nameFr, cat.accent),
      "utf8",
    );
  }

  for (const product of PRODUCTS) {
    await writeFile(
      path.join(productsDir, `${product.slug}.svg`),
      buildProductSvg(product.titleFr, product.brand, product.motif, product.accent),
      "utf8",
    );
  }
}

async function seedAdminUser() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME?.trim() || "Zamazor Admin";

  if (!email || !password) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in production.");
    }
    console.warn(
      "[seed] Skipping admin user creation because ADMIN_EMAIL or ADMIN_PASSWORD is not set in env.",
    );
    return null;
  }

  if (password.length < 10) {
    throw new Error("ADMIN_PASSWORD must be at least 10 characters long.");
  }

  const passwordHash = await hashPassword(password);
  return prisma.user.upsert({
    where: { email },
    create: {
      email,
      passwordHash,
      fullName,
      phoneNormalized: "+212600000000",
      role: Role.ADMIN,
    },
    update: {
      fullName,
      role: Role.ADMIN,
      passwordHash,
    },
  });
}

async function main() {
  console.log("[seed] Generating local SVG merchandising assets...");
  await ensureLocalSeedAssets();

  console.log("[seed] Seeding Moroccan shipping zones...");
  for (const zone of Object.values(SHIPPING_ZONE_DEFAULTS)) {
    await prisma.shippingZoneRule.upsert({
      where: { code: zone.code },
      create: {
        code: zone.code,
        labelFr: zone.labelFr,
        labelAr: zone.labelAr,
        labelEn: zone.labelEn,
        cities: [...zone.cities],
        feeCentimes: zone.feeCentimes,
        etaDays: zone.etaDays,
        isDefault: zone.code === "ZONE_3",
      },
      update: {
        labelFr: zone.labelFr,
        labelAr: zone.labelAr,
        labelEn: zone.labelEn,
        cities: [...zone.cities],
        feeCentimes: zone.feeCentimes,
        etaDays: zone.etaDays,
        isDefault: zone.code === "ZONE_3",
      },
    });
  }

  console.log("[seed] Seeding coupon ZAMAZOR10...");
  await prisma.coupon.upsert({
    where: { code: "ZAMAZOR10" },
    create: {
      code: "ZAMAZOR10",
      description: "10% de remise dès 200.00 DH d'achat",
      type: DiscountType.PERCENTAGE,
      value: 10,
      minSubtotalCentimes: 20000,
      isActive: true,
    },
    update: {
      description: "10% de remise dès 200.00 DH d'achat",
      type: DiscountType.PERCENTAGE,
      value: 10,
      minSubtotalCentimes: 20000,
      isActive: true,
    },
  });

  console.log("[seed] Seeding categories...");
  const categoryIdBySlug = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: {
        slug: cat.slug,
        nameFr: cat.nameFr,
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        descriptionFr: cat.descriptionFr,
        descriptionAr: cat.descriptionAr,
        descriptionEn: cat.descriptionEn,
        imageUrl: `/categories/${cat.slug}.svg`,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      update: {
        nameFr: cat.nameFr,
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        descriptionFr: cat.descriptionFr,
        descriptionAr: cat.descriptionAr,
        descriptionEn: cat.descriptionEn,
        imageUrl: `/categories/${cat.slug}.svg`,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
    });
    categoryIdBySlug.set(cat.slug, saved.id);
  }

  console.log(`[seed] Seeding ${PRODUCTS.length} products with variants...`);
  for (const prod of PRODUCTS) {
    const categoryId = categoryIdBySlug.get(prod.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category ${prod.categorySlug}`);
    }
    const defaultVariant = prod.variants.find((v) => v.isDefault) ?? prod.variants[0];
    if (!defaultVariant) {
      throw new Error(`Product ${prod.slug} must have at least one variant`);
    }

    const savedProduct = await prisma.product.upsert({
      where: { slug: prod.slug },
      create: {
        slug: prod.slug,
        sku: prod.sku,
        barcode: prod.barcode,
        categoryId,
        brand: prod.brand,
        titleFr: prod.titleFr,
        titleAr: prod.titleAr,
        titleEn: prod.titleEn,
        descriptionFr: prod.descriptionFr,
        descriptionAr: prod.descriptionAr,
        descriptionEn: prod.descriptionEn,
        specsJson: prod.specs,
        tags: prod.tags,
        basePriceCentimes: defaultVariant.priceCentimes,
        compareAtPriceCentimes: defaultVariant.compareAtPriceCentimes ?? null,
        ratingAvg: prod.ratingAvg,
        reviewCount: prod.reviewCount,
        isFeatured: prod.isFeatured,
        isDeal: prod.isDeal,
        isActive: true,
        isArchived: false,
        soldCount: prod.soldCount,
      },
      update: {
        categoryId,
        brand: prod.brand,
        titleFr: prod.titleFr,
        titleAr: prod.titleAr,
        titleEn: prod.titleEn,
        descriptionFr: prod.descriptionFr,
        descriptionAr: prod.descriptionAr,
        descriptionEn: prod.descriptionEn,
        specsJson: prod.specs,
        tags: prod.tags,
        basePriceCentimes: defaultVariant.priceCentimes,
        compareAtPriceCentimes: defaultVariant.compareAtPriceCentimes ?? null,
        isFeatured: prod.isFeatured,
        isDeal: prod.isDeal,
        isActive: true,
        isArchived: false,
      },
    });

    const imageCount = await prisma.productImage.count({
      where: { productId: savedProduct.id },
    });
    if (imageCount === 0) {
      await prisma.productImage.create({
        data: {
          productId: savedProduct.id,
          url: `/products/${prod.slug}.svg`,
          alt: prod.titleFr,
          sortOrder: 0,
          isPrimary: true,
        },
      });
    }

    for (const variant of prod.variants) {
      const existingVariant = await prisma.productVariant.findUnique({
        where: { sku: variant.sku },
      });
      if (!existingVariant) {
        const created = await prisma.productVariant.create({
          data: {
            productId: savedProduct.id,
            sku: variant.sku,
            label: variant.label,
            color: variant.color ?? null,
            size: variant.size ?? null,
            spec: variant.spec ?? null,
            priceCentimes: variant.priceCentimes,
            compareAtPriceCentimes: variant.compareAtPriceCentimes ?? null,
            stockQty: variant.stockQty,
            lowStockThreshold: variant.lowStockThreshold ?? 5,
            isDefault: Boolean(variant.isDefault),
            isActive: true,
          },
        });
        await prisma.inventoryMovement.create({
          data: {
            variantId: created.id,
            delta: variant.stockQty,
            reason: StockReason.INITIAL_SEED,
            note: "Stock initial catalogue Zamazor",
          },
        });
      }
    }

    const reviewCount = await prisma.review.count({
      where: { productId: savedProduct.id },
    });
    if (reviewCount === 0) {
      await prisma.review.createMany({
        data: [
          {
            productId: savedProduct.id,
            authorName: "Youssef E.",
            rating: 5,
            title: "Livraison rapide et produit conforme",
            body: "Reçu en 24h à Casablanca, paiement à la livraison très pratique. Qualité conforme à la description.",
            isVerified: true,
          },
          {
            productId: savedProduct.id,
            authorName: "Salma B.",
            rating: 4,
            title: "Très bon rapport qualité-prix",
            body: "Confirmation rapide sur WhatsApp et emballage soigné. Je recommande Zamazor.",
            isVerified: true,
          },
        ],
      });
    }
  }

  console.log("[seed] Seeding admin user from env...");
  const admin = await seedAdminUser();

  // Sample orders for immediate /admin KPI & guest lookup testing
  const airFryer = await prisma.product.findUnique({
    where: { slug: "air-fryer-digital-5-5l" },
    include: { variants: true },
  });
  const earbuds = await prisma.product.findUnique({
    where: { slug: "ecouteurs-anc-pro-x2" },
    include: { variants: true },
  });

  if (airFryer?.variants[0] && !(await prisma.order.findUnique({ where: { code: "ZMZ-2026-100001" } }))) {
    const v = airFryer.variants[0];
    await prisma.order.create({
      data: {
        code: "ZMZ-2026-100001",
        idempotencyKey: "seed-order-zmz-2026-100001",
        customerName: "Amine Benali",
        customerPhone: "+212661234567",
        city: "Meknès",
        neighborhood: "Hamria",
        streetAddress: "Avenue Hassan II, Imm 14, Appt 5",
        shippingZoneCode: "ZONE_1",
        status: OrderStatus.PENDING,
        paymentMethod: PaymentMethod.COD,
        codStatus: CodCollectionStatus.UNPAID,
        subtotalCentimes: v.priceCentimes,
        discountCentimes: 0,
        shippingCentimes: 0,
        totalCentimes: v.priceCentimes,
        freeShippingApplied: true,
        items: {
          create: {
            productId: airFryer.id,
            variantId: v.id,
            productSlugSnapshot: airFryer.slug,
            titleSnapshot: airFryer.titleFr,
            variantLabelSnapshot: v.label,
            skuSnapshot: v.sku,
            imageSnapshot: `/products/${airFryer.slug}.svg`,
            unitPriceCentimes: v.priceCentimes,
            quantity: 1,
            lineTotalCentimes: v.priceCentimes,
          },
        },
        auditLogs: {
          create: {
            actorId: admin?.id ?? null,
            actorRole: "GUEST",
            toStatus: OrderStatus.PENDING,
            toCodStatus: CodCollectionStatus.UNPAID,
            note: "Commande de démonstration en attente de confirmation WhatsApp.",
          },
        },
      },
    });
  }

  if (earbuds?.variants[0] && !(await prisma.order.findUnique({ where: { code: "ZMZ-2026-100002" } }))) {
    const v = earbuds.variants[0];
    const subtotal = v.priceCentimes;
    const shipping = 2500;
    await prisma.order.create({
      data: {
        code: "ZMZ-2026-100002",
        idempotencyKey: "seed-order-zmz-2026-100002",
        customerName: "Kenza Idrissi",
        customerPhone: "+212670987654",
        city: "Casablanca",
        neighborhood: "Maarif",
        streetAddress: "Rue Jean Jaurès, Résidence Atlas",
        shippingZoneCode: "ZONE_1",
        status: OrderStatus.DELIVERED,
        paymentMethod: PaymentMethod.COD,
        codStatus: CodCollectionStatus.COLLECTED,
        subtotalCentimes: subtotal,
        discountCentimes: 0,
        shippingCentimes: shipping,
        totalCentimes: subtotal + shipping,
        freeShippingApplied: false,
        confirmedAt: new Date(Date.now() - 3 * 86400_000),
        shippedAt: new Date(Date.now() - 2 * 86400_000),
        deliveredAt: new Date(Date.now() - 86400_000),
        items: {
          create: {
            productId: earbuds.id,
            variantId: v.id,
            productSlugSnapshot: earbuds.slug,
            titleSnapshot: earbuds.titleFr,
            variantLabelSnapshot: v.label,
            skuSnapshot: v.sku,
            imageSnapshot: `/products/${earbuds.slug}.svg`,
            unitPriceCentimes: v.priceCentimes,
            quantity: 1,
            lineTotalCentimes: subtotal,
          },
        },
        auditLogs: {
          createMany: {
            data: [
              {
                actorId: admin?.id ?? null,
                actorRole: "GUEST",
                toStatus: OrderStatus.PENDING,
                toCodStatus: CodCollectionStatus.UNPAID,
                note: "Commande COD créée.",
              },
              {
                actorId: admin?.id ?? null,
                actorRole: "ADMIN",
                fromStatus: OrderStatus.PENDING,
                toStatus: OrderStatus.DELIVERED,
                fromCodStatus: CodCollectionStatus.UNPAID,
                toCodStatus: CodCollectionStatus.COLLECTED,
                note: "Colis livré et montant encaissé par le livreur.",
              },
            ],
          },
        },
      },
    });
  }

  console.log("[seed] Zamazor seed completed cleanly.");
}

main()
  .catch((err: unknown) => {
    console.error("[seed] Fatal error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
