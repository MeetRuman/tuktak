import React from 'react';

interface IconProps {
  className?: string;
}

/** Authentic 4-bar retro signal meter */
export const PixelSignalIcon: React.FC<IconProps> = ({ className = 'w-4 h-3' }) => (
  <svg
    viewBox="0 0 18 12"
    fill="currentColor"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Tiny antenna */}
    <rect x="0" y="1" width="5" height="1" />
    <rect x="1" y="2" width="1" height="1" />
    <rect x="3" y="2" width="1" height="1" />
    <rect x="2" y="2" width="1" height="9" />
    {/* Rising bars */}
    <rect x="6" y="8" width="2" height="3" />
    <rect x="9" y="6" width="2" height="5" />
    <rect x="12" y="4" width="2" height="7" />
    <rect x="15" y="1" width="2" height="10" />
  </svg>
);

/** Classic segmented pixel battery icon */
export const PixelBatteryIcon: React.FC<IconProps> = ({ className = 'w-5 h-3' }) => (
  <svg
    viewBox="0 0 20 11"
    fill="currentColor"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Outer body */}
    <rect x="0" y="1" width="17" height="1" />
    <rect x="0" y="9" width="17" height="1" />
    <rect x="0" y="1" width="1" height="9" />
    <rect x="16" y="1" width="1" height="9" />
    {/* Positive terminal */}
    <rect x="17" y="3" width="2" height="5" />
    {/* 4 charge segments */}
    <rect x="2" y="3" width="2.5" height="5" />
    <rect x="5.5" y="3" width="2.5" height="5" />
    <rect x="9" y="3" width="2.5" height="5" />
    <rect x="12.5" y="3" width="2.5" height="5" />
  </svg>
);

/** Classic pixel SMS envelope */
export const PixelEnvelopeIcon: React.FC<IconProps & { open?: boolean }> = ({
  className = 'w-5 h-4',
  open = false,
}) => (
  <svg
    viewBox="0 0 18 13"
    fill="currentColor"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {open ? (
      <>
        <rect x="1" y="4" width="16" height="1" />
        <rect x="1" y="11" width="16" height="1" />
        <rect x="1" y="4" width="1" height="8" />
        <rect x="16" y="4" width="1" height="8" />
        <rect x="3" y="2" width="2" height="2" />
        <rect x="5" y="1" width="8" height="1" />
        <rect x="13" y="2" width="2" height="2" />
        <rect x="4" y="6" width="10" height="1" />
        <rect x="4" y="8" width="7" height="1" />
      </>
    ) : (
      <>
        <rect x="1" y="1" width="16" height="1" />
        <rect x="1" y="11" width="16" height="1" />
        <rect x="1" y="1" width="1" height="11" />
        <rect x="16" y="1" width="1" height="11" />
        {/* Flap V */}
        <rect x="2" y="2" width="2" height="1" />
        <rect x="4" y="3" width="2" height="1" />
        <rect x="6" y="4" width="2" height="1" />
        <rect x="8" y="5" width="2" height="1" />
        <rect x="10" y="4" width="2" height="1" />
        <rect x="12" y="3" width="2" height="1" />
        <rect x="14" y="2" width="2" height="1" />
      </>
    )}
  </svg>
);

/** Tiny pixel mute icon for LCD status bar */
export const PixelMuteIcon: React.FC<IconProps> = ({ className = 'w-3.5 h-3' }) => (
  <svg
    viewBox="0 0 14 11"
    fill="currentColor"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="1" y="4" width="2" height="3" />
    <rect x="3" y="3" width="2" height="5" />
    <rect x="5" y="1" width="2" height="9" />
    <rect x="9" y="3" width="1" height="1" />
    <rect x="12" y="3" width="1" height="1" />
    <rect x="10" y="4" width="2" height="2" />
    <rect x="9" y="6" width="1" height="1" />
    <rect x="12" y="6" width="1" height="1" />
  </svg>
);

/** Pixel warning badge for corrupted links */
export const PixelAlertIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 16 14"
    fill="currentColor"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="7" y="1" width="2" height="2" />
    <rect x="6" y="3" width="4" height="2" />
    <rect x="5" y="5" width="2" height="2" />
    <rect x="9" y="5" width="2" height="2" />
    <rect x="4" y="7" width="2" height="2" />
    <rect x="10" y="7" width="2" height="2" />
    <rect x="3" y="9" width="2" height="2" />
    <rect x="11" y="9" width="2" height="2" />
    <rect x="2" y="11" width="12" height="2" />
    {/* Exclamation */}
    <rect x="7" y="5" width="2" height="4" />
    <rect x="7" y="10" width="2" height="1" />
  </svg>
);
