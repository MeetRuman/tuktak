import React from 'react';
import { Volume2, VolumeX, ArrowLeft, ShieldCheck } from 'lucide-react';
import type { LcdThemeConfig } from '../../types';
import { NostalgicBackdrop } from './NostalgicBackdrop';

interface DeskSceneProps {
  theme: LcdThemeConfig;
  isMuted: boolean;
  onToggleMute: () => void;
  isReceiverMode: boolean;
  hasActiveAlert: boolean;
  onExitReceiverMode?: () => void;
  children: React.ReactNode;
}

export const DeskScene: React.FC<DeskSceneProps> = ({
  theme,
  isMuted,
  onToggleMute,
  isReceiverMode,
  hasActiveAlert,
  onExitReceiverMode,
  children,
}) => {
  return (
    <div className="sunlit-canvas relative min-h-[100dvh] w-full flex flex-col justify-between overflow-x-hidden text-[#282018]">
      {/* Bright, Lively Editorial-Illustrated 2011 Sunlit Backdrop */}
      <NostalgicBackdrop
        theme={theme}
        isReceiverMode={isReceiverMode}
        hasActiveAlert={hasActiveAlert}
      />

      {/* Crisp Sunlit Top Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-1 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {isReceiverMode && onExitReceiverMode ? (
            <button
              type="button"
              onClick={onExitReceiverMode}
              className="tactile-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
              title="Open TukTak Composer & Inbox"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#a95d1e]" />
              <span>Write your own</span>
            </button>
          ) : (
            <div className="flex items-baseline gap-2.5 select-none">
              <span className="text-lg sm:text-xl font-bold tracking-tight text-[#231b14]">
                টুকটাক
              </span>
              <span className="lcd-font text-[10.5px] font-bold tracking-[0.2em] uppercase text-[#8b5524]">
                TukTak · 2011
              </span>
            </div>
          )}
        </div>

        {/* Center Brand subtly shown in Receiver Mode */}
        {isReceiverMode && (
          <div className="hidden sm:flex items-baseline gap-2 select-none">
            <span className="text-base font-bold text-[#231b14]">টুকটাক</span>
            <span className="lcd-font text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#8b5524]">
              TukTak · 2011
            </span>
          </div>
        )}

        {/* Right Controls: Audio Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute keypad sound' : 'Mute keypad sound'}
            aria-pressed={!isMuted}
            className="tactile-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-[#8a7560]" />
                <span className="text-[#6f5d4b]">Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#a95d1e]" />
                <span className="text-[#261e16]">Sound On</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-1.5 flex flex-col justify-center">
        {children}
      </main>

      {/* Crisp, Legible 1-Line Privacy Footer Over Illustrated Rooftop Horizon */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pb-2.5 pt-1 flex justify-center">
        <p className="inline-block rounded-full bg-[#fffaf0]/85 border border-[#b0916d]/30 px-3.5 py-1 text-[11px] sm:text-xs text-[#3b2f23] text-center leading-relaxed shadow-[0_2px_10px_rgba(74,52,26,0.08)]">
          <ShieldCheck
            className="inline-block w-3.5 h-3.5 text-[#9c5a20] align-[-2px] mr-1.5"
            aria-hidden="true"
          />
          <span>
            100% private &amp; client-side — messages stay inside the{' '}
            <span className="lcd-font font-bold text-[#754215]">#link</span>{' '}
            fragment and never touch any server.
          </span>
        </p>
      </footer>
    </div>
  );
};
