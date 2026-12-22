/**
 * Extensible Phone OS Menu registry for TUKTAK TT-11.
 * Structured cleanly so future retro extras (e.g. V3 classic pixel mini-games)
 * can be registered without re-architecting LCD rendering or navigation.
 */

export type PhoneMenuActionId =
  | 'inbox'
  | 'compose'
  | 'backlight'
  | 'sound'
  | 'about';

export interface PhoneMenuItem {
  id: PhoneMenuActionId;
  num: string;
  label: string;
  sublabel?: string;
}

export function getPhoneMenuItems(params: {
  messageCount: number;
  themeLabel: string;
  isMuted: boolean;
}): PhoneMenuItem[] {
  return [
    {
      id: 'inbox',
      num: '1',
      label: 'Inbox',
      sublabel: `${params.messageCount}`,
    },
    {
      id: 'compose',
      num: '2',
      label: 'Write New',
      sublabel: 'SMS',
    },
    {
      id: 'backlight',
      num: '3',
      label: 'Backlight',
      sublabel: params.themeLabel,
    },
    {
      id: 'sound',
      num: '4',
      label: 'Keypad Tone',
      sublabel: params.isMuted ? 'Off' : 'On',
    },
    {
      id: 'about',
      num: '5',
      label: 'About TT-11',
    },
  ];
}
