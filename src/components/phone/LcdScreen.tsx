import React, { useEffect, useRef, useState } from 'react';
import { getPhoneMenuItems } from '../../data/phoneMenu';
import { LCD_THEMES } from '../../data/themes';
import type { LcdThemeConfig, PhoneScreen, SmsMessage } from '../../types';
import {
  PixelAlertIcon,
  PixelBatteryIcon,
  PixelEnvelopeIcon,
  PixelMuteIcon,
  PixelSignalIcon,
} from './PixelIcons';

interface LcdScreenProps {
  theme: LcdThemeConfig;
  screen: PhoneScreen;
  isMuted: boolean;
  messages: SmsMessage[];
  incomingMessage: SmsMessage | null;
  activeMessage: SmsMessage | null;
  selectedInboxIndex: number;
  selectedMenuIndex: number;
  selectedSettingIndex: number;
  dialBuffer: string;
  corruptedReason: string;
  isPreviewingDraft: boolean;
  readerScrollSignal: { dir: 'up' | 'down'; nonce: number } | null;
  onLeftSoftkey: () => void;
  onRightSoftkey: () => void;
  onSelectInboxItem: (index: number) => void;
  onSelectMenuItem: (index: number) => void;
  onSelectSettingItem: (index: number) => void;
}

function useLiveClock(): { time: string; date: string } {
  const formatNow = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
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
    return {
      time: `${hh}:${mm}`,
      date: `${days[now.getDay()]} ${String(now.getDate()).padStart(2, '0')} ${months[now.getMonth()]}`,
    };
  };

  const [clock, setClock] = useState(formatNow);

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatNow()), 15000);
    return () => window.clearInterval(id);
  }, []);

  return clock;
}

