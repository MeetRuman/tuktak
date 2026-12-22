import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Download, Loader2, PenLine, Smartphone } from 'lucide-react';
import { MessageComposer } from './components/composer/MessageComposer';
import type { PhoneKeyId } from './components/phone/PhoneKeypad';
import { RetroPhone } from './components/phone/RetroPhone';
import { DeskScene } from './components/scene/DeskScene';
import { STARTER_INBOX_MESSAGES } from './data/inboxMessages';
import { LCD_THEMES, LCD_THEME_LIST } from './data/themes';
import type { LcdThemeId, PhoneScreen, SmsMessage } from './types';
import { exportTukTakPngCard } from './utils/cardExporter';
import { buildShareableUrl, decodeSmsFromLocation } from './utils/codec';
import { validateSmsInput } from './utils/security';
import { soundEngine } from './utils/soundEngine';

const MENU_LENGTH = 5;
const SETTINGS_LENGTH = 3;

export function App() {
  const initialDecode = useMemo(
    () => decodeSmsFromLocation(window.location.search, window.location.hash),
    []
  );

  const [isReceiverMode, setIsReceiverMode] = useState<boolean>(
    initialDecode.status !== 'none'
  );
  const [themeId, setThemeId] = useState<LcdThemeId>(
    initialDecode.status === 'ok' ? initialDecode.theme : 'green'
  );
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEngine.isMuted());

  const [messages, setMessages] = useState<SmsMessage[]>(() => {
    if (initialDecode.status === 'ok') {
      return [initialDecode.message, ...STARTER_INBOX_MESSAGES];
    }
    return STARTER_INBOX_MESSAGES;
  });

  const [incomingMessage, setIncomingMessage] = useState<SmsMessage | null>(
    initialDecode.status === 'ok' ? initialDecode.message : null
  );
  const [corruptedReason, setCorruptedReason] = useState<string>(
    initialDecode.status === 'corrupted' ? initialDecode.reason : ''
  );

  const [screen, setScreen] = useState<PhoneScreen>(() => {
    if (initialDecode.status === 'ok') return 'incoming';
    if (initialDecode.status === 'corrupted') return 'corrupted';
    return 'reader';
  });

  const [selectedInboxIndex, setSelectedInboxIndex] = useState<number>(0);
  const [selectedMenuIndex, setSelectedMenuIndex] = useState<number>(0);
  const [selectedSettingIndex, setSelectedSettingIndex] = useState<number>(0);
  const [dialBuffer, setDialBuffer] = useState<string>('');

  // Composer memo slip state
  const [draftSender, setDraftSender] = useState<string>('');
  const [draftMessage, setDraftMessage] = useState<string>('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [isLivePreviewing, setIsLivePreviewing] = useState<boolean>(false);

  // PNG Card export feedback state
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);
  const [pngSavedFeedback, setPngSavedFeedback] = useState<boolean>(false);
  const pngTimerRef = useRef<number | null>(null);

  const senderInputRef = useRef<HTMLInputElement | null>(null);
  const phoneStageRef = useRef<HTMLDivElement | null>(null);

  const theme = LCD_THEMES[themeId];

  // Autoplay-safe subtle two-tone alert ping in Receiver Mode
  useEffect(() => {
    if (initialDecode.status !== 'ok') return;
    const played = soundEngine.playMessageAlert();
    if (played) return;

    const unlockAndPing = () => {
      soundEngine.playMessageAlert();
      window.removeEventListener('pointerdown', unlockAndPing);
    };
    window.addEventListener('pointerdown', unlockAndPing, { once: true });
    return () => window.removeEventListener('pointerdown', unlockAndPing);
  }, [initialDecode.status]);

  // Listen for both `#m=` hash changes and browser back/forward navigation
  useEffect(() => {
    const syncFromLocation = () => {
      const decoded = decodeSmsFromLocation(
        window.location.search,
        window.location.hash
      );
      if (decoded.status === 'ok') {
        setIsReceiverMode(true);
        setThemeId(decoded.theme);
        setIncomingMessage(decoded.message);
        setMessages((prev) => [
          decoded.message,
          ...prev.filter((m) => !m.isIncomingShared),
        ]);
        setSelectedInboxIndex(0);
        setIsLivePreviewing(false);
        setScreen('incoming');
        soundEngine.playMessageAlert();
      } else if (decoded.status === 'corrupted') {
        setIsReceiverMode(true);
        setCorruptedReason(decoded.reason);
        setIsLivePreviewing(false);
        setScreen('corrupted');
      } else {
        setIsReceiverMode(false);
        setIncomingMessage(null);
        setScreen('reader');
        setSelectedInboxIndex(0);
      }
    };

    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (pngTimerRef.current) window.clearTimeout(pngTimerRef.current);
    };
  }, []);

  const cycleTheme = useCallback(() => {
    setThemeId((prev) => {
      const idx = LCD_THEME_LIST.findIndex((t) => t.id === prev);
      const next = LCD_THEME_LIST[(idx + 1) % LCD_THEME_LIST.length];
      return next ? next.id : 'green';
    });
    setGeneratedUrl(null);
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setIsMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.playKeyClick('soft');
    }
  }, []);

  const markMessageRead = useCallback((id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, unread: false } : m))
    );
  }, []);

  const openMessageAtIndex = useCallback(
    (index: number) => {
      const safeIndex = Math.max(0, Math.min(messages.length - 1, index));
      const target = messages[safeIndex];
      if (!target) return;
      setSelectedInboxIndex(safeIndex);
      markMessageRead(target.id);
      setIsLivePreviewing(false);
      setScreen('reader');
    },
    [messages, markMessageRead]
  );

  const openComposerAndFocus = useCallback((replySender?: string | null) => {
    setIsReceiverMode(false);
    setIsLivePreviewing(false);
    setReplyingTo(replySender && replySender !== 'টুকটাক' ? replySender : null);
    if (window.location.search || window.location.hash) {
      window.history.pushState({}, '', window.location.pathname);
    }
    window.setTimeout(() => {
      senderInputRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      senderInputRef.current?.focus();
    }, 120);
  }, []);

  const activeDraftMessage: SmsMessage = useMemo(
    () => ({
      id: 'draft-preview',
      sender: draftSender.trim() || 'You',
      body:
        draftMessage.trim() ||
        'Write your 160-character note on the slip to watch it glow here…',
      timestamp: 'Now',
      dateLabel: 'Draft',
      unread: true,
    }),
    [draftSender, draftMessage]
  );

  const activeMessage: SmsMessage | null = useMemo(() => {
    if (isLivePreviewing && screen === 'reader') {
      return activeDraftMessage;
    }
    return messages[selectedInboxIndex] ?? messages[0] ?? null;
  }, [isLivePreviewing, screen, activeDraftMessage, messages, selectedInboxIndex]);

  const effectiveIncoming: SmsMessage | null = useMemo(() => {
    if (isLivePreviewing && screen === 'incoming') {
      return activeDraftMessage;
    }
    return incomingMessage ?? messages[0] ?? null;
  }, [isLivePreviewing, screen, activeDraftMessage, incomingMessage, messages]);

  const handleGenerateLink = useCallback(() => {
    const result = validateSmsInput(draftSender, draftMessage);
    if (!result.valid) return;
    const url = buildShareableUrl(
      result.sanitizedSender,
      result.sanitizedMessage,
      themeId
    );
    setGeneratedUrl(url);
    soundEngine.playMessageAlert();
  }, [draftSender, draftMessage, themeId]);

  const handleExportPng = useCallback(
    async (explicitMessage?: SmsMessage | null) => {
      if (isExportingPng) return;

      let exportSender = '';
      let exportBody = '';
      let exportTimestamp: string | undefined;
      let exportDate: string | undefined;

      if (explicitMessage) {
        exportSender = explicitMessage.sender;
        exportBody = explicitMessage.body;
        exportTimestamp = explicitMessage.timestamp;
        exportDate = explicitMessage.dateLabel;
      } else if (draftSender.trim() || draftMessage.trim()) {
        const result = validateSmsInput(draftSender, draftMessage);
        if (!result.valid) return;
        exportSender = result.sanitizedSender;
        exportBody = result.sanitizedMessage;
      } else if (activeMessage) {
        exportSender = activeMessage.sender;
        exportBody = activeMessage.body;
        exportTimestamp = activeMessage.timestamp;
        exportDate = activeMessage.dateLabel;
      } else {
        return;
      }

      setIsExportingPng(true);
      soundEngine.playKeyClick('soft');
      try {
        const outcome = await exportTukTakPngCard({
          sender: exportSender,
          message: exportBody,
          themeId,
          timestamp: exportTimestamp,
          dateLabel: exportDate,
        });
        if (outcome.ok) {
          setPngSavedFeedback(true);
          if (pngTimerRef.current) window.clearTimeout(pngTimerRef.current);
          pngTimerRef.current = window.setTimeout(
            () => setPngSavedFeedback(false),
            2400
          );
        }
      } finally {
        setIsExportingPng(false);
      }
    },
    [activeMessage, draftMessage, draftSender, isExportingPng, themeId]
  );

  const activateMenuIndex = useCallback(
    (index: number) => {
      setSelectedMenuIndex(index);
      switch (index) {
        case 0:
          setIsLivePreviewing(false);
          setScreen('inbox');
          break;
        case 1:
          openComposerAndFocus(null);
          break;
        case 2:
          setSelectedSettingIndex(0);
          setScreen('settings');
          break;
        case 3:
          handleToggleMute();
          break;
        case 4:
          setScreen('about');
          break;
      }
    },
    [handleToggleMute, openComposerAndFocus]
  );

  const activateSettingIndex = useCallback(
    (index: number) => {
      setSelectedSettingIndex(index);
      switch (index) {
        case 0:
          cycleTheme();
          break;
        case 1:
          handleToggleMute();
          break;
        case 2:
          soundEngine.playMessageAlert();
          break;
      }
    },
    [cycleTheme, handleToggleMute]
  );

  const handlePhoneAction = useCallback(
    (key: PhoneKeyId) => {
      // Global shortcuts: * cycles backlight (outside standby dialing), # toggles sound
      if (key === '#') {
        handleToggleMute();
        return;
      }
      if (key === '*' && !(screen === 'standby' && dialBuffer.length > 0)) {
        cycleTheme();
        return;
      }

      if (key === 'end') {
        setDialBuffer('');
        setIsLivePreviewing(false);
        setScreen('standby');
        return;
      }

      if (key === 'call') {
        if (screen === 'incoming') {
          if (isLivePreviewing) {
            setScreen('reader');
          } else if (incomingMessage) {
            const idx = messages.findIndex((m) => m.id === incomingMessage.id);
            openMessageAtIndex(idx >= 0 ? idx : 0);
          } else {
            openMessageAtIndex(0);
          }
          return;
        }
        if (screen === 'reader' && activeMessage && !isLivePreviewing) {
          openComposerAndFocus(
            activeMessage.id === 'welcome-tuktak' ? null : activeMessage.sender
          );
          return;
        }
        setIsLivePreviewing(false);
        setScreen('inbox');
        return;
      }

      switch (screen) {
        case 'incoming': {
          if (key === 'ok' || key === 'softLeft') {
            if (isLivePreviewing) {
              setScreen('reader');
            } else if (incomingMessage) {
              const idx = messages.findIndex(
                (m) => m.id === incomingMessage.id
              );
              openMessageAtIndex(idx >= 0 ? idx : 0);
            } else {
              openMessageAtIndex(0);
            }
          } else if (key === 'softRight') {
            setIsLivePreviewing(false);
            setScreen('standby');
          }
          break;
        }

        case 'standby': {
          if (key === 'softLeft' || key === 'ok') {
            setDialBuffer('');
            setScreen('menu');
          } else if (key === 'softRight') {
            if (dialBuffer.length > 0) {
              setDialBuffer((prev) => prev.slice(0, -1));
            } else {
              setScreen('inbox');
            }
          } else if (key === 'up') {
            setScreen('inbox');
          } else if (key === 'down') {
            setScreen('settings');
          } else if (key === 'left' || key === 'right') {
            cycleTheme();
          } else if (/^[0-9*]$/.test(key)) {
            setDialBuffer((prev) => (prev.length < 14 ? prev + key : prev));
          }
          break;
        }

        case 'menu': {
          if (key === 'up') {
            setSelectedMenuIndex(
              (prev) => (prev - 1 + MENU_LENGTH) % MENU_LENGTH
            );
          } else if (key === 'down') {
            setSelectedMenuIndex((prev) => (prev + 1) % MENU_LENGTH);
          } else if (key === 'ok' || key === 'softLeft') {
            activateMenuIndex(selectedMenuIndex);
          } else if (key === 'softRight') {
            setScreen('standby');
          } else if (['1', '2', '3', '4', '5'].includes(key)) {
            activateMenuIndex(Number(key) - 1);
          }
          break;
        }

        case 'inbox': {
          if (key === 'up') {
            setSelectedInboxIndex(
              (prev) => (prev - 1 + messages.length) % messages.length
            );
          } else if (key === 'down') {
            setSelectedInboxIndex((prev) => (prev + 1) % messages.length);
          } else if (key === 'ok' || key === 'softLeft') {
            openMessageAtIndex(selectedInboxIndex);
          } else if (key === 'softRight') {
            setScreen('standby');
          } else if (/^[1-9]$/.test(key)) {
            const targetIdx = Number(key) - 1;
            if (targetIdx < messages.length) {
              openMessageAtIndex(targetIdx);
            }
          }
          break;
        }

        case 'reader': {
          if (key === 'softLeft' || key === 'ok') {
            if (isLivePreviewing) {
              handleGenerateLink();
            } else if (activeMessage) {
              openComposerAndFocus(
                activeMessage.id === 'welcome-tuktak'
                  ? null
                  : activeMessage.sender
              );
            }
          } else if (key === 'softRight') {
            setIsLivePreviewing(false);
            setScreen('inbox');
          } else if (key === 'left' && !isLivePreviewing) {
            const prevIdx =
              (selectedInboxIndex - 1 + messages.length) % messages.length;
            openMessageAtIndex(prevIdx);
          } else if (key === 'right' && !isLivePreviewing) {
            const nextIdx = (selectedInboxIndex + 1) % messages.length;
            openMessageAtIndex(nextIdx);
          }
          break;
        }

        case 'settings': {
          if (key === 'up') {
            setSelectedSettingIndex(
              (prev) => (prev - 1 + SETTINGS_LENGTH) % SETTINGS_LENGTH
            );
          } else if (key === 'down') {
            setSelectedSettingIndex((prev) => (prev + 1) % SETTINGS_LENGTH);
          } else if (
            key === 'ok' ||
            key === 'softLeft' ||
            key === 'left' ||
            key === 'right'
          ) {
            activateSettingIndex(selectedSettingIndex);
          } else if (key === 'softRight') {
            setScreen('menu');
          }
          break;
        }

        case 'about': {
          if (key === 'softLeft' || key === 'ok') {
            setScreen('inbox');
          } else if (key === 'softRight') {
            setScreen('menu');
          }
          break;
        }

        case 'corrupted': {
          if (key === 'softLeft' || key === 'ok') {
            setIsReceiverMode(false);
            if (window.location.search || window.location.hash) {
              window.history.pushState({}, '', window.location.pathname);
            }
            setScreen('inbox');
          } else if (key === 'softRight') {
            setIsReceiverMode(false);
            if (window.location.search || window.location.hash) {
              window.history.pushState({}, '', window.location.pathname);
            }
            setScreen('standby');
          }
          break;
        }
      }
    },
    [
      activeMessage,
      activateMenuIndex,
      activateSettingIndex,
      cycleTheme,
      dialBuffer.length,
      handleGenerateLink,
      handleToggleMute,
      incomingMessage,
      isLivePreviewing,
      messages,
      openComposerAndFocus,
      openMessageAtIndex,
      screen,
      selectedInboxIndex,
      selectedMenuIndex,
      selectedSettingIndex,
    ]
  );

  const handleOpenGeneratedAsReceiver = useCallback(() => {
    if (!generatedUrl) return;
    try {
      const parsed = new URL(generatedUrl);
      window.history.pushState(
        {},
        '',
        `${parsed.pathname}${parsed.search}${parsed.hash}`
      );
      const decoded = decodeSmsFromLocation(parsed.search, parsed.hash);
      if (decoded.status === 'ok') {
        setIsReceiverMode(true);
        setThemeId(decoded.theme);
        setIncomingMessage(decoded.message);
        setMessages((prev) => [
          decoded.message,
          ...prev.filter((m) => !m.isIncomingShared),
        ]);
        setSelectedInboxIndex(0);
        setIsLivePreviewing(false);
        setScreen('incoming');
        soundEngine.playMessageAlert();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      // Ignore malformed url
    }
  }, [generatedUrl]);

  const handlePreviewIncomingAlert = useCallback(() => {
    setIsLivePreviewing(true);
    setScreen('incoming');
    soundEngine.playMessageAlert();
    phoneStageRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }, []);

  // Automatic effortless live mirroring when user types on the memo slip
  const handleDraftSenderChange = useCallback(
    (nextSender: string) => {
      setDraftSender(nextSender);
      setGeneratedUrl(null);
      const hasDraft = Boolean(nextSender.trim() || draftMessage.trim());
      if (hasDraft) {
        setIsLivePreviewing(true);
        if (screen !== 'reader' && screen !== 'incoming') {
          setScreen('reader');
        }
      } else {
        setIsLivePreviewing(false);
      }
    },
    [draftMessage, screen]
  );

  const handleDraftMessageChange = useCallback(
    (nextMessage: string) => {
      setDraftMessage(nextMessage);
      setGeneratedUrl(null);
      const hasDraft = Boolean(draftSender.trim() || nextMessage.trim());
      if (hasDraft) {
        setIsLivePreviewing(true);
        if (screen !== 'reader' && screen !== 'incoming') {
          setScreen('reader');
        }
      } else {
        setIsLivePreviewing(false);
      }
    },
    [draftSender, screen]
  );

  const hasUnreadAlert =
    screen === 'incoming' || messages.some((m) => m.unread);

  return (
    <DeskScene
      theme={theme}
      isMuted={isMuted}
      onToggleMute={handleToggleMute}
      isReceiverMode={isReceiverMode}
      hasActiveAlert={screen === 'incoming'}
      onExitReceiverMode={() => openComposerAndFocus(null)}
    >
      {isReceiverMode ? (
        /* RECEIVER MODE: Glowing 2011 handset takes center stage */
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="w-full flex flex-col items-center justify-center gap-3.5 py-1"
        >
          <div ref={phoneStageRef}>
            <RetroPhone
              theme={theme}
              screen={screen}
              isMuted={isMuted}
              messages={messages}
              incomingMessage={effectiveIncoming}
              activeMessage={activeMessage}
              selectedInboxIndex={selectedInboxIndex}
              selectedMenuIndex={selectedMenuIndex}
              selectedSettingIndex={selectedSettingIndex}
              dialBuffer={dialBuffer}
              corruptedReason={corruptedReason}
              isPreviewingDraft={false}
              hasUnreadAlert={hasUnreadAlert}
              onPhoneAction={handlePhoneAction}
              onSelectInboxItem={openMessageAtIndex}
              onSelectMenuItem={activateMenuIndex}
              onSelectSettingItem={activateSettingIndex}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 text-center">
            {screen === 'incoming' ? (
              <p className="rounded-full bg-[#fffaf0]/85 border border-[#b0916d]/30 px-3.5 py-1 text-xs text-[#3b2f23] shadow-[0_2px_8px_rgba(74,52,26,0.08)]">
                Press <strong className="font-bold text-[#1f1710]">OK</strong>{' '}
                on the phone to open your message
              </p>
            ) : screen === 'corrupted' ? (
              <button
                type="button"
                onClick={() => openComposerAndFocus(null)}
                className="tactile-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <PenLine className="w-3.5 h-3.5 text-[#e6bc72]" />
                <span>Send a New TukTak</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() =>
                    openComposerAndFocus(
                      activeMessage?.isIncomingShared
                        ? activeMessage.sender
                        : null
                    )
                  }
                  className="tactile-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <PenLine className="w-3.5 h-3.5 text-[#e6bc72]" />
                  <span>
                    {activeMessage?.isIncomingShared
                      ? `Reply to ${activeMessage.sender}`
                      : 'Write a TukTak Back'}
                  </span>
                </button>

                {activeMessage && (
                  <button
                    type="button"
                    onClick={() => void handleExportPng(activeMessage)}
                    disabled={isExportingPng}
                    className="tactile-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {isExportingPng ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#a95d1e]" />
                        <span>Saving…</span>
                      </>
                    ) : pngSavedFeedback ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2d6d2b]" />
                        <span>Saved PNG!</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5 text-[#a95d1e]" />
                        <span>Save PNG Card</span>
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </motion.div>
      ) : (
        /* COMPOSER MODE: Sculpted Handset Hero + 2011 Pocket Ruled-Paper Memo Slip */
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-12 xl:gap-16 py-1"
        >
          {/* Left / Hero: Sculpted TUKTAK TT-11 Handset */}
          <div
            ref={phoneStageRef}
            className="flex flex-col items-center gap-2.5 shrink-0"
          >
            <RetroPhone
              theme={theme}
              screen={screen}
              isMuted={isMuted}
              messages={messages}
              incomingMessage={effectiveIncoming}
              activeMessage={activeMessage}
              selectedInboxIndex={selectedInboxIndex}
              selectedMenuIndex={selectedMenuIndex}
              selectedSettingIndex={selectedSettingIndex}
              dialBuffer={dialBuffer}
              corruptedReason={corruptedReason}
              isPreviewingDraft={isLivePreviewing}
              hasUnreadAlert={hasUnreadAlert}
              onPhoneAction={handlePhoneAction}
              onSelectInboxItem={openMessageAtIndex}
              onSelectMenuItem={activateMenuIndex}
              onSelectSettingItem={activateSettingIndex}
            />

            {/* Subtle Hardware Hint + Mobile Jump Pill */}
            <div className="flex items-center gap-2 text-[11px] text-[#4c3c2d]">
              <span className="hidden lg:inline rounded-full bg-[#fffaf0]/78 border border-[#b69773]/28 px-3 py-0.5 font-medium">
                D-pad, softkeys, or arrow keys ·{' '}
                <span className="font-bold text-[#8c4f1d]">*</span> glow ·{' '}
                <span className="font-bold text-[#8c4f1d]">#</span> mute
              </span>
              <button
                type="button"
                onClick={() => {
                  senderInputRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  });
                  senderInputRef.current?.focus();
                }}
                className="lg:hidden tactile-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
              >
                <PenLine className="w-3.5 h-3.5 text-[#a95d1e]" />
                <span>Write on SMS slip</span>
              </button>
            </div>
          </div>

          {/* Right / Below: 2011 Pocket Ruled-Paper Memo Slip */}
          <div className="w-full max-w-[446px] flex flex-col items-center gap-2.5 pt-2 lg:pt-0">
            <MessageComposer
              sender={draftSender}
              message={draftMessage}
              themeId={themeId}
              replyingTo={replyingTo}
              generatedUrl={generatedUrl}
              isLivePreviewing={isLivePreviewing}
              isExportingPng={isExportingPng}
              pngSavedFeedback={pngSavedFeedback}
              senderInputRef={senderInputRef}
              onSenderChange={handleDraftSenderChange}
              onMessageChange={handleDraftMessageChange}
              onThemeChange={(nextTheme) => {
                setThemeId(nextTheme);
                setGeneratedUrl(null);
                soundEngine.playKeyClick('soft');
              }}
              onPreviewIncomingAlert={handlePreviewIncomingAlert}
              onGenerateLink={handleGenerateLink}
              onExportPng={() => void handleExportPng(null)}
              onOpenGeneratedAsReceiver={handleOpenGeneratedAsReceiver}
              onClearReplyContext={() => setReplyingTo(null)}
              onResetComposer={() => {
                setDraftSender('');
                setDraftMessage('');
                setReplyingTo(null);
                setGeneratedUrl(null);
                setIsLivePreviewing(false);
                setScreen('reader');
                setSelectedInboxIndex(0);
              }}
            />

            {/* Mobile Back-to-Phone Pill */}
            <button
              type="button"
              onClick={() =>
                phoneStageRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center',
                })
              }
              className="lg:hidden tactile-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#a95d1e]" />
              <span>Back to phone screen</span>
            </button>
          </div>
        </motion.div>
      )}
    </DeskScene>
  );
}

export default App;
