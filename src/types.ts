export type LcdThemeId = 'green' | 'amber' | 'blue';

export interface LcdThemeConfig {
  id: LcdThemeId;
  name: string;
  banglaName: string;
  shortLabel: string;
  swatchHex: string;
  lcdBgStart: string;
  lcdBgEnd: string;
  lcdInk: string;
  lcdInkMuted: string;
  lcdHighlightBg: string;
  lcdHighlightText: string;
  lcdBorderGlow: string;
  deskGlowRgb: string;
  lcdShadowInset: string;
}

export interface SmsMessage {
  id: string;
  sender: string;
  body: string;
  timestamp: string;
  dateLabel: string;
  unread?: boolean;
  isIncomingShared?: boolean;
  theme?: LcdThemeId;
}

export interface EncodedSmsPayload {
  v: 1;
  s: string;
  m: string;
  t: LcdThemeId;
}

export type PhoneScreen =
  | 'standby'
  | 'incoming'
  | 'menu'
  | 'inbox'
  | 'reader'
  | 'settings'
  | 'about'
  | 'corrupted';

export type SecurityField = 'sender' | 'message' | 'payload';

export type SecurityReason =
  | 'empty'
  | 'too_long'
  | 'phishing_link'
  | 'impersonation'
  | 'inappropriate_content'
  | 'invalid_format';

export interface SecurityIssue {
  field: SecurityField;
  reason: SecurityReason;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: SecurityIssue[];
  sanitizedSender: string;
  sanitizedMessage: string;
}

export type DecodeOutcome =
  | { status: 'none' }
  | { status: 'ok'; message: SmsMessage; theme: LcdThemeId }
  | { status: 'corrupted'; reason: string };
