export interface MoroccanCityDefinition {
  name: string;
  nameAr: string;
  zoneCode: "ZONE_1" | "ZONE_2" | "ZONE_3";
  aliases: string[];
}

export const SHIPPING_ZONE_DEFAULTS = {
  ZONE_1: {
    code: "ZONE_1",
    feeCentimes: 2500,
    etaDays: "24h - 48h",
    labelFr: "Zone 1 — Axes majeurs",
    labelAr: "المنطقة 1 — المدن الرئيسية",
    labelEn: "Zone 1 — Major Hubs",
    cities: [
      "Casablanca",
      "Rabat",
      "Salé",
      "Temara",
      "Meknès",
      "Fès",
      "Tangier",
      "Marrakech",
      "Kénitra",
    ],
  },
  ZONE_2: {
    code: "ZONE_2",
    feeCentimes: 3500,
    etaDays: "48h - 72h",
    labelFr: "Zone 2 — Villes régionales",
    labelAr: "المنطقة 2 — المدن الجهوية",
    labelEn: "Zone 2 — Regional Cities",
    cities: [
      "Agadir",
      "Oujda",
      "Tétouan",
      "El Jadida",
      "Safi",
      "Mohammedia",
      "Beni Mellal",
      "Nador",
      "Khouribga",
      "Settat",
    ],
  },
  ZONE_3: {
    code: "ZONE_3",
    feeCentimes: 4500,
    etaDays: "3 - 5 jours",
    labelFr: "Zone 3 — Autres villes du Maroc",
    labelAr: "المنطقة 3 — باقي مدن المغرب",
    labelEn: "Zone 3 — Rest of Morocco",
    cities: [
      "Essaouira",
      "Taza",
      "Errachidia",
      "Ouarzazate",
      "Laâyoune",
      "Dakhla",
      "Al Hoceïma",
      "Larache",
      "Ksar El Kébir",
      "Ifrane",
      "Taroudant",
      "Guelmim",
      "Berrechid",
      "Khemisset",
      "Sidi Kacem",
      "Taourirt",
      "Berkane",
      "Tiznit",
      "Tan-Tan",
    ],
  },
} as const;

