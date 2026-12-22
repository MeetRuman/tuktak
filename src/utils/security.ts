import {
  BLOCKED_IMPERSONATION_BANGLA,
  BLOCKED_IMPERSONATION_LATIN,
  BLOCKED_SCAM_PHRASES_BANGLA,
  BLOCKED_SCAM_PHRASES_LATIN,
} from '../data/blockedWords';
import type { SecurityIssue, ValidationResult } from '../types';
import {
  checkPoliteContent,
  foldConfusables,
  normalizeBanglaForCheck,
  normalizeLatinAltForCheck,
  normalizeLatinForCheck,
} from './safetyFilter';

export const MAX_SENDER_LENGTH = 20;
export const MAX_MESSAGE_LENGTH = 160;

/**
 * Unambiguous TLDs blocked as bare domains to prevent phishing disguises.
 * Short 2-letter TLDs that collide with common words (e.g. .in, .me, .to, .us)
 * are blocked when accompanied by a path/slash, protocol, www, or known shortener domains.
 */
const BARE_BLOCKED_TLDS =
  'com|net|org|xyz|ly|io|bd|tk|top|click|link|app|gg|info|biz|ru|uk|ca|de|fr|site|online|store|shop|vip|pro|live|club|fun|win|ml|ga|cf|gq|pw|icu|buzz|work|page|dev|ai|gov|edu|mil';

const PATH_SENSITIVE_TLDS = 'co|me|to|in|us|tv|cc|be|gd|gy|gl|ws|ch|nl';

const PROTOCOL_PATTERN =
  /\b(?:h\s*t\s*t\s*p\s*s?|f\s*t\s*p|javascript|data|vbscript)\s*:\s*\/\//i;
const PROTOCOL_COLON_PATTERN = /\b(?:https?|ftp|javascript|data|vbscript)\s*:/i;
const WWW_PATTERN =
  /\bw\s*w\s*w\s*(?:\.|\[dot\]|\(dot\)|dot)\s*[a-z0-9-]{2,}/i;
const BARE_DOMAIN_PATTERN = new RegExp(
  `(?:^|[\\s(\\[{"'<])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\s*(?:\\.|\\[\\.\\]|\\(\\.\\)|\\[dot\\]|\\(dot\\))\\s*)+(?:${BARE_BLOCKED_TLDS})(?=$|[\\s/\\?#:)\\]}"'.,!])`,
  'i'
);
const PATH_DOMAIN_PATTERN = new RegExp(
  `(?:^|[\\s(\\[{"'<])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\s*\\.\\s*)+(?:${PATH_SENSITIVE_TLDS})(?:\\/|\\?|#)[a-z0-9._~:/?#\\[\\]@!$&'()*+,;=-]*`,
  'i'
);
const SHORTENER_PATTERN =
  /\b(?:bit\s*\.\s*ly|tinyurl|t\s*\.\s*co|t\s*\.\s*me|wa\s*\.\s*me|goo\s*\.\s*gl|rb\s*\.\s*gy|cutt\s*\.\s*ly|is\s*\.\s*gd|shorturl|ow\s*\.\s*ly|buff\s*\.\s*ly|rebrand\s*\.\s*ly|tiny\s*\.\s*cc|youtu\s*\.\s*be)\b/i;
const IPV4_URL_PATTERN =
  /\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?(?:\/[^\s]*)?\b/;

/**
 * Strips invisible control characters, bidirectional overrides (Trojan Source),
 * and non-printable characters while preserving normal text and newlines.
 */
export function sanitizeText(input: string, allowNewlines = true): string {
  if (typeof input !== 'string') return '';

  let clean = input.replace(/\r\n?/g, '\n');

  // Remove bidi overrides & zero-width spoofing chars
  clean = clean.replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');

  if (allowNewlines) {
    clean = clean.replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, '');
  } else {
    clean = clean.replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ');
  }

  return clean;
}

