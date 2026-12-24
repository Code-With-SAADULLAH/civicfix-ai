import type { Analysis, Category, Priority } from "../domain";
import { detectLanguage } from "./language";

/**
 * Built-in classifier used when no AI key is configured or the model cannot be reached.
 * It matches weighted keywords in English, Urdu and Roman Urdu. It reads text only:
 * it never looks at the photo, and says so through `imageAnalyzed: false`.
 */
const KEYWORDS: Record<string, [RegExp, number][]> = {
  roads: [
    [/\bpot\s?holes?\b|گڑھ[اےوں]+|\b(khadd?a|garh?a|gadha)\b/gi, 3],
    [/\b(road|roads|asphalt|carpeting|speed ?breaker|street surface|sarak|sadak)\b|سڑک(?:یں|وں)?|اسپیڈ بریکر/gi, 1.6],
    [/\b(crack(ed|s)?|broken road|toot(i|a|e)?|dug up)\b|ٹوٹی ہوئی سڑک/gi, 0.8],
  ],
  waste: [
    [/\b(garbage|trash|rubbish|litter(ing)?|waste|dumpster|kachra|kachray|koora|debris|rubble)\b|کچر[اےہ]|کوڑ[اےہ]|ملبہ/gi, 3],
    [/\b(container|bin|bins|collection|safai|sweep(er|ing)?)\b|صفائی|کنٹینر/gi, 1],
  ],
  water: [
    [/\b(no water|water supply|tap water|drinking water|water pressure|water line|pani nahi|paani nahi|saaf pani|peene ka pani)\b|پانی نہیں|پینے کا پانی|صاف پانی|پانی کی (?:فراہمی|پائپ|لائن|سپلائی)/gi, 3],
    [/\b(water|pipe(line)?|leak(s|ing|age)?|tap|pani|paani)\b|پانی|پائپ|نلک/gi, 1.1],
  ],
  drainage: [
    [/\b(sewage|sewer(age|s)?|man ?holes?|gutters?|gatt?ar|drain(s|age|ing)?|nali|nala)\b|گٹر|مین ?ہول|سیوریج|نال[یہے]|نکاسی/gi, 3],
    [/\b(overflow(ing|s)?|blocked|stagnant|standing water|rain ?water|flood(ed|ing)?)\b|ابل|گندا پانی|بارش/gi, 1.2],
  ],
  lighting: [
    [/\b(street ?lights?|light ?poles?|lamp ?posts?|streetlamps?)\b|اسٹریٹ ?لائٹ(?:س|یں)?|سٹریٹ ?لائٹ(?:س|یں)?|کھمب[اےہ]/gi, 3],
    [/\b(lights?|bulbs?|dark(ness)?|andhera|lamp|electric pole|live wire|exposed wire|hanging wire|bijli)\b|لائٹ(?:س|یں)?|اندھیر[اےہ]|بجلی|تار/gi, 1.4],
  ],
  parks: [
    [/\b(park|parks|playground|swings?|trees?|branch(es)?|bench(es)?|grass|garden|darakht)\b|پارک|درخت|جھول[اےہ]|باغ|بینچ/gi, 2.2],
  ],
  encroachment: [
    [/\b(encroach(ment|ed|ing)?|illegal (construction|stall|parking|shop)s?|qabza|tajawuzat)\b|تجاوزات|قبضہ|ناجائز/gi, 3],
    [/\b(foot ?path|side ?walk|stalls?|vendors?|dukandaro?n?|rehri)\b|فٹ پاتھ|ریڑھی|دکاندار/gi, 1.3],
  ],
};

const CRITICAL =
  /\b(live wire|exposed wire|hanging wire|electrocut\w*|electric shock|current lag\w*|open man ?hole|missing man ?hole|man ?hole cover is missing|collaps\w+|gas leak|fell in(to)?|(child|children|bach\w+)[^.]{0,30}(fell|fall in|gir)|khula (man ?hole|gatt?ar)|dhakkan nahi|sewage (is )?mixing|life.?threatening)\b|کرنٹ|ننگی تار|کھلا (?:مین ?ہول|گٹر)|ڈھکن (?:نہیں|غائب)|جان کا خطرہ/i;
const HIGH =
  /\b(accidents?|injur\w+|dangerous|danger|khatarnak|hospital|ambulance|burst|flood\w*|entering (houses|homes)|unsafe|about to fall|sick|disease|overflow\w*|unbearable|deep pot ?hole|no water)\b|خطرناک|خطرہ|حادث[ہے]|بیمار|ہسپتال|پھٹ گئی|گر رہے/i;
const LOW = /\b(minor|small|cosmetic|paint|suggestion|request|whenever)\b|معمولی|چھوٹا سا/i;

const firstSentence = (text: string) => {
  const sentence = text.trim().split(/(?<=[.!?۔])\s|\n/)[0].replace(/[.۔!]+$/, "");
  return sentence.length <= 80 ? sentence : `${sentence.slice(0, 77).replace(/\s+\S*$/, "")}…`;
};

export function analyzeWithRules(description: string, categories: Category[]): Analysis {
  const scores = categories
    .map((category) => ({
      category,
      score: (KEYWORDS[category.id] ?? []).reduce(
        // Repeating a word adds a little, not a lot.
        (sum, [pattern, weight]) => sum + weight * Math.sqrt(description.match(pattern)?.length ?? 0),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score);

  const [best, next] = scores;
  const fallback = categories.find((c) => c.id === "other") ?? categories[0];
  const matched = best && best.score >= 1;
  const category = matched ? best.category : fallback;
  const margin = matched ? (best.score - (next?.score ?? 0)) / best.score : 0;
  const confidence = matched ? Math.min(0.85, 0.35 + margin * 0.3 + Math.min(best.score, 6) * 0.035) : 0.15;

  const priority: Priority = CRITICAL.test(description)
    ? "critical"
    : HIGH.test(description)
      ? "high"
      : LOW.test(description)
        ? "low"
        : category.defaultPriority;

  const why =
    priority === "critical"
      ? "The text mentions an immediate danger to people."
      : priority === "high"
        ? "The text mentions a safety or health risk."
        : priority === "low" && category.defaultPriority !== "low"
          ? "The text describes a minor problem."
          : `This is the usual priority for ${category.name.toLowerCase()}.`;

  return {
    source: "rules",
    categoryId: category.id,
    priority,
    confidence: Number(confidence.toFixed(2)),
    title: firstSentence(description),
    summaryEn: "",
    reasoning: `${matched ? `Keywords match ${category.name.toLowerCase()}.` : "No clear keywords were found."} ${why}`,
    language: detectLanguage(description),
    imageAnalyzed: false,
    imageMatchesText: null,
  };
}
