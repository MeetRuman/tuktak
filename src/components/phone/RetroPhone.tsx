import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { LcdThemeConfig, PhoneScreen, SmsMessage } from '../../types';
import {
  soundEngine,
  triggerHaptic,
  type KeySoundVariant,
} from '../../utils/soundEngine';
import { LcdScreen } from './LcdScreen';
import { PhoneKeypad, type PhoneKeyId } from './PhoneKeypad';

interface RetroPhoneProps {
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
  hasUnreadAlert: boolean;
  onPhoneAction: (key: PhoneKeyId) => void;
  onSelectInboxItem: (index: number) => void;
  onSelectMenuItem: (index: number) => void;
  onSelectSettingItem: (index: number) => void;
}

function getSoundVariant(key: PhoneKeyId): KeySoundVariant {
  if (key === 'end') return 'end';
  if (key === 'softLeft' || key === 'softRight' || key === 'call') return 'soft';
  if (
    key === 'up' ||
    key === 'down' ||
    key === 'left' ||
    key === 'right' ||
    key === 'ok'
  ) {
    return 'nav';
  }
  return 'num';
}

export const RetroPhone: React.FC<RetroPhoneProps> = ({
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
  hasUnreadAlert,
  onPhoneAction,
  onSelectInboxItem,
  onSelectMenuItem,
  onSelectSettingItem,
}) => {
  const [activeKey, setActiveKey] = useState<PhoneKeyId | null>(null);
  const [readerScrollSignal, setReaderScrollSignal] = useState<{
    dir: 'up' | 'down';
    nonce: number;
  } | null>(null);
  const pressTimerRef = useRef<number | null>(null);

  const flashKeyPress = useCallback((key: PhoneKeyId) => {
    setActiveKey(key);
    if (pressTimerRef.current) {
      window.clearTimeout(pressTimerRef.current);
    }
    pressTimerRef.current = window.setTimeout(() => {
      setActiveKey(null);
    }, 125);
  }, []);

  const handleKey = useCallback(
    (key: PhoneKeyId) => {
      flashKeyPress(key);
      soundEngine.playKeyClick(getSoundVariant(key));
      triggerHaptic(10);

      if (screen === 'reader' && (key === 'up' || key === 'down')) {
        setReaderScrollSignal((prev) => ({
          dir: key,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        return;
      }

      onPhoneAction(key);
    },
    [flashKeyPress, onPhoneAction, screen]
  );

  // Physical keyboard support when user is not typing inside an input/textarea
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const keyMap: Record<string, PhoneKeyId> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        Enter: 'ok',
        ' ': 'ok',
        Escape: 'end',
        Backspace: 'softRight',
        '0': '0',
        '1': '1',
        '2': '2',
        '3': '3',
        '4': '4',
        '5': '5',
        '6': '6',
        '7': '7',
        '8': '8',
        '9': '9',
        '*': '*',
        '#': '#',
      };

      const mapped = keyMap[event.key];
      if (!mapped) return;

      event.preventDefault();
      handleKey(mapped);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKey]);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current) {
        window.clearTimeout(pressTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="relative flex flex-col items-center">
      {/* Brushed Titanium Outer Rim + Sculpted Candybar Silhouette */}
      <div
        className="phone-outer-rim relative w-[298px] sm:w-[314px] p-[5px] select-none"
        aria-label="TukTak TT-11 2011 button phone"
      >
        {/* Subtle side hardware grip/volume rocker notches */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[-2px] top-[118px] h-[54px] w-[3px] rounded-l-full bg-[#3f434c] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-2px] top-[146px] h-[34px] w-[3px] rounded-r-full bg-[#2c2f36]"
        />

        {/* Molded Satin Charcoal Handset Body */}
        <div className="phone-satin-body px-3.5 pt-2.5 pb-3 flex flex-col">
          {/* Top Earpiece Speaker Pill, Glowing LED Pinhole & Laser-Etched TUKTAK */}
          <div className="relative flex flex-col items-center pb-2">
            {/* Notification LED pinhole */}
            <div
              aria-hidden="true"
              className={`absolute right-2 top-0.5 w-2 h-2 rounded-full border border-black/70 transition-all duration-300 ${
                hasUnreadAlert ? 'animate-led-alert' : 'opacity-35'
              }`}
              style={{
                backgroundColor: hasUnreadAlert
                  ? `rgb(${theme.deskGlowRgb})`
                  : '#34373d',
                boxShadow: hasUnreadAlert
                  ? `0 0 8px rgba(${theme.deskGlowRgb}, 0.95)`
                  : 'inset 0 1px 1px rgba(0,0,0,0.7)',
              }}
            />

            {/* 5-Slot Recessed Metallic Speaker Pill */}
            <div
              className="flex items-center gap-[4px] px-3 py-1 rounded-full bg-[#111317] border border-white/10 shadow-[inset_0_1.5px_2px_rgba(0,0,0,0.95)]"
              aria-hidden="true"
            >
              {[0, 1, 2, 3, 4].map((slot) => (
                <span
                  key={slot}
                  className="block w-[7px] h-[2.5px] rounded-full bg-[#333740]"
                />
              ))}
            </div>

            {/* Laser-Etched Original Non-Branded Wordmark */}
            <div className="mt-1.5 text-[9.5px] font-semibold tracking-[0.34em] uppercase text-[#c7c0b3]/80">
              TUKTAK
            </div>
          </div>

          {/* Brushed Metallic Screen Bezel + Recessed Monochrome LCD */}
          <LcdScreen
            theme={theme}
            screen={screen}
            isMuted={isMuted}
            messages={messages}
            incomingMessage={incomingMessage}
            activeMessage={activeMessage}
            selectedInboxIndex={selectedInboxIndex}
            selectedMenuIndex={selectedMenuIndex}
            selectedSettingIndex={selectedSettingIndex}
            dialBuffer={dialBuffer}
            corruptedReason={corruptedReason}
            isPreviewingDraft={isPreviewingDraft}
            readerScrollSignal={readerScrollSignal}
            onLeftSoftkey={() => handleKey('softLeft')}
            onRightSoftkey={() => handleKey('softRight')}
            onSelectInboxItem={(idx) => {
              soundEngine.playKeyClick('nav');
              triggerHaptic(8);
              onSelectInboxItem(idx);
            }}
            onSelectMenuItem={(idx) => {
              soundEngine.playKeyClick('nav');
              triggerHaptic(8);
              onSelectMenuItem(idx);
            }}
            onSelectSettingItem={(idx) => {
              soundEngine.playKeyClick('soft');
              triggerHaptic(8);
              onSelectSettingItem(idx);
            }}
          />

          {/* Tactile Physical Navigation Cluster + Raised Rubberized Dome Keypad */}
          <PhoneKeypad
            onKey={handleKey}
            activeKey={activeKey}
            highlightOk={screen === 'incoming'}
            backlightGlowRgb={theme.deskGlowRgb}
          />

          {/* Subtle Chin Mic Slot */}
          <div className="mt-2.5 flex justify-center" aria-hidden="true">
            <span className="w-6 h-[2.5px] rounded-full bg-[#0e1013] shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
          </div>
        </div>
      </div>
    </div>
  );
};