/**
 * Detects URLs, shortened links, spaced/obfuscated domains, or IP links.
 * Safe for normal prose like "Hi...", "10.30 pm", or "Dr. Hasan".
 */
export function containsPhishingLink(rawText: string): boolean {
  if (!rawText) return false;
  const text = foldConfusables(rawText);

  if (PROTOCOL_PATTERN.test(text)) return true;
  if (PROTOCOL_COLON_PATTERN.test(text)) return true;
  if (WWW_PATTERN.test(text)) return true;
  if (SHORTENER_PATTERN.test(text)) return true;
  if (IPV4_URL_PATTERN.test(text)) return true;
  if (BARE_DOMAIN_PATTERN.test(text)) return true;
  if (PATH_DOMAIN_PATTERN.test(text)) return true;

  return false;
}

/**
 * Detects credential-harvesting / OTP / PIN / lottery scam solicitation inside SMS body.
 */
export function containsScamSolicitation(rawText: string): boolean {
  if (!rawText.trim()) return false;

  const bnNormalized = normalizeBanglaForCheck(rawText)
    .replace(/[._*\-~]+/g, ' ')
    .replace(/\s+/g, ' ');
  for (const phrase of BLOCKED_SCAM_PHRASES_BANGLA) {
    if (bnNormalized.includes(normalizeBanglaForCheck(phrase))) {
      return true;
    }
  }

  const latinNorm = normalizeLatinForCheck(rawText)
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const phrase of BLOCKED_SCAM_PHRASES_LATIN) {
    if (latinNorm.includes(phrase)) {
      return true;
    }
  }

  return false;
}

/**
 * Checks whether a sender name attempts to impersonate a bank, MFS (bKash/Nagad/etc.),
 * telecom carrier, government/police authority, or OTP/official account —
 * including dot/space/leetspeak/homoglyph bypasses.
 */