export const MOROCCAN_CITIES: MoroccanCityDefinition[] = [
  // Zone 1 (25.00 DH)
  { name: "Casablanca", nameAr: "الدار البيضاء", zoneCode: "ZONE_1", aliases: ["casa", "dar el beida"] },
  { name: "Rabat", nameAr: "الرباط", zoneCode: "ZONE_1", aliases: ["ribat"] },
  { name: "Salé", nameAr: "سلا", zoneCode: "ZONE_1", aliases: ["sale", "sala"] },
  { name: "Temara", nameAr: "تمارة", zoneCode: "ZONE_1", aliases: ["temara", "témara"] },
  { name: "Meknès", nameAr: "مكناس", zoneCode: "ZONE_1", aliases: ["meknes"] },
  { name: "Fès", nameAr: "فاس", zoneCode: "ZONE_1", aliases: ["fes", "fez"] },
  { name: "Tangier", nameAr: "طنجة", zoneCode: "ZONE_1", aliases: ["tanger", "tanja"] },
  { name: "Marrakech", nameAr: "مراكش", zoneCode: "ZONE_1", aliases: ["marrakesh", "kesh"] },
  { name: "Kénitra", nameAr: "القنيطرة", zoneCode: "ZONE_1", aliases: ["kenitra"] },

  // Zone 2 (35.00 DH)
  { name: "Agadir", nameAr: "أكادير", zoneCode: "ZONE_2", aliases: ["agadir"] },
  { name: "Oujda", nameAr: "وجدة", zoneCode: "ZONE_2", aliases: ["oujda"] },
  { name: "Tétouan", nameAr: "تطوان", zoneCode: "ZONE_2", aliases: ["tetouan"] },
  { name: "El Jadida", nameAr: "الجديدة", zoneCode: "ZONE_2", aliases: ["eljadida", "jadida"] },
  { name: "Safi", nameAr: "آسفي", zoneCode: "ZONE_2", aliases: ["asfi"] },
  { name: "Mohammedia", nameAr: "المحمدية", zoneCode: "ZONE_2", aliases: ["mohamedia", "fedala"] },
  { name: "Beni Mellal", nameAr: "بني ملال", zoneCode: "ZONE_2", aliases: ["béni mellal", "benimellal"] },
  { name: "Nador", nameAr: "الناظور", zoneCode: "ZONE_2", aliases: ["nador"] },
  { name: "Khouribga", nameAr: "خريبكة", zoneCode: "ZONE_2", aliases: ["khouribga"] },
  { name: "Settat", nameAr: "سطات", zoneCode: "ZONE_2", aliases: ["settat"] },

  // Zone 3 (45.00 DH)
  { name: "Essaouira", nameAr: "الصويرة", zoneCode: "ZONE_3", aliases: ["mogador"] },
  { name: "Taza", nameAr: "تازة", zoneCode: "ZONE_3", aliases: ["taza"] },
  { name: "Errachidia", nameAr: "الرشيدية", zoneCode: "ZONE_3", aliases: ["er-rachidia"] },
  { name: "Ouarzazate", nameAr: "ورزازات", zoneCode: "ZONE_3", aliases: ["ouarzazate"] },
  { name: "Laâyoune", nameAr: "العيون", zoneCode: "ZONE_3", aliases: ["laayoune", "el aaiun"] },
  { name: "Dakhla", nameAr: "الداخلة", zoneCode: "ZONE_3", aliases: ["dakhla"] },
  { name: "Al Hoceïma", nameAr: "الحسيمة", zoneCode: "ZONE_3", aliases: ["al hoceima", "hoceima"] },
  { name: "Larache", nameAr: "العرائش", zoneCode: "ZONE_3", aliases: ["larache"] },
  { name: "Ksar El Kébir", nameAr: "القصر الكبير", zoneCode: "ZONE_3", aliases: ["ksar el kebir"] },
  { name: "Ifrane", nameAr: "إفران", zoneCode: "ZONE_3", aliases: ["ifrane"] },
  { name: "Taroudant", nameAr: "تارودانت", zoneCode: "ZONE_3", aliases: ["taroudant"] },
  { name: "Guelmim", nameAr: "كلميم", zoneCode: "ZONE_3", aliases: ["guelmim"] },
  { name: "Berrechid", nameAr: "برشيد", zoneCode: "ZONE_3", aliases: ["berrechid"] },
  { name: "Khemisset", nameAr: "الخميسات", zoneCode: "ZONE_3", aliases: ["khémisset"] },
  { name: "Sidi Kacem", nameAr: "سيدي قاسم", zoneCode: "ZONE_3", aliases: ["sidi kacem"] },
  { name: "Taourirt", nameAr: "تاوريرت", zoneCode: "ZONE_3", aliases: ["taourirt"] },
  { name: "Berkane", nameAr: "بركان", zoneCode: "ZONE_3", aliases: ["berkane"] },
  { name: "Tiznit", nameAr: "تيزنيت", zoneCode: "ZONE_3", aliases: ["tiznit"] },
  { name: "Tan-Tan", nameAr: "طانطان", zoneCode: "ZONE_3", aliases: ["tantan"] },
];

export function normalizeCityToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, " ");
}

export function resolveCityDefinition(cityInput: string): MoroccanCityDefinition | null {
  const token = normalizeCityToken(cityInput);
  if (!token) return null;

  for (const city of MOROCCAN_CITIES) {
    if (normalizeCityToken(city.name) === token) {
      return city;
    }
    if (city.aliases.some((alias) => normalizeCityToken(alias) === token)) {
      return city;
    }
  }
  return null;
}

export function resolveZoneCodeForCity(cityInput: string): "ZONE_1" | "ZONE_2" | "ZONE_3" {
  const found = resolveCityDefinition(cityInput);
  return found ? found.zoneCode : "ZONE_3";
}

/**
 * Normalizes Moroccan mobile numbers accepted in checkout & lookup:
 * +2126XXXXXXXX, +2127XXXXXXXX, 00212..., 212..., 06XXXXXXXX, 07XXXXXXXX
 * Returns canonical E.164 format (+2126XXXXXXXX / +2127XXXXXXXX) or null.
 */
export function normalizeMoroccanPhone(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s().-]/g, "");
  let digits = cleaned;

  if (digits.startsWith("+")) {
    digits = digits.slice(1);
  }
  if (digits.startsWith("00212")) {
    digits = `212${digits.slice(5)}`;
  }

  // Local format: 06XXXXXXXX or 07XXXXXXXX (10 digits)
  if (/^0[67]\d{8}$/.test(digits)) {
    return `+212${digits.slice(1)}`;
  }

  // International format: 2126XXXXXXXX or 2127XXXXXXXX (12 digits)
  if (/^212[67]\d{8}$/.test(digits)) {
    return `+${digits}`;
  }

  return null;
}

export function formatMoroccanPhoneDisplay(normalized: string): string {
  const match = /^\+212([67])(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(normalized);
  if (!match) return normalized;
  return `+212 ${match[1]}${match[2]} ${match[3]} ${match[4]} ${match[5]}`;
}

export function toWhatsAppDigits(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}
