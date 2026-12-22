import LZString from 'lz-string';
import { isValidThemeId } from '../data/themes';
import type {
  DecodeOutcome,
  LcdThemeId,
  SmsMessage,
} from '../types';
import { validateSmsInput } from './security';

const MAX_RAW_PARAM_LENGTH = 1000;
const MAX_DECOMPRESSED_LENGTH = 1500;
const MAX_V2_BYTES = 1200;

const THEME_TO_CODE: Record<LcdThemeId, number> = {
  green: 0,
  amber: 1,
  blue: 2,
};

const CODE_TO_THEME: Record<number, LcdThemeId> = {
  0: 'green',
  1: 'amber',
  2: 'blue',
};

const ESCAPE_UTF8_BYTE = 0x7e;
const FIELD_SEP_BYTE = 0x7f;
const V2_PREFIX = '_';
const V2_LZ_TUPLE_PREFIX = '.';

function getCurrentTimeLabel(): { timestamp: string; dateLabel: string } {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const day = String(now.getDate()).padStart(2, '0');
  const month = months[now.getMonth()] ?? 'Oct';
  return {
    timestamp: `${hh}:${mm}`,
    dateLabel: `${day} ${month}`,
  };
}

/**
 * Encodes a string into a compact byte array:
 * - ASCII 0x01..0x7D -> 1 byte directly
 * - Bangla U+0980..U+09FF -> 1 byte (0x80 + offset) instead of 3 UTF-8 bytes
 * - Any other Unicode code point -> 0x7E + byteLen (1..4) + UTF-8 bytes
 */
function encodeCompactString(text: string, out: number[]): void {
  const utf8Encoder = new TextEncoder();
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;

    if (cp >= 0x01 && cp <= 0x7d) {
      out.push(cp);
    } else if (cp >= 0x0980 && cp <= 0x09ff) {
      out.push(0x80 + (cp - 0x0980));
    } else {
      const encoded = utf8Encoder.encode(ch);
      if (encoded.length >= 1 && encoded.length <= 4) {
        out.push(ESCAPE_UTF8_BYTE, encoded.length);
        for (let i = 0; i < encoded.length; i++) {
          out.push(encoded[i]);
        }
      }
    }
  }
}

/**
 * Decodes a compact byte slice produced by `encodeCompactString`.
 * Returns null if malformed or truncated.
 */
function decodeCompactString(bytes: Uint8Array): string | null {
  const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
  let result = '';
  let i = 0;

  while (i < bytes.length) {
    const b = bytes[i];
    if (b >= 0x01 && b <= 0x7d) {
      result += String.fromCharCode(b);
      i += 1;
    } else if (b >= 0x80 && b <= 0xff) {
      result += String.fromCharCode(0x0980 + (b - 0x80));
      i += 1;
    } else if (b === ESCAPE_UTF8_BYTE) {
      if (i + 1 >= bytes.length) return null;
      const len = bytes[i + 1];
      if (len < 1 || len > 4 || i + 2 + len > bytes.length) return null;
      try {
        result += utf8Decoder.decode(bytes.subarray(i + 2, i + 2 + len));
      } catch {
        return null;
      }
      i += 2 + len;
    } else {
      return null;
    }
  }

  return result;
}

/**
 * Clean URL-safe Base64 (RFC 4648 §5: A-Z a-z 0-9 - _, no '=' padding, no '%' encoding).
 */
