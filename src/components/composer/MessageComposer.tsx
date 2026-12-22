import React, { useMemo, useRef, useState } from 'react';
import {
  BellRing,
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { LCD_THEME_LIST } from '../../data/themes';
import type { LcdThemeId } from '../../types';
import {
  MAX_MESSAGE_LENGTH,
  MAX_SENDER_LENGTH,
  validateSmsInput,
} from '../../utils/security';

interface MessageComposerProps {
  sender: string;
  message: string;
  themeId: LcdThemeId;
  replyingTo: string | null;
  generatedUrl: string | null;
  isLivePreviewing: boolean;
  isExportingPng: boolean;
  pngSavedFeedback: boolean;
  senderInputRef?: React.RefObject<HTMLInputElement | null>;
  onSenderChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onThemeChange: (theme: LcdThemeId) => void;
  onPreviewIncomingAlert: () => void;
  onGenerateLink: () => void;
  onExportPng: () => void;
  onOpenGeneratedAsReceiver: () => void;
  onClearReplyContext: () => void;
  onResetComposer: () => void;
}

export const MessageComposer: React.FC<MessageComposerProps> = ({
  sender,
  message,
  themeId,
  replyingTo,
  generatedUrl,
  isLivePreviewing,
  isExportingPng,
  pngSavedFeedback,
  senderInputRef,
  onSenderChange,
  onMessageChange,
  onThemeChange,
  onPreviewIncomingAlert,
  onGenerateLink,
  onExportPng,
  onOpenGeneratedAsReceiver,
  onClearReplyContext,
  onResetComposer,
}) => {
  const [copied, setCopied] = useState(false);
  const [showEmptyErrors, setShowEmptyErrors] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const validation = useMemo(
    () => validateSmsInput(sender, message),
    [sender, message]
  );

  // Surface security/abuse warnings immediately; only prompt empty fields on submit
  const senderIssue = validation.issues.find(
    (issue) =>
      issue.field === 'sender' &&
      (issue.reason !== 'empty' || showEmptyErrors)
  );
  const messageIssue = validation.issues.find(
    (issue) =>
      issue.field === 'message' &&
      (issue.reason !== 'empty' || showEmptyErrors)
  );

  const charCount = message.length;
  const charsRemaining = MAX_MESSAGE_LENGTH - charCount;
  const hasAnyDraft = Boolean(sender.trim() || message.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.valid) {
      setShowEmptyErrors(true);
      return;
    }
    setShowEmptyErrors(false);
    onGenerateLink();
  };

  const handlePngClick = () => {
    // If user started drafting invalid content, surface the polite warning instead of exporting
    if (hasAnyDraft && !validation.valid) {
      setShowEmptyErrors(true);
      return;
    }
    setShowEmptyErrors(false);
    onExportPng();
  };

  const handleCopy = async () => {
    if (!generatedUrl) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(generatedUrl);
      } else {
        const temp = document.createElement('textarea');
        temp.value = generatedUrl;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard restricted; input stays selectable
    }
  };

  return (
    <section
      id="tuktak-composer"
      aria-label="Write a nostalgic 160-character SMS memo slip"
      className="memo-slip relative w-full max-w-[446px] rounded-[14px] lg:rotate-[0.45deg] transition-transform duration-300 hover:rotate-0 px-4 sm:px-5 pt-5 pb-4 flex flex-col gap-3"
    >
      {/* Vintage Brass Paper Clip Resting at Top Center */}
      <div
        aria-hidden="true"
        className="brass-clip pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 rounded-b-[6px] rounded-t-[3px] flex items-center justify-center"
      >
        <span className="block w-8 h-[2px] rounded-full bg-[#fff5d8]/45" />
      </div>

      {/* Perforated Stationery Slip Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-dashed border-[#8a7254]/40">
        <div className="flex items-baseline gap-2 min-w-0">
          <h1 className="text-[15px] sm:text-base font-bold tracking-tight text-[#251e17] truncate">
            টুকটাক · Pocket SMS Slip
          </h1>
          {isLivePreviewing && (
            <span className="lcd-font text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-[1px] rounded bg-[#364d24]/15 text-[#2d451b] shrink-0">
              Live
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasAnyDraft || generatedUrl ? (
            <button
              type="button"
              onClick={() => {
                setShowEmptyErrors(false);
                setCopied(false);
                onResetComposer();
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#705d47] hover:text-[#2a2118] px-1.5 py-0.5 rounded hover:bg-black/5 transition-colors cursor-pointer"
              title="Erase memo slip"
              aria-label="Clear message draft"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          ) : (
            <span className="lcd-font text-[10px] font-semibold tracking-wider text-[#7e6a52] uppercase">
              No. 2011
            </span>
          )}
        </div>
      </div>

      {/* Optional Reply Context Stamp */}
      {replyingTo && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#8b6326]/12 border border-[#8b6326]/30 text-xs text-[#4b3413]">
          <span>
            Replying to <strong className="font-bold">{replyingTo}</strong>
          </span>
          <button
            type="button"
            onClick={onClearReplyContext}
            className="text-[11px] font-semibold underline opacity-75 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Ruled Notebook Margin Area */}
      <form
        onSubmit={handleSubmit}
        className="relative pl-3 border-l-2 border-[#c66a59]/30 flex flex-col gap-3"
        noValidate
      >
        {/* Sender Baseline Field */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2 border-b border-[#7a6750]/35 pb-1 focus-within:border-[#342a20] transition-colors">
            <label
              htmlFor="tuktak-sender"
              className="text-xs font-bold text-[#5a4937] shrink-0 select-none"
            >
              From:
            </label>
            <input
              ref={senderInputRef}
              id="tuktak-sender"
              type="text"
              value={sender}
              maxLength={MAX_SENDER_LENGTH}
              onChange={(e) => {
                onSenderChange(e.target.value);
                if (showEmptyErrors) setShowEmptyErrors(false);
              }}
              placeholder="Your name (e.g. Rafiq / নিলয়)"
              autoComplete="nickname"
              className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-[#1d2534] placeholder:text-[#988773] placeholder:font-normal focus:outline-none"
            />
            <span
              className={`lcd-font text-[10.5px] font-semibold shrink-0 ${
                sender.length > MAX_SENDER_LENGTH
                  ? 'text-[#a32e22]'
                  : 'text-[#84715b]'
              }`}
            >
              {sender.length}/{MAX_SENDER_LENGTH}
            </span>
          </div>

          {senderIssue && (
            <div
              role="alert"
              className="flex items-start gap-1.5 rounded-md bg-[#a63428]/10 border border-[#a63428]/28 px-2 py-1 text-[11px] leading-snug text-[#7e1f16] font-medium"
            >
              <ShieldAlert className="w-3.5 h-3.5 mt-[1px] shrink-0" />
              <span>{senderIssue.message}</span>
            </div>
          )}
        </div>

        {/* Message Field Written Directly on Classic Notebook Rules */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="tuktak-message"
              className="font-bold text-[#5a4937] select-none"
            >
              Message (Bangla / Banglish / English)
            </label>
            <span
              className={`lcd-font text-[10.5px] font-bold ${
                charsRemaining <= 15 ? 'text-[#9d4816]' : 'text-[#84715b]'
              }`}
            >
              {charCount}/{MAX_MESSAGE_LENGTH}
            </span>
          </div>

          <textarea
            id="tuktak-message"
            rows={3}
            value={message}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(e) => {
              onMessageChange(e.target.value);
              if (showEmptyErrors) setShowEmptyErrors(false);
            }}
            placeholder="চলে আয় ছাদে, চা বানাচ্ছি... typing mirrors live on the phone screen."
            className="memo-ruled-lines w-full bg-transparent text-[13.5px] font-medium leading-[26px] text-[#1c2434] placeholder:text-[#968571] placeholder:font-normal resize-none focus:outline-none py-[1px]"
          />

          {messageIssue && (
            <div
              role="alert"
              className="flex items-start gap-1.5 rounded-md bg-[#a63428]/10 border border-[#a63428]/28 px-2 py-1 text-[11px] leading-snug text-[#7e1f16] font-medium"
            >
              <ShieldAlert className="w-3.5 h-3.5 mt-[1px] shrink-0" />
              <span>{messageIssue.message}</span>
            </div>
          )}
        </div>

        {/* Screen Backlight Filter Tabs + Test Alert Beep */}
        <div className="flex flex-col gap-1.5 pt-0.5">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-bold text-[#5a4937]">
              Screen Backlight
            </span>
            <button
              type="button"
              onClick={onPreviewIncomingAlert}
              disabled={!hasAnyDraft}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5e4a33] hover:text-[#1f1811] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Trigger the 1 New Message alert preview on the handset"
            >
              <BellRing className="w-3 h-3" />
              <span>Preview Alert</span>
            </button>
          </div>

          <div
            className="grid grid-cols-3 gap-1.5"
            role="radiogroup"
            aria-label="Choose LCD backlight color"
          >
            {LCD_THEME_LIST.map((preset) => {
              const selected = preset.id === themeId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onThemeChange(preset.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 border text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#2a231c] border-[#2a231c] text-[#f5ebd8] shadow-[0_2px_6px_rgba(34,24,14,0.28)]'
                      : 'bg-[#e7dac1]/65 border-[#8c765a]/35 text-[#3b2f23] hover:bg-[#e5d5b6]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-black/30"
                    style={{
                      backgroundColor: preset.swatchHex,
                      boxShadow: selected
                        ? `0 0 7px ${preset.swatchHex}`
                        : 'none',
                    }}
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="text-[11px] font-bold truncate">
                      {preset.shortLabel}
                    </div>
                    <div
                      className={`text-[9px] truncate ${
                        selected ? 'text-[#d9cab1]' : 'text-[#6c5944]'
                      }`}
                    >
                      {preset.banglaName}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dual Era-Matched Action Row: Create #Link + Save PNG Card */}
        <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1fr] gap-2 pt-1">
          <button
            type="submit"
            className="memo-btn-ink inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2.5 text-[13px] font-bold cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-[#dfb56a]" />
            <span>Create Share Link</span>
          </button>

          <button
            type="button"
            onClick={handlePngClick}
            disabled={isExportingPng}
            className="memo-btn-paper inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-[12.5px] font-bold cursor-pointer disabled:opacity-60"
            title="Download a high-resolution standalone 2011 TukTak PNG card"
          >
            {isExportingPng ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Rendering…</span>
              </>
            ) : pngSavedFeedback ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#2f6b2e]" />
                <span>Saved PNG!</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-[#5a4732]" />
                <span>Save PNG Card</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Compact Tear-Off Share Link Strip when Generated */}
      {generatedUrl && (
        <div className="mt-0.5 pt-2.5 border-t border-dashed border-[#8a7254]/45 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-[#352a1e]">
              Private #link ready to share
            </span>
            <button
              type="button"
              onClick={onOpenGeneratedAsReceiver}
              className="inline-flex items-center gap-1 font-semibold text-[#5b4428] hover:text-[#1f160c] underline underline-offset-2 cursor-pointer"
            >
              <span>Open as receiver</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              readOnly
              value={generatedUrl}
              aria-label="Generated shareable TukTak link"
              onFocus={(e) => e.currentTarget.select()}
              className="lcd-font flex-1 min-w-0 bg-[#e6d8bd]/85 border border-[#8e785c]/40 rounded-md px-2 py-1.5 text-[10.5px] text-[#261f17] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="memo-btn-ink inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-bold cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#a7d676]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#dfb56a]" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