export const LcdScreen: React.FC<LcdScreenProps> = ({
  theme,
  screen,
  isMuted,
  messages,
  incomingMessage,
  activeMessage,
  selectedInboxIndex,
  selectedMenuIndex,
  selectedSettingIndex,
  dialBuffer,
  corruptedReason,
  isPreviewingDraft,
  readerScrollSignal,
  onLeftSoftkey,
  onRightSoftkey,
  onSelectInboxItem,
  onSelectMenuItem,
  onSelectSettingItem,
}) => {
  const clock = useLiveClock();
  const readerRef = useRef<HTMLDivElement | null>(null);
  const inboxItemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [scrollMeta, setScrollMeta] = useState({
    canScroll: false,
    ratio: 0,
    thumbPct: 45,
  });

  const unreadCount = messages.filter((m) => m.unread).length;

  useEffect(() => {
    if (screen === 'inbox') {
      const el = inboxItemRefs.current[selectedInboxIndex];
      el?.scrollIntoView({ block: 'nearest' });
    }
  }, [screen, selectedInboxIndex]);

  useEffect(() => {
    if (screen === 'reader' && readerRef.current) {
      readerRef.current.scrollTop = 0;
      updateScrollMeta();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, activeMessage?.id, activeMessage?.body]);

  useEffect(() => {
    if (!readerScrollSignal || screen !== 'reader' || !readerRef.current) {
      return;
    }
    const delta = readerScrollSignal.dir === 'down' ? 42 : -42;
    readerRef.current.scrollBy({ top: delta, behavior: 'smooth' });
  }, [readerScrollSignal, screen]);

  const updateScrollMeta = () => {
    const el = readerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 2) {
      setScrollMeta({ canScroll: false, ratio: 0, thumbPct: 100 });
    } else {
      const ratio = Math.min(1, Math.max(0, el.scrollTop / maxScroll));
      const thumbPct = Math.max(
        24,
        Math.min(78, Math.round((el.clientHeight / el.scrollHeight) * 100))
      );
      setScrollMeta({ canScroll: true, ratio, thumbPct });
    }
  };

  useEffect(() => {
    if (screen !== 'reader') return;
    const raf = window.requestAnimationFrame(updateScrollMeta);
    return () => window.cancelAnimationFrame(raf);
  }, [screen, activeMessage?.body]);

  const menuOptions = getPhoneMenuItems({
    messageCount: messages.length,
    themeLabel: theme.shortLabel,
    isMuted,
  });

  const settingOptions = [
    {
      label: 'Backlight',
      value: LCD_THEMES[theme.id].shortLabel,
    },
    {
      label: 'Key Sound',
      value: isMuted ? 'Off' : 'On',
    },
    {
      label: 'Alert Ping',
      value: 'Test >',
    },
  ];

  const softkeys: { left: string; right: string; centerHint?: string } = (() => {
    switch (screen) {
      case 'standby':
        return {
          left: 'Menu',
          right: dialBuffer ? 'Clear' : 'Inbox',
        };
      case 'incoming':
        return {
          left: 'Read',
          right: 'Later',
          centerHint: 'OK',
        };
      case 'menu':
        return { left: 'Select', right: 'Back' };
      case 'inbox':
        return { left: 'Open', right: 'Back' };
      case 'reader':
        return {
          left: isPreviewingDraft
            ? 'Share'
            : activeMessage?.id === 'welcome-tuktak'
              ? 'Write'
              : 'Reply',
          right: 'Inbox',
          centerHint: scrollMeta.canScroll ? '↕' : undefined,
        };
      case 'settings':
        return { left: 'Change', right: 'Back' };
      case 'about':
        return { left: 'Inbox', right: 'Back' };
      case 'corrupted':
        return { left: 'Inbox', right: 'Home' };
    }
  })();

  return (
    /* Classic 2011 Brushed Metallic-Graphite Screen Surround Bezel */
    <div className="phone-metallic-bezel rounded-[18px] p-[6px] pb-[4px]">
      <div className="phone-screen-cavity rounded-[12px] p-[6px]">
        <div
          className="lcd-font lcd-ink-shadow phone-lcd-panel relative h-[202px] sm:h-[210px] w-full rounded-[6px] overflow-hidden flex flex-col select-none transition-colors duration-300"
          style={{
            background: `linear-gradient(168deg, ${theme.lcdBgStart} 0%, ${theme.lcdBgEnd} 100%)`,
            color: theme.lcdInk,
            boxShadow: `inset 0 3px 9px ${theme.lcdShadowInset}, inset 0 0 0 1px rgba(0,0,0,0.22), 0 0 16px ${theme.lcdBorderGlow}`,
          }}
          role="region"
          aria-label="TukTak monochrome LCD display"
        >
          {/* Authentic side-LED backlight edge bleed, dot-matrix pixel grid & acrylic sheen */}
          <div
            className="lcd-edge-bleed pointer-events-none absolute inset-0 z-10"
            aria-hidden="true"
          />
          <div
            className="lcd-pixel-grid pointer-events-none absolute inset-0 z-20 opacity-90"
            aria-hidden="true"
          />
          <div
            className="lcd-glass-sheen pointer-events-none absolute inset-0 z-20"
            aria-hidden="true"
          />

          {/* Top LCD Status Bar */}
          <div
            className="relative z-10 flex items-center justify-between px-2 py-1 text-[10px] font-semibold tracking-tight border-b"
            style={{ borderColor: 'rgba(0,0,0,0.16)' }}
          >
            <div className="flex items-center gap-1.5">
              <PixelSignalIcon className="w-[15px] h-[10px]" />
              <span className="text-[9.5px] font-bold tracking-wider uppercase">
                {isPreviewingDraft ? 'LIVE DRAFT' : 'TT-11'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {isMuted && <PixelMuteIcon className="w-3 h-2.5 opacity-85" />}
              {unreadCount > 0 && screen === 'standby' && (
                <PixelEnvelopeIcon className="w-3.5 h-2.5" />
              )}
              <span className="text-[10px] font-bold">{clock.time}</span>
              <PixelBatteryIcon className="w-[17px] h-[9.5px]" />
            </div>
          </div>

          {/* Dynamic LCD Body */}
          <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden px-2.5 py-1.5">
            {/* 1. STANDBY / HOME */}
            {screen === 'standby' && (
              <div className="flex-1 flex flex-col items-center justify-between py-1 text-center">
                <div className="text-[10px] font-semibold tracking-[0.14em] uppercase opacity-75">
                  টুকটাক · TUKTAK
                </div>

                {dialBuffer ? (
                  <div className="w-full px-1 py-2 border-y border-current/25">
                    <div className="text-[9.5px] uppercase tracking-wider opacity-65 mb-0.5">
                      Keypad Input
                    </div>
                    <div className="text-[20px] font-bold tracking-[0.12em] leading-none truncate">
                      {dialBuffer}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="text-[32px] font-bold leading-none tracking-[0.06em]">
                      {clock.time}
                    </div>
                    <div className="mt-1 text-[10.5px] font-semibold opacity-80">
                      {clock.date} · 2011
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onRightSoftkey}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] text-[10px] font-semibold border border-current/30 hover:bg-black/10 transition-colors cursor-pointer"
                >
                  <PixelEnvelopeIcon className="w-3.5 h-2.5" />
                  <span>
                    {unreadCount > 0
                      ? `${unreadCount} New · Open Inbox`
                      : `${messages.length} Messages in Inbox`}
                  </span>
                </button>
              </div>
            )}

            {/* 2. INCOMING "1 NEW MESSAGE" ALERT */}
            {screen === 'incoming' && incomingMessage && (
              <button
                type="button"
                onClick={onLeftSoftkey}
                className="flex-1 w-full flex flex-col items-center justify-center text-center cursor-pointer focus:outline-none"
                aria-label={`1 New Message from ${incomingMessage.sender}. Press to read.`}
              >
                <div
                  className="w-full rounded-[4px] border-2 px-2.5 py-2.5 flex flex-col items-center gap-1.5"
                  style={{
                    borderColor: theme.lcdInk,
                    backgroundColor: 'rgba(0,0,0,0.05)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <PixelEnvelopeIcon className="w-6 h-4 animate-bounce" />
                    <span className="text-[12.5px] font-bold tracking-tight uppercase">
                      1 New Message
                    </span>
                  </div>

                  <div
                    className="w-full h-[1px] opacity-30"
                    style={{ backgroundColor: theme.lcdInk }}
                  />

                  <div className="text-[11px] font-semibold leading-snug max-w-full truncate">
                    From: {incomingMessage.sender}
                  </div>

                  <div
                    className="mt-0.5 px-2 py-[2px] rounded-[2px] text-[9.5px] font-bold tracking-wider uppercase"
                    style={{
                      backgroundColor: theme.lcdHighlightBg,
                      color: theme.lcdHighlightText,
                    }}
                  >
                    Press OK to Read
                  </div>
                </div>
              </button>
            )}

            {/* 3. MAIN MENU */}
            {screen === 'menu' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider pb-1 mb-1 border-b border-current/20">
                  <span>Menu</span>
                  <span>
                    {selectedMenuIndex + 1}/{menuOptions.length}
                  </span>
                </div>
                <div className="flex-1 flex flex-col justify-between gap-0.5 overflow-hidden">
                  {menuOptions.map((item, idx) => {
                    const selected = idx === selectedMenuIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectMenuItem(idx)}
                        className="w-full flex items-center justify-between px-1.5 py-[3px] rounded-[2px] text-left text-[11px] font-semibold transition-colors cursor-pointer"
                        style={
                          selected
                            ? {
                                backgroundColor: theme.lcdHighlightBg,
                                color: theme.lcdHighlightText,
                              }
                            : undefined
                        }
                      >
                        <span className="truncate">
                          {item.num}. {item.label}
                        </span>
                        {item.sublabel && (
                          <span className="text-[9.5px] opacity-80 ml-1 shrink-0">
                            {item.sublabel}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. INBOX LIST */}
            {screen === 'inbox' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider pb-1 mb-1 border-b border-current/20">
                  <span>Inbox</span>
                  <span>
                    {messages.length > 0
                      ? `${selectedInboxIndex + 1}/${messages.length}`
                      : '0/0'}
                  </span>
                </div>

                <div className="lcd-scroll flex-1 overflow-y-auto space-y-0.5 pr-0.5">
                  {messages.map((msg, idx) => {
                    const selected = idx === selectedInboxIndex;
                    return (
                      <button
                        key={msg.id}
                        ref={(el) => {
                          inboxItemRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => onSelectInboxItem(idx)}
                        className="w-full flex items-start gap-1.5 px-1.5 py-[3.5px] rounded-[2px] text-left transition-colors cursor-pointer"
                        style={
                          selected
                            ? {
                                backgroundColor: theme.lcdHighlightBg,
                                color: theme.lcdHighlightText,
                              }
                            : undefined
                        }
                      >
                        <PixelEnvelopeIcon
                          open={!msg.unread}
                          className="w-3.5 h-2.5 mt-[3px] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1 text-[10.5px] font-bold leading-tight">
                            <span className="truncate">{msg.sender}</span>
                            <span className="text-[9px] opacity-75 shrink-0">
                              {msg.timestamp}
                            </span>
                          </div>
                          <div className="text-[10px] opacity-80 truncate leading-tight mt-[1px]">
                            {msg.body}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. MESSAGE READER */}
            {screen === 'reader' && activeMessage && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between gap-1.5 pb-1 mb-1 border-b border-current/25">
                  <span className="text-[11px] font-bold truncate">
                    {activeMessage.sender}
                  </span>
                  <span className="text-[9.5px] font-semibold opacity-75 shrink-0">
                    {activeMessage.timestamp} · {activeMessage.dateLabel}
                  </span>
                </div>

                <div className="relative flex-1 min-h-0 flex gap-1.5">
                  <div
                    ref={readerRef}
                    onScroll={updateScrollMeta}
                    className="lcd-scroll flex-1 min-h-0 overflow-y-auto pr-0.5 text-[12px] font-semibold leading-[1.48] whitespace-pre-wrap break-words"
                  >
                    {activeMessage.body}
                  </div>

                  {scrollMeta.canScroll && (
                    <div
                      className="w-[4px] shrink-0 rounded-[1px] relative my-0.5"
                      style={{ backgroundColor: 'rgba(0,0,0,0.14)' }}
                      aria-hidden="true"
                    >
                      <div
                        className="w-full rounded-[1px] absolute left-0 transition-all duration-100"
                        style={{
                          backgroundColor: theme.lcdInk,
                          height: `${scrollMeta.thumbPct}%`,
                          top: `${scrollMeta.ratio * (100 - scrollMeta.thumbPct)}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 6. SETTINGS */}
            {screen === 'settings' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider pb-1 mb-1.5 border-b border-current/20">
                  <span>Settings</span>
                  <span>TT-11</span>
                </div>
                <div className="space-y-1">
                  {settingOptions.map((opt, idx) => {
                    const selected = idx === selectedSettingIndex;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onSelectSettingItem(idx)}
                        className="w-full flex items-center justify-between px-1.5 py-1.5 rounded-[2px] text-[11px] font-semibold cursor-pointer"
                        style={
                          selected
                            ? {
                                backgroundColor: theme.lcdHighlightBg,
                                color: theme.lcdHighlightText,
                              }
                            : undefined
                        }
                      >
                        <span>{opt.label}</span>
                        <span className="text-[10px] font-bold">
                          [{opt.value}]
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-auto text-[9.5px] opacity-75 text-center pb-0.5">
                  Tip: Press * for backlight, # for mute
                </div>
              </div>
            )}

            {/* 7. ABOUT TT-11 */}
            {screen === 'about' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-1 px-1">
                <div className="text-[13px] font-bold tracking-wider">
                  টুকটাক · TT-11
                </div>
                <div className="text-[10px] font-semibold opacity-80">
                  2011 Nostalgia Edition · v2.0
                </div>
                <div className="w-full border-t border-current/20 my-1" />
                <div className="text-[10.5px] leading-[1.42] font-medium">
                  160-char SMS links encoded in the #hash fragment. Zero
                  servers, zero tracking.
                </div>
              </div>
            )}

            {/* 8. CORRUPTED / TAMPERED URL SCREEN */}
            {screen === 'corrupted' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5 px-1">
                <PixelAlertIcon className="w-6 h-5" />
                <div className="text-[11.5px] font-bold uppercase tracking-wide">
                  Message Corrupted
                </div>
                <div className="text-[10.5px] leading-[1.4] font-medium opacity-90">
                  {corruptedReason || 'Message corrupted or empty.'}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Softkey Bar inside LCD */}
          <div
            className="relative z-10 flex items-center justify-between px-2 py-[3px] text-[10.5px] font-bold border-t"
            style={{ borderColor: 'rgba(0,0,0,0.16)' }}
          >
            <button
              type="button"
              onClick={onLeftSoftkey}
              className="px-1 -mx-1 rounded-[2px] hover:bg-black/10 transition-colors cursor-pointer"
            >
              {softkeys.left}
            </button>

            {softkeys.centerHint && (
              <span className="text-[9.5px] font-bold opacity-75">
                {softkeys.centerHint}
              </span>
            )}

            <button
              type="button"
              onClick={onRightSoftkey}
              className="px-1 -mx-1 rounded-[2px] hover:bg-black/10 transition-colors cursor-pointer"
            >
              {softkeys.right}
            </button>
          </div>
        </div>
      </div>

      {/* Stamped Model Badge in Metallic Screen Bezel Chin */}
      <div
        className="pt-[3px] pb-[1px] text-center lcd-font text-[8px] font-bold tracking-[0.26em] text-[#dbd5c9]/65 uppercase select-none"
        aria-hidden="true"
      >
        TT-11
      </div>
    </div>
  );
};
