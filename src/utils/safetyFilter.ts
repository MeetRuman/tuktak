import {
  BLOCKED_PROFANITY_BANGLA,
  BLOCKED_PROFANITY_LATIN,
} from '../data/blockedWords';

/**
 * Common Unicode homoglyph / Cyrillic / Greek lookalike folding so bypass attempts
 * like "bКаsh" or "fuсk" are mapped cleanly to ASCII Latin before checks.
 */
const HOMOGLYPH_MAP: Record<string, string> = {
  // Cyrillic lookalikes
  '\u0430': 'a', // а
  '\u0432': 'b', // в
  '\u0441': 'c', // с
  '\u0435': 'e', // е
  '\u0456': 'i', // і
  '\u0458': 'j', // ј
  '\u043A': 'k', // к
  '\u043C': 'm', // м
  '\u043D': 'h', // н
  '\u043E': 'o', // о
  '\u0440': 'p', // р
  '\u0455': 's', // ѕ
  '\u0442': 't', // т
  '\u0443': 'y', // у
  '\u0445': 'x', // х
  // Greek lookalikes
  '\u03B1': 'a', // α
  '\u03B2': 'b', // β
  '\u03B5': 'e', // ε
  '\u03B9': 'i', // ι
  '\u03BA': 'k', // κ
  '\u03BF': 'o', // ο
  '\u03C1': 'p', // ρ
  '\u03C4': 't', // τ
  '\u03C5': 'u', // υ
  '\u03C7': 'x', // χ
};

const LEET_MAP_I: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '@': 'a',
  '$': 's',
  '!': 'i',
  '+': 't',
};

const LEET_MAP_L: Record<string, string> = {
  ...LEET_MAP_I,
  '1': 'l',
};

/**
 * Fold homoglyphs, strip zero-width / soft-hyphen characters, and NFKC normalize.
 */
export function foldConfusables(input: string): string {
  const nfkc = input
    .normalize('NFKC')
    .replace(/[\u00AD\u200B-\u200F\u2060\uFEFF]/g, '')
    .toLowerCase();

  let out = '';
  for (const ch of nfkc) {
    out += HOMOGLYPH_MAP[ch] ?? ch;
  }
  return out;
}

/**
 * Normalize Latin text for abuse/impersonation checks (1 -> i variant).
 */
export function normalizeLatinForCheck(input: string): string {
  const folded = foldConfusables(input);
  return folded.replace(/[0134578@$!+]/g, (ch) => LEET_MAP_I[ch] ?? ch);
}

/**
 * Secondary Latin normalization variant where '1' maps to 'l' (e.g., po1ice, officia1).
 */
export function normalizeLatinAltForCheck(input: string): string {
  const folded = foldConfusables(input);
  return folded.replace(/[0134578@$!+]/g, (ch) => LEET_MAP_L[ch] ?? ch);
}

/**
 * Collapse elongated characters (e.g. "fuuuuck" -> "fuck").
 */
function collapseRepeats(word: string, maxRepeat: number): string {
  const pattern = new RegExp(`([a-z])\\1{${maxRepeat},}`, 'g');
  return word.replace(pattern, '$1'.repeat(maxRepeat));
}

/**
 * Normalize Bangla text by removing invisible joiners/soft-hyphens and harmonizing
 * equivalent nukta/composed characters (য়/য়, ড়/ড়, ঢ়/ঢ়).
 */
