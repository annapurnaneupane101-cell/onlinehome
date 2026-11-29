const DEVANAGARI_RE = /[\u0900-\u097F]/;

const NEPAL_LOCATION_DICTIONARY: Record<string, string> = {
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
  lubhu: "लुभु",
  "kathmandu valley": "काठमाडौं उपत्यका",
  nepal: "नेपाल",
  remote: "रिमोट (घरबाटै काम)",
};

const NEPAL_JOB_PHRASES: Array<[RegExp, string]> = [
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
  [/\bcook\b/gi, "भान्से (कुक)"],
  [/\bkitchen helper\b/gi, "किचन सहयोगी"],
  [/\bhousekeeping\b/gi, "हाउसकिपिङ"],
  [/\bcleaner\b/gi, "सरसफाइ कर्मचारी"],
  [/\bsecurity guard\b/gi, "सुरक्षा गार्ड"],
  [/\bsales executive\b/gi, "बिक्री प्रतिनिधि"],
  [/\bsales officer\b/gi, "बिक्री अधिकृत"],
  [/\bsales girl\b/gi, "सेल्स गर्ल"],
  [/\bsales boy\b/gi, "सेल्स ब्वाय"],
  [/\bsales\b/gi, "बिक्री (सेल्स)"],
  [/\bmarketing\b/gi, "मार्केटिङ"],
  [/\bdigital marketing\b/gi, "डिजिटल मार्केटिङ"],
  [/\bcashier\b/gi, "क्यासियर"],
  [/\bstore keeper\b/gi, "स्टोर किपर"],
  [/\bstorekeeper\b/gi, "स्टोर किपर"],
  [/\bwarehouse\b/gi, "गोदाम"],
  [/\bsoftware engineer\b/gi, "सफ्टवेयर इन्जिनियर"],
  [/\bsoftware developer\b/gi, "सफ्टवेयर डेभलपर"],
  [/\bweb developer\b/gi, "वेब डेभलपर"],
  [/\bgraphic designer\b/gi, "ग्राफिक डिजाइनर"],
  [/\bvideo editor\b/gi, "भिडियो एडिटर"],
  [/\bteacher\b/gi, "शिक्षक"],
  [/\bnurse\b/gi, "नर्स"],
  [/\bpharmacist\b/gi, "फार्मासिस्ट"],
  [/\bcustomer support\b/gi, "ग्राहक सेवा"],
  [/\bcustomer service\b/gi, "ग्राहक सेवा"],
  [/\bcall center\b/gi, "कल सेन्टर"],
  [/\bmanager\b/gi, "प्रबन्धक (म्यानेजर)"],
  [/\bsupervisor\b/gi, "सुपरभाइजर"],
  [/\btechnician\b/gi, "प्राविधिक"],
  [/\belectrician\b/gi, "इलेक्ट्रिसियन"],
  [/\bplumber\b/gi, "प्लम्बर"],
  [/\bmechanic\b/gi, "मेकानिक"],
  [/\binternship\b/gi, "इन्टर्नसिप"],
  [/\bintern\b/gi, "इन्टर्न"],
  [/\bhelper\b/gi, "सहयोगी"],
  [/\bstaff\b/gi, "कर्मचारी"],
  [/\burgent\b/gi, "तुरुन्त आवश्यक"],
  [/\bhiring\b/gi, "आवश्यकता"],
  [/\bneeded\b/gi, "आवश्यक"],
  [/\brequired\b/gi, "आवश्यक"],
  [/\bfull[- ]time\b/gi, "फुल टाइम"],
  [/\bpart[- ]time\b/gi, "पार्ट टाइम"],
];

