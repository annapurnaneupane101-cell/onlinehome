import { pickLocalized, type Locale } from "@onlinehome/i18n";

const LOCATION_NE_MAP: Record<string, string> = {
  kathmandu: "काठमाडौं",
  lalitpur: "ललितपुर",
  bhaktapur: "भक्तपुर",
  pokhara: "पोखरा",
  biratnagar: "विराटनगर",
  birgunj: "वीरगन्ज",
  butwal: "बुटवल",
  dharan: "धरान",
  chitwan: "चितवन",
  bharatpur: "भरतपुर",
  hetauda: "हेटौंडा",
  janakpur: "जनकपुर",
  nepalgunj: "नेपालगन्ज",
  dhangadhi: "धनगढी",
  itahari: "इटहरी",
  damak: "दमक",
  kalanki: "कलंकी",
  baneshwor: "बानेश्वर",
  "new baneshwor": "नयाँ बानेश्वर",
  koteshwor: "कोटेश्वर",
  chabahil: "चाबहिल",
  maharajgunj: "महाराजगन्ज",
  balaju: "बालाजु",
  gongabu: "गोंगबु",
  thamel: "ठमेल",
  putalisadak: "पुतलीसडक",
  lazimpat: "लाजिम्पाट",
  jawalakhel: "जावलाखेल",
  kumaripati: "कुमारीपाटी",
  satdobato: "सातदोबाटो",
  patan: "पाटन",
  bouddha: "बौद्ध",
  jorpati: "जोरपाटी",
  swoyambhu: "स्वयम्भू",
  kirtipur: "कीर्तिपुर",
  pepsicola: "पेप्सीकोला",
  tinkune: "तीनकुने",
  sinamangal: "सिनामंगल",
  maitidevi: "मैतीदेवी",
  dillibazar: "डिल्लीबजार",
  tripureshwor: "त्रिपुरेश्वर",
  kupondole: "कुपण्डोल",
  pulchowk: "पुल्चोक",
  sanepa: "सानेपा",
  imadol: "इमाडोल",
  nepal: "नेपाल",
  remote: "रिमोट",
};

const TITLE_NE_PHRASES: Array<[RegExp, string]> = [
  [/\bjunior accountant\b/gi, "जुनियर लेखापाल"],
  [/\bsenior accountant\b/gi, "सिनियर लेखापाल"],
  [/\baccountant\b/gi, "लेखापाल"],
  [/\breceptionist\b/gi, "रिसेप्सनिस्ट"],
  [/\bfront desk\b/gi, "फ्रन्ट डेस्क"],
  [/\boffice assistant\b/gi, "अफिस सहायक"],
  [/\boffice helper\b/gi, "अफिस सहयोगी"],
  [/\bdelivery rider\b/gi, "डेलिभरी राइडर"],
  [/\bdelivery boy\b/gi, "डेलिभरी ब्वाय"],
  [/\bdriver\b/gi, "ड्राइभर"],
  [/\bbarista\b/gi, "बारिस्ता"],
  [/\bwaiter\b/gi, "वेटर"],
  [/\bwaitress\b/gi, "वेट्रेस"],
  [/\bhead chef\b/gi, "मुख्य सेफ"],
  [/\bchef\b/gi, "सेफ"],
  [/\bcook\b/gi, "भान्से"],
  [/\bkitchen helper\b/gi, "किचन सहयोगी"],
  [/\bhousekeeping\b/gi, "हाउसकिपिङ"],
  [/\bcleaner\b/gi, "सरसफाइ कर्मचारी"],
  [/\bsecurity guard\b/gi, "सुरक्षा गार्ड"],
  [/\bsales executive\b/gi, "बिक्री प्रतिनिधि"],
  [/\bsales officer\b/gi, "बिक्री अधिकृत"],
  [/\bsales\b/gi, "बिक्री"],
  [/\bmarketing\b/gi, "मार्केटिङ"],
  [/\bcashier\b/gi, "क्यासियर"],
  [/\bstore ?keeper\b/gi, "स्टोर किपर"],
  [/\bsoftware engineer\b/gi, "सफ्टवेयर इन्जिनियर"],
  [/\bsoftware developer\b/gi, "सफ्टवेयर डेभलपर"],
  [/\bweb developer\b/gi, "वेब डेभलपर"],
  [/\bgraphic designer\b/gi, "ग्राफिक डिजाइनर"],
  [/\bteacher\b/gi, "शिक्षक"],
  [/\bnurse\b/gi, "नर्स"],
  [/\bcustomer support\b/gi, "ग्राहक सेवा"],
  [/\bmanager\b/gi, "प्रबन्धक"],
  [/\bsupervisor\b/gi, "सुपरभाइजर"],
  [/\btechnician\b/gi, "प्राविधिक"],
  [/\belectrician\b/gi, "इलेक्ट्रिसियन"],
  [/\bplumber\b/gi, "प्लम्बर"],
  [/\binternship\b/gi, "इन्टर्नसिप"],
  [/\bintern\b/gi, "इन्टर्न"],
  [/\bhelper\b/gi, "सहयोगी"],
  [/\bstaff\b/gi, "कर्मचारी"],
];

export function localizeJobTitle(
  titleEn: string,
  titleNe: string | null | undefined,
  locale: Locale,
): string {
  if (locale !== "ne") return titleEn;
  if (titleNe && titleNe.trim().length > 0) return titleNe.trim();
  let out = titleEn;
  for (const [re, ne] of TITLE_NE_PHRASES) {
    out = out.replace(re, ne);
  }
  return out;
}

export function localizeJobLocation(
  locationEn: string | null | undefined,
  locationNe: string | null | undefined,
  locale: Locale,
): string {
  const base = locationEn || "Kathmandu, Nepal";
  if (locale !== "ne") return base;
  if (locationNe && locationNe.trim().length > 0) return locationNe.trim();
  return base
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      const exact = LOCATION_NE_MAP[trimmed.toLowerCase()];
      if (exact) return exact;
      let next = trimmed;
      for (const [en, ne] of Object.entries(LOCATION_NE_MAP)) {
        const re = new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
        next = next.replace(re, ne);
      }
      return next;
    })
    .join(", ");
}

export function localizeJobDescription(
  descEn: string,
  descNe: string | null | undefined,
  locale: Locale,
): string {
  return pickLocalized(descEn, descNe, locale);
}

export function localizeJobType(
  jobType: string | null | undefined,
  title: string | null | undefined,
  locale: Locale,
): string {
  const isIntern =
    jobType?.toLowerCase().includes("intern") ||
    title?.toLowerCase().includes("intern");
  if (isIntern) return locale === "ne" ? "इन्टर्नसिप" : "Internship";

  const norm = (jobType || "full-time").toLowerCase().replace(/_/g, "-");
  if (locale === "ne") {
    if (norm.includes("full")) return "फुल टाइम";
    if (norm.includes("part")) return "पार्ट टाइम";
    if (norm.includes("contract")) return "करार (Contract)";
    if (norm.includes("freelance")) return "फ्रिल्यान्स";
    return "फुल टाइम";
  }

  return norm.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}

export function localizeWorkType(
  workType: string | null | undefined,
  locale: Locale,
): string {
  const norm = (workType || "on-site").toLowerCase().replace(/_/g, "-");
  if (locale === "ne") {
    if (norm.includes("remote")) return "रिमोट";
    if (norm.includes("hybrid")) return "हाइब्रिड";
    return "अफिसमा (On-site)";
  }
  return norm.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}