export function isImpersonatedSender(rawSender: string): boolean {
  if (!rawSender.trim()) return false;

  // 1. Check Bangla terms (whitespace, dots, punctuation, digits stripped)
  const bnCompact = normalizeBanglaForCheck(rawSender).replace(
    /[\s._\-/\\'"()[\]{}:;!?*#+,~`0-9০-৯]+/g,
    ''
  );
  for (const term of BLOCKED_IMPERSONATION_BANGLA) {
    const normTerm = normalizeBanglaForCheck(term);
    if (normTerm === 'রবি') {
      // Allow personal names like রবিউল while blocking রবি / রবি সিম / রবি অফার
      if (
        bnCompact === 'রবি' ||
        bnCompact.startsWith('রবিসিম') ||
        bnCompact.startsWith('রবিঅফার') ||
        bnCompact.startsWith('রবিকেয়ার') ||
        bnCompact.startsWith('রবিকেয়ার') ||
        bnCompact.startsWith('রবিআজিয়াটা')
      ) {
        return true;
      }
      continue;
    }
    if (bnCompact.includes(normTerm)) {
      return true;
    }
  }

  // 2. Check Latin terms with homoglyph folding + both '1->i' and '1->l' leetspeak variants
  const variants = [
    normalizeLatinForCheck(rawSender),
    normalizeLatinAltForCheck(rawSender),
  ];

  // Terms matched only on exact compact string or word boundary to protect personal names (Robin, Upayan)
  const wordBoundaryTerms = new Set([
    'gp',
    'bl',
    'atm',
    'otp',
    'pin',
    'rab',
    'cid',
    'dmp',
    'nid',
    'tax',
    'nbr',
    'ebl',
    'ucb',
    'mtb',
    'robi',
    'upay',
  ]);

  for (const decoded of variants) {
    const latinCompact = decoded.replace(/[^a-z]/g, '');
    const latinWords = decoded
      .replace(/[^a-z\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    for (const term of BLOCKED_IMPERSONATION_LATIN) {
      if (wordBoundaryTerms.has(term)) {
        if (latinCompact === term || latinWords.includes(term)) {
          return true;
        }
        if (
          (term === 'otp' || term === 'pin') &&
          latinCompact.includes(term) &&
          latinCompact.length >= 4
        ) {
          return true;
        }
        if (
          (term === 'robi' || term === 'upay') &&
          (latinCompact.startsWith(`${term}bd`) ||
            latinCompact.startsWith(`${term}app`) ||
            latinCompact.startsWith(`${term}sim`) ||
            latinCompact.startsWith(`${term}care`) ||
            latinCompact.startsWith(`${term}offer`) ||
            latinCompact.startsWith(`${term}axiata`))
        ) {
          return true;
        }
      } else if (term === 'bank') {
        if (latinCompact.includes('bank') && !latinCompact.startsWith('bankim')) {
          return true;
        }
      } else {
        if (latinCompact.includes(term)) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Full security validation for composer input AND decoded URL payloads.
 */
export function validateSmsInput(
  rawSender: string,
  rawMessage: string
): ValidationResult {
  const issues: SecurityIssue[] = [];

  const sanitizedSender = sanitizeText(rawSender, false)
    .replace(/\s+/g, ' ')
    .trim();
  const sanitizedMessage = sanitizeText(rawMessage, true).trim();

  // Sender checks
  if (!sanitizedSender) {
    issues.push({
      field: 'sender',
      reason: 'empty',
      message: 'Write your name or nickname so they know who sent it.',
    });
  } else if (sanitizedSender.length > MAX_SENDER_LENGTH) {
    issues.push({
      field: 'sender',
      reason: 'too_long',
      message: `Sender name must be ${MAX_SENDER_LENGTH} characters or fewer.`,
    });
  } else {
    if (containsPhishingLink(sanitizedSender)) {
      issues.push({
        field: 'sender',
        reason: 'phishing_link',
        message: 'Website links or domains are not allowed in the sender name.',
      });
    }
    if (isImpersonatedSender(sanitizedSender)) {
      issues.push({
        field: 'sender',
        reason: 'impersonation',
        message:
          'To prevent SMS hoaxes, financial, telecom, OTP, bank, or official/authority sender names are blocked. Please use your own name.',
      });
    }
    const senderPolite = checkPoliteContent(sanitizedSender);
    if (!senderPolite.allowed) {
      issues.push({
        field: 'sender',
        reason: 'inappropriate_content',
        message:
          senderPolite.reason ??
          'Please choose a friendly, respectful sender name.',
      });
    }
  }

  // Message checks
  if (!sanitizedMessage) {
    issues.push({
      field: 'message',
      reason: 'empty',
      message: 'Write a short nostalgic message (up to 160 characters).',
    });
  } else if (sanitizedMessage.length > MAX_MESSAGE_LENGTH) {
    issues.push({
      field: 'message',
      reason: 'too_long',
      message: `Classic SMS messages are limited to ${MAX_MESSAGE_LENGTH} characters.`,
    });
  } else {
    if (containsPhishingLink(sanitizedMessage)) {
      issues.push({
        field: 'message',
        reason: 'phishing_link',
        message:
          'Links and website addresses are blocked in TukTak to keep everyone safe from phishing.',
      });
    }
    if (containsScamSolicitation(sanitizedMessage)) {
      issues.push({
        field: 'message',
        reason: 'impersonation',
        message:
          'Messages asking for OTPs, PINs, account verification, or lottery claims are blocked for everyone’s safety.',
      });
    }
    const msgPolite = checkPoliteContent(sanitizedMessage);
    if (!msgPolite.allowed) {
      issues.push({
        field: 'message',
        reason: 'inappropriate_content',
        message:
          msgPolite.reason ??
          'Please keep your message warm and respectful.',
      });
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    sanitizedSender,
    sanitizedMessage,
  };
}

export { checkPoliteContent };
