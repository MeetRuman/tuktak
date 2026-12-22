import React from 'react';
import {
  Phone,
  PhoneOff,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Mail,
  Sun,
  VolumeX,
} from 'lucide-react';

export type PhoneKeyId =
  | 'softLeft'
  | 'softRight'
  | 'call'
  | 'end'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'ok'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '*'
  | '0'
  | '#';

interface PhoneKeypadProps {
  onKey: (key: PhoneKeyId) => void;
  activeKey: PhoneKeyId | null;
  highlightOk?: boolean;
  backlightGlowRgb: string;
}

const DIAL_KEYS: Array<{
  id: PhoneKeyId;
  digit: string;
  sub?: string;
  icon?: 'mail' | 'sun' | 'space' | 'mute';
  hasHomingNub?: boolean;
  label: string;
}> = [
  { id: '1', digit: '1', icon: 'mail', label: 'Key 1' },
  { id: '2', digit: '2', sub: 'ABC', label: 'Key 2 ABC' },
  { id: '3', digit: '3', sub: 'DEF', label: 'Key 3 DEF' },
  { id: '4', digit: '4', sub: 'GHI', label: 'Key 4 GHI' },
  { id: '5', digit: '5', sub: 'JKL', hasHomingNub: true, label: 'Key 5 JKL' },
  { id: '6', digit: '6', sub: 'MNO', label: 'Key 6 MNO' },
  { id: '7', digit: '7', sub: 'PQRS', label: 'Key 7 PQRS' },
  { id: '8', digit: '8', sub: 'TUV', label: 'Key 8 TUV' },
  { id: '9', digit: '9', sub: 'WXYZ', label: 'Key 9 WXYZ' },
  { id: '*', digit: '*', icon: 'sun', label: 'Star key — cycle backlight' },
  { id: '0', digit: '0', icon: 'space', label: 'Key 0' },
  { id: '#', digit: '#', icon: 'mute', label: 'Hash key — toggle sound mute' },
];