function stripHtmlToPlainText(input: string): string {
  return input
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fallbackTranslateLocation(location: string): string | null {
  const parts = location
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  let changed = false;
  const translated = parts.map((part) => {
    const exact = NEPAL_LOCATION_DICTIONARY[part.toLowerCase()];
    if (exact) {
      changed = true;
      return exact;
    }
    let next = part;
    for (const [en, ne] of Object.entries(NEPAL_LOCATION_DICTIONARY)) {
      const re = new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
      if (re.test(next)) {
        next = next.replace(re, ne);
        changed = true;
      }
    }
    return next;
  });

  return changed ? translated.join(", ") : null;
}

function fallbackTranslateJobText(text: string): string | null {
  let result = text;
  let changed = false;
  for (const [re, ne] of NEPAL_JOB_PHRASES) {
    if (re.test(result)) {
      result = result.replace(re, ne);
      changed = true;
    }
  }
  for (const [en, ne] of Object.entries(NEPAL_LOCATION_DICTIONARY)) {
    const re = new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    if (re.test(result)) {
      result = result.replace(re, ne);
      changed = true;
    }
  }
  return changed ? result : null;
}

function splitIntoChunks(text: string, maxChunkChars = 1100): string[] {
  if (text.length <= maxChunkChars) return [text];
  const chunks: string[] = [];
  const paragraphs = text.split("\n");
  let current = "";

  for (const para of paragraphs) {
    if (!para) {
      if (current) current += "\n";
      continue;
    }
    if (current.length + para.length + 1 <= maxChunkChars) {
      current = current ? `${current}\n${para}` : para;
    } else {
      if (current) chunks.push(current);
      if (para.length <= maxChunkChars) {
        current = para;
      } else {
        for (let i = 0; i < para.length; i += maxChunkChars) {
          chunks.push(para.slice(i, i + maxChunkChars));
        }
        current = "";
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function callGoogleTranslateEnToNe(chunk: string, timeoutMs = 4500): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url =
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ne&dt=t&q=" +
      encodeURIComponent(chunk);

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; JobSewa/1.0)",
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const payload = (await res.json()) as unknown;
    if (!Array.isArray(payload) || !Array.isArray(payload[0])) return null;

    const translated = (payload[0] as unknown[])
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
      .join("")
      .trim();

    return translated || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callMyMemoryEnToNe(chunk: string, timeoutMs = 4500): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const subChunks = splitIntoChunks(chunk, 440);
    const out: string[] = [];
    for (const part of subChunks) {
      const url =
        "https://api.mymemory.translated.net/get?langpair=en|ne&de=support@jobsewa.org&q=" +
        encodeURIComponent(part);
      const res = await fetch(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const payload = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      const text = payload?.responseData?.translatedText?.trim();
      if (
        !text ||
        payload?.responseStatus === 429 ||
        text.toUpperCase().includes("MYMEMORY WARNING")
      ) {
        return null;
      }
      out.push(text);
    }
    return out.join("\n").trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function translateChunkEnToNe(chunk: string): Promise<string | null> {
  const fromGoogle = await callGoogleTranslateEnToNe(chunk);
  if (fromGoogle) return fromGoogle;
  return callMyMemoryEnToNe(chunk);
}

/**
 * Translates an English string to Nepali using Google Translate's free gtx endpoint,
 * automatically cascading to MyMemory's free API if rate-limited, and finally falling back
 * to a built-in Nepal job/location dictionary if offline.
 * Never throws so job creation is never blocked.
 */
export async function autoTranslateTextToNepali(
  rawText: string | null | undefined,
  kind: "title" | "location" | "description" = "title",
): Promise<string | null> {
  const trimmed = (rawText ?? "").trim();
  if (!trimmed) return null;

  // Already contains Nepali (Devanagari) script — keep as-is
  if (DEVANAGARI_RE.test(trimmed)) {
    return trimmed;
  }

  const hasHtml = kind === "description" && /<[a-z][\s\S]*>/i.test(trimmed);
  const plainText = hasHtml ? stripHtmlToPlainText(trimmed) : trimmed;
  if (!plainText) return null;

  // Fast exact location dictionary hit for common Nepal locations
  if (kind === "location") {
    const exactLoc = NEPAL_LOCATION_DICTIONARY[plainText.toLowerCase()];
    if (exactLoc) return exactLoc;
  }

  const chunks = splitIntoChunks(plainText);
  const translatedChunks: string[] = [];
  let allOk = true;

  for (const chunk of chunks) {
    const ne = await translateChunkEnToNe(chunk);
    if (!ne) {
      allOk = false;
      break;
    }
    translatedChunks.push(ne);
  }

  if (allOk && translatedChunks.length > 0) {
    const joined = translatedChunks.join("\n").trim();
    if (joined) {
      if (hasHtml) {
        return joined
          .split(/\n+/)
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => `<p>${escapeHtml(line)}</p>`)
          .join("");
      }
      return joined;
    }
  }

  // Offline / rate-limit fallback using built-in Nepal dictionary
  if (kind === "location") {
    return fallbackTranslateLocation(plainText);
  }
  const fallback = fallbackTranslateJobText(plainText);
  if (!fallback) return null;
  if (hasHtml) {
    return fallback
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `<p>${escapeHtml(line)}</p>`)
      .join("");
  }
  return fallback;
}

export interface AutoTranslateJobInput {
  title: string;
  description?: string | null;
  location?: string | null;
  titleNe?: string | null;
  descriptionNe?: string | null;
  locationNe?: string | null;
}

export interface AutoTranslatedJobFields {
  titleNe: string | null;
  descriptionNe: string | null;
  locationNe: string | null;
}

/**
 * Auto-populates Nepali fields (`titleNe`, `descriptionNe`, `locationNe`) from English inputs
 * while preserving any explicitly supplied Nepali text.
 */
export async function autoTranslateJobToNepali(
  input: AutoTranslateJobInput,
): Promise<AutoTranslatedJobFields> {
  const [titleNe, descriptionNe, locationNe] = await Promise.all([
    input.titleNe?.trim()
      ? Promise.resolve(input.titleNe.trim())
      : autoTranslateTextToNepali(input.title, "title"),
    input.descriptionNe?.trim()
      ? Promise.resolve(input.descriptionNe.trim())
      : autoTranslateTextToNepali(input.description, "description"),
    input.locationNe?.trim()
      ? Promise.resolve(input.locationNe.trim())
      : autoTranslateTextToNepali(input.location, "location"),
  ]);

  return { titleNe, descriptionNe, locationNe };
}