function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(token: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(token)) return null;
  const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLen);

  try {
    const binary = atob(padded);
    if (binary.length > MAX_V2_BYTES) return null;
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * Encodes a validated SMS tuple `[version=2, sender, message, themeCode]`
 * into the shortest clean URL-safe token (zero percent-encoding).
 */
export function encodeSmsPayload(
  sender: string,
  message: string,
  theme: LcdThemeId
): string {
  const cleanSender = sender.trim().replace(/\s+/g, ' ');
  const cleanMessage = message
    .trim()
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n');
  const safeTheme: LcdThemeId = isValidThemeId(theme) ? theme : 'green';
  const themeCode = THEME_TO_CODE[safeTheme];

  // Candidate A: Compact v2 binary tuple with 1-byte Bangla packing -> clean Base64url
  const packed: number[] = [(2 << 3) | themeCode];
  encodeCompactString(cleanSender, packed);
  packed.push(FIELD_SEP_BYTE);
  encodeCompactString(cleanMessage, packed);
  const binaryToken = `${V2_PREFIX}${bytesToBase64Url(new Uint8Array(packed))}`;

  // Candidate B: LZString-compressed compact tuple array `[2, s, m, t]` (wins on repetitive text)
  const tupleJson = JSON.stringify([2, cleanSender, cleanMessage, themeCode]);
  const lzCandidate = LZString.compressToEncodedURIComponent(tupleJson);
  const lzToken =
    lzCandidate && /^[A-Za-z0-9\-_.$]+$/.test(lzCandidate)
      ? `${V2_LZ_TUPLE_PREFIX}${lzCandidate}`
      : null;

  if (lzToken && lzToken.length < binaryToken.length) {
    return lzToken;
  }

  return binaryToken;
}

/**
 * Builds the privacy-first shareable URL using `#m=<compactToken>`.
 * Browsers never transmit URL hash fragments to hosting servers or server logs.
 */
export function buildShareableUrl(
  sender: string,
  message: string,
  theme: LcdThemeId
): string {
  const token = encodeSmsPayload(sender, message, theme);
  const url = new URL(window.location.href);
  url.search = '';
  // v2 tokens only contain RFC-3986 unreserved characters, avoiding ugly %2B/%2F bloat
  url.hash = `m=${token}`;
  return url.toString();
}

/**
 * Extracts raw payload token prioritizing `#m=` (privacy-first hash fragment),
 * with graceful backwards-compatible fallback to `?m=`.
 */
export function extractEncodedParam(
  search: string = window.location.search,
  hash: string = window.location.hash
): string | null {
  try {
    if (hash) {
      const hashBody = hash.startsWith('#') ? hash.slice(1) : hash;
      if (hashBody.startsWith('m=')) {
        return decodeURIComponent(hashBody.slice(2));
      }
      const hashParams = new URLSearchParams(hashBody);
      if (hashParams.has('m')) {
        return hashParams.get('m') ?? '';
      }
    }

    if (search) {
      const params = new URLSearchParams(search);
      if (params.has('m')) {
        return params.get('m') ?? '';
      }
    }

    return null;
  } catch {
    return null;
  }
}

interface RawDecodedFields {
  sender: string;
  message: string;
  theme: LcdThemeId;
}

function decodeV2BinaryToken(tokenBody: string): RawDecodedFields | null {
  const bytes = base64UrlToBytes(tokenBody);
  if (!bytes || bytes.length < 3) return null;

  const header = bytes[0];
  const version = header >> 3;
  const themeCode = header & 0x07;
  if (version !== 2) return null;

  const sepIdx = bytes.indexOf(FIELD_SEP_BYTE, 1);
  if (sepIdx === -1 || sepIdx === 1 || sepIdx >= bytes.length - 1) {
    return null;
  }

  // Reject extra stray separators
  if (bytes.indexOf(FIELD_SEP_BYTE, sepIdx + 1) !== -1) {
    return null;
  }

  const sender = decodeCompactString(bytes.subarray(1, sepIdx));
  const message = decodeCompactString(bytes.subarray(sepIdx + 1));
  if (sender === null || message === null) return null;

  return {
    sender,
    message,
    theme: CODE_TO_THEME[themeCode] ?? 'green',
  };
}

function decodeLzJsonPayload(rawLz: string): RawDecodedFields | null {
  let decompressed: string | null = null;
  try {
    decompressed = LZString.decompressFromEncodedURIComponent(rawLz);
  } catch {
    return null;
  }

  if (
    !decompressed ||
    decompressed.length === 0 ||
    decompressed.length > MAX_DECOMPRESSED_LENGTH
  ) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decompressed);
  } catch {
    return null;
  }

  // Compact v2 tuple array format: [2, sender, message, themeCode]
  if (Array.isArray(parsed)) {
    if (
      parsed.length >= 3 &&
      parsed[0] === 2 &&
      typeof parsed[1] === 'string' &&
      typeof parsed[2] === 'string'
    ) {
      const themeRaw = parsed[3];
      const theme: LcdThemeId =
        typeof themeRaw === 'number'
          ? (CODE_TO_THEME[themeRaw] ?? 'green')
          : isValidThemeId(themeRaw)
            ? themeRaw
            : 'green';
      return { sender: parsed[1], message: parsed[2], theme };
    }
    return null;
  }

  // Legacy V1 JSON object format: { v: 1, s, m, t }
  if (typeof parsed === 'object' && parsed !== null) {
    const record = parsed as Record<string, unknown>;
    if (
      record.v === 1 &&
      typeof record.s === 'string' &&
      typeof record.m === 'string'
    ) {
      const theme: LcdThemeId = isValidThemeId(record.t) ? record.t : 'green';
      return { sender: record.s, message: record.m, theme };
    }
  }

  return null;
}

/**
 * Decodes, schema-checks, and security-validates an untrusted URL token.
 * Supports v2 compact binary (`_...`), v2 LZ tuple (`....`), and legacy V1 LZ JSON
 * across both `#m=` and `?m=`. Never throws.
 */
export function decodeSmsFromLocation(
  search: string = window.location.search,
  hash: string = window.location.hash
): DecodeOutcome {
  const rawToken = extractEncodedParam(search, hash);
  if (rawToken === null) {
    return { status: 'none' };
  }

  const trimmed = rawToken.trim();
  if (!trimmed || trimmed.length > MAX_RAW_PARAM_LENGTH) {
    return {
      status: 'corrupted',
      reason: 'The message signal appears empty or truncated.',
    };
  }

  let decoded: RawDecodedFields | null = null;
  if (trimmed.startsWith(V2_PREFIX)) {
    decoded = decodeV2BinaryToken(trimmed.slice(1));
  } else if (trimmed.startsWith(V2_LZ_TUPLE_PREFIX)) {
    decoded = decodeLzJsonPayload(trimmed.slice(1));
  } else {
    // Full backwards compatibility for all V1 LZ-compressed links
    decoded = decodeLzJsonPayload(trimmed);
  }

  if (!decoded) {
    return {
      status: 'corrupted',
      reason: 'Message data is damaged or incomplete.',
    };
  }

  const validation = validateSmsInput(decoded.sender, decoded.message);

  if (!validation.valid) {
    const firstIssue = validation.issues[0];
    if (
      firstIssue?.reason === 'phishing_link' ||
      firstIssue?.reason === 'impersonation' ||
      firstIssue?.reason === 'inappropriate_content'
    ) {
      return {
        status: 'corrupted',
        reason: 'Blocked by TukTak safety guard for your protection.',
      };
    }
    return {
      status: 'corrupted',
      reason: 'This message link is invalid or exceeds 160 characters.',
    };
  }

  const { timestamp, dateLabel } = getCurrentTimeLabel();
  const sms: SmsMessage = {
    id: `shared-${Date.now()}`,
    sender: validation.sanitizedSender,
    body: validation.sanitizedMessage,
    timestamp,
    dateLabel,
    unread: true,
    isIncomingShared: true,
    theme: decoded.theme,
  };

  return {
    status: 'ok',
    message: sms,
    theme: decoded.theme,
  };
}