export const PhoneKeypad: React.FC<PhoneKeypadProps> = ({
  onKey,
  activeKey,
  highlightOk = false,
  backlightGlowRgb,
}) => {
  const legendGlowColor = `rgba(${backlightGlowRgb}, 0.78)`;

  return (
    <div className="flex flex-col gap-2.5 pt-2.5">
      {/* Upper Navigation Cluster: Softkeys + Call/End flanking Metallic 4-Way D-Pad */}
      <div className="grid grid-cols-[1fr_102px_1fr] items-center gap-2 px-0.5">
        {/* Left Column: Left Softkey + Call Key */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-label="Left softkey"
            data-pressed={activeKey === 'softLeft'}
            onClick={() => onKey('softLeft')}
            className="rubber-key h-[29px] rounded-[9px] flex items-center justify-center cursor-pointer"
          >
            <span className="block w-5 h-[2.5px] rounded-full bg-[#e4ded2]/90" />
          </button>

          <button
            type="button"
            aria-label="Call or open inbox"
            data-pressed={activeKey === 'call'}
            onClick={() => onKey('call')}
            className="rubber-key h-[31px] rounded-[9px] flex items-center justify-center cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5 text-[#75c27b]" strokeWidth={2.3} />
          </button>
        </div>

        {/* Center: Brushed Metallic 4-way D-pad Ring with Recessed Center OK */}
        <div className="dpad-ring relative mx-auto w-[96px] h-[72px] rounded-[23px] flex items-center justify-center">
          {/* Up */}
          <button
            type="button"
            aria-label="Navigate up"
            data-pressed={activeKey === 'up'}
            onClick={() => onKey('up')}
            className="absolute top-0 left-1/2 -translate-x-1/2 w-11 h-[22px] flex items-center justify-center text-[#ebe4d7]/80 hover:text-white active:scale-90 transition cursor-pointer rounded-t-[16px]"
          >
            <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.6} />
          </button>

          {/* Down */}
          <button
            type="button"
            aria-label="Navigate down"
            data-pressed={activeKey === 'down'}
            onClick={() => onKey('down')}
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-11 h-[22px] flex items-center justify-center text-[#ebe4d7]/80 hover:text-white active:scale-90 transition cursor-pointer rounded-b-[16px]"
          >
            <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.6} />
          </button>

          {/* Left */}
          <button
            type="button"
            aria-label="Navigate left"
            data-pressed={activeKey === 'left'}
            onClick={() => onKey('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 w-[26px] h-10 flex items-center justify-center text-[#ebe4d7]/80 hover:text-white active:scale-90 transition cursor-pointer rounded-l-[16px]"
          >
            <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2.6} />
          </button>

          {/* Right */}
          <button
            type="button"
            aria-label="Navigate right"
            data-pressed={activeKey === 'right'}
            onClick={() => onKey('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 w-[26px] h-10 flex items-center justify-center text-[#ebe4d7]/80 hover:text-white active:scale-90 transition cursor-pointer rounded-r-[16px]"
          >
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.6} />
          </button>

          {/* Center OK Button */}
          <button
            type="button"
            aria-label="OK — confirm or read message"
            data-pressed={activeKey === 'ok'}
            onClick={() => onKey('ok')}
            className="dpad-ok relative z-10 w-[44px] h-[30px] rounded-[11px] flex items-center justify-center text-[10px] font-bold tracking-widest uppercase text-[#f3ede2] cursor-pointer"
            style={
              highlightOk
                ? {
                    boxShadow: `inset 0 1px 1px rgba(255,248,236,0.24), 0 0 0 2.5px #15171b, 0 0 14px rgba(${backlightGlowRgb}, 0.72)`,
                  }
                : undefined
            }
          >
            OK
          </button>
        </div>

        {/* Right Column: Right Softkey + End/Home Key */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-label="Right softkey"
            data-pressed={activeKey === 'softRight'}
            onClick={() => onKey('softRight')}
            className="rubber-key h-[29px] rounded-[9px] flex items-center justify-center cursor-pointer"
          >
            <span className="block w-5 h-[2.5px] rounded-full bg-[#e4ded2]/90" />
          </button>

          <button
            type="button"
            aria-label="End or return to home screen"
            data-pressed={activeKey === 'end'}
            onClick={() => onKey('end')}
            className="rubber-key h-[31px] rounded-[9px] flex items-center justify-center cursor-pointer"
          >
            <PhoneOff className="w-3.5 h-3.5 text-[#de7366]" strokeWidth={2.3} />
          </button>
        </div>
      </div>

      {/* Subtle Molded Metallic Trim Ridge Separating Nav & Numpad */}
      <div className="h-[1px] mx-2 bg-gradient-to-r from-transparent via-white/15 to-transparent" />

      {/* 12-Key Raised Rubberized Dome Keypad with Backlight-Tinted Legends & '5' Homing Nub */}
      <div className="phone-numpad grid grid-cols-3 gap-x-2.5 gap-y-[7px] px-0.5">
        {DIAL_KEYS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            data-pressed={activeKey === item.id}
            onClick={() => onKey(item.id)}
            className="rubber-key phone-dial-key h-[37px] sm:h-[38px] rounded-[12px] flex items-center justify-center gap-1.5 px-2 cursor-pointer"
          >
            <span className="text-[15px] font-bold leading-none text-[#f4efe5]">
              {item.digit}
            </span>

            {item.sub ? (
              <span
                className="text-[8.5px] font-semibold tracking-[0.07em] uppercase translate-y-[1px] transition-colors duration-300"
                style={{ color: legendGlowColor }}
              >
                {item.sub}
              </span>
            ) : item.icon === 'mail' ? (
              <Mail
                className="w-[10px] h-[10px] transition-colors duration-300"
                style={{ color: legendGlowColor }}
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : item.icon === 'sun' ? (
              <Sun
                className="w-[10px] h-[10px] transition-colors duration-300"
                style={{ color: legendGlowColor }}
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : item.icon === 'mute' ? (
              <VolumeX
                className="w-[10px] h-[10px] transition-colors duration-300"
                style={{ color: legendGlowColor }}
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <span
                className="inline-block w-2.5 h-[4px] border-x border-b translate-y-[2px] transition-colors duration-300"
                style={{ borderColor: legendGlowColor }}
                aria-hidden="true"
              />
            )}

            {/* Iconic 2011 tactile raised homing nub on the '5' key */}
            {item.hasHomingNub && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[3.5px] left-1/2 -translate-x-1/2 w-[3.5px] h-[3.5px] rounded-full bg-[#e6dfd2]/55 shadow-[0_0.5px_1px_rgba(0,0,0,0.85)]"
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