export function normalizeBanglaForCheck(input: string): string {
  return input
    .normalize('NFC')
    .replace(/[\u00AD\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u09AF\u09BC/g, 'য়')
    .replace(/\u09A1\u09BC/g, 'ড়')
    .replace(/\u09A2\u09BC/g, 'ঢ়')
    .replace(/য়/g, 'য়')
    .replace(/ড়/g, 'ড়')
    .replace(/ঢ়/g, 'ঢ়');
}

/**
 * Detect intra-word obfuscated tokens like "f.u.c.k", "f*ck", "b_i_t_c_h", "m-a-g-i",
 * or "f u c k" without falsely merging normal separate words.
 */
function extractObfuscatedTokens(normalizedLatin: string): string[] {
  const extra: string[] = [];

  // 1. Tokens glued with dots/underscores/hyphens/asterisks: e.g. "f.u.c.k" -> "fuck"
  const rawChunks = normalizedLatin.split(/\s+/).filter(Boolean);
  for (const chunk of rawChunks) {
    if (/[a-z][._*\-~'`][a-z]/i.test(chunk)) {
      const stripped = chunk.replace(/[^a-z]/g, '');
      if (stripped.length >= 3) {
        extra.push(stripped, collapseRepeats(stripped, 1));
      }
    }
    // Star-censored obvious severe words like "f*ck" / "sh*t" / "b*tch"
    if (/^f[*#$@_]ck/.test(chunk)) extra.push('fuck');
    if (/^sh[*#$@_]t/.test(chunk)) extra.push('shit');
    if (/^b[*#$@_]tch/.test(chunk)) extra.push('bitch');
  }

  // 2. Runs of 3+ single isolated letters separated by spaces: e.g. "f u c k" -> "fuck"
  const singleLetterRuns = normalizedLatin.match(/(?:^|\s)(?:[a-z]\s+){2,}[a-z](?=$|\s)/g);
  if (singleLetterRuns) {
    for (const run of singleLetterRuns) {
      const glued = run.replace(/[^a-z]/g, '');
      if (glued.length >= 3) {
        extra.push(glued, collapseRepeats(glued, 1));
      }
    }
  }

  return extra;
}

export interface ContentFilterResult {
  allowed: boolean;
  reason?: string;
}

const POLITE_REJECTION_MSG =
  'Please keep TukTak messages warm and respectful. Abusive or disrespectful language is not allowed.';

/**
 * Polite content guard checking English, Banglish, and Bangla abusive/profane terms,
 * including dot/space/symbol/leetspeak/homoglyph obfuscation attempts.
 */
export function checkPoliteContent(rawText: string): ContentFilterResult {
  if (!rawText.trim()) {
    return { allowed: true };
  }

  // 1. Check Bangla terms (standard tokens + dot/dash de-obfuscated tokens)
  const normalizedBn = normalizeBanglaForCheck(rawText);
  const bnTokens = normalizedBn
    .split(/[\s,.;:!?'"()[\]{}\-_/\\|।]+/)
    .filter(Boolean);

  // Also de-obfuscate intra-word dots/dashes/stars in Bangla (e.g. ম.া.দ.া.র.চ.ো.দ)
  const bnChunksDeobfuscated = normalizedBn
    .split(/\s+/)
    .filter((c) => /[._*\-~]/.test(c))
    .map((c) => c.replace(/[._*\-~'"]/g, ''));

  const allBnTokens = [...bnTokens, ...bnChunksDeobfuscated];

  for (const rawTerm of BLOCKED_PROFANITY_BANGLA) {
    const term = normalizeBanglaForCheck(rawTerm);
    if (term.includes(' ')) {
      if (normalizedBn.includes(term)) {
        return { allowed: false, reason: POLITE_REJECTION_MSG };
      }
    } else {
      const matched = allBnTokens.some((tok) => {
        if (tok === term) return true;
        if (term.length >= 4 && tok.startsWith(term)) return true;
        return false;
      });
      if (matched) {
        return { allowed: false, reason: POLITE_REJECTION_MSG };
      }
    }
  }

  // 2. Check Latin / Banglish terms across both '1->i' and '1->l' leetspeak variants
  const latinVariants = [
    normalizeLatinForCheck(rawText),
    normalizeLatinAltForCheck(rawText),
  ];

  for (const latinNorm of latinVariants) {
    const cleanedSpaces = latinNorm
      .replace(/[^a-z\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const singleCollapsed = collapseRepeats(cleanedSpaces, 1);
    const doubleCollapsed = collapseRepeats(cleanedSpaces, 2);
    const compactLetters = latinNorm.replace(/[^a-z]/g, '');
    const obfuscatedTokens = extractObfuscatedTokens(latinNorm);

    const tokens = new Set<string>([
      ...cleanedSpaces.split(' ').filter(Boolean),
      ...singleCollapsed.split(' ').filter(Boolean),
      ...doubleCollapsed.split(' ').filter(Boolean),
      ...obfuscatedTokens,
    ]);

    for (const term of BLOCKED_PROFANITY_LATIN) {
      const collapsedTerm = collapseRepeats(term, 1);
      if (term.includes(' ')) {
        if (
          cleanedSpaces.includes(term) ||
          singleCollapsed.includes(collapsedTerm)
        ) {
          return { allowed: false, reason: POLITE_REJECTION_MSG };
        }
      } else {
        if (tokens.has(term) || tokens.has(collapsedTerm)) {
          return { allowed: false, reason: POLITE_REJECTION_MSG };
        }
        // Catch fully glued severe slurs/profanity (>= 6 chars)
        if (term.length >= 6 && compactLetters.includes(term)) {
          return { allowed: false, reason: POLITE_REJECTION_MSG };
        }
      }
    }
  }

  return { allowed: true };
}
