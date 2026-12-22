import React from 'react';
import type { LcdThemeConfig } from '../../types';

interface NostalgicBackdropProps {
  theme: LcdThemeConfig;
  isReceiverMode: boolean;
  hasActiveAlert: boolean;
}

/**
 * Bright, airy, editorial-illustrated 2011 late-afternoon sky & rooftop scene.
 * Pure lightweight CSS + inline SVG (60fps, compositor-only gentle drift,
 * respects `prefers-reduced-motion`).
 */
export const NostalgicBackdrop: React.FC<NostalgicBackdropProps> = ({
  theme,
  isReceiverMode,
  hasActiveAlert,
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Subtle theme-harmonized afternoon sunlight wash */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          opacity: hasActiveAlert ? 0.95 : 0.72,
          background: isReceiverMode
            ? `radial-gradient(ellipse 52% 48% at 50% 44%, rgba(${theme.deskGlowRgb}, 0.2) 0%, rgba(${theme.deskGlowRgb}, 0.06) 45%, transparent 74%)`
            : `radial-gradient(ellipse 46% 48% at 33% 46%, rgba(${theme.deskGlowRgb}, 0.19) 0%, rgba(${theme.deskGlowRgb}, 0.05) 46%, transparent 72%)`,
        }}
      />

      {/* Upper Sky Layer: Warm Sun, Drifting Clouds, Telephone Wires & Paper Plane */}
      <svg
        className="absolute inset-x-0 top-0 w-full h-[58vh] min-h-[340px]"
        viewBox="0 0 1440 520"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
      >
        <defs>
          <radialGradient id="sunHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffe39c" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#ffd788" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#ffd788" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm Afternoon Sun Halo & Editorial Disc (upper-left) */}
        <circle cx="152" cy="96" r="158" fill="url(#sunHalo)" />
        <circle cx="152" cy="96" r="46" fill="#ffdf94" opacity="0.88" />
        <circle
          cx="152"
          cy="96"
          r="59"
          stroke="#e7b665"
          strokeWidth="1.5"
          strokeDasharray="4 6"
          opacity="0.55"
        />

        {/* Soft Editorial Cloud 1 (left-mid sky, gentle slow drift) */}
        <g className="cloud-drift-a" opacity="0.92">
          <path
            d="M170 198 H318 C332 198 342 188 342 175 C342 162 331 152 318 152 C315 135 299 122 280 122 C265 122 252 130 245 142 C240 139 233 137 226 137 C207 137 192 151 190 169 C179 170 170 179 170 190 C170 195 170 198 170 198 Z"
            fill="#fffdf8"
          />
          <path
            d="M182 198 H316 C324 198 331 194 335 188 H174 C176 194 179 198 182 198 Z"
            fill="#f2e2ca"
            opacity="0.65"
          />
        </g>

        {/* Soft Editorial Cloud 2 (upper-right sky) */}
        <g className="cloud-drift-b" opacity="0.88">
          <path
            d="M1038 148 H1214 C1229 148 1240 137 1240 123 C1240 109 1228 98 1213 98 C1209 78 1191 64 1169 64 C1152 64 1137 73 1129 87 C1123 84 1116 82 1109 82 C1089 82 1072 97 1070 116 C1054 117 1042 128 1038 143 Z"
            fill="#fffdf8"
          />
          <path
            d="M1048 148 H1212 C1222 148 1230 144 1234 138 H1042 C1043 144 1045 148 1048 148 Z"
            fill="#f1dfc6"
            opacity="0.6"
          />
        </g>

        {/* Distant Small Cloud 3 (center-top) */}
        <g className="cloud-drift-c" opacity="0.72">
          <path
            d="M664 108 H768 C778 108 785 101 785 92 C785 83 777 76 767 76 C764 64 753 56 739 56 C726 56 715 64 712 75 C700 76 691 84 689 95 C676 96 667 101 664 108 Z"
            fill="#fffdf8"
          />
        </g>

        {/* Swooping 2011 Telephone / Utility Wires Across Outer Edges */}
        <g stroke="#967f68" strokeLinecap="round" opacity="0.34">
          <path
            d="M-20 264 Q 145 316, 310 296"
            strokeWidth="1.4"
          />
          <path
            d="M-20 284 Q 130 332, 285 316"
            strokeWidth="1"
          />
          <path
            d="M1115 224 Q 1280 278, 1465 212"
            strokeWidth="1.5"
          />
          <path
            d="M1135 246 Q 1295 294, 1465 234"
            strokeWidth="1.1"
          />
        </g>

        {/* Two Tiny Charming Birds Perched on Upper-Right Telephone Wire */}
        <g fill="#735d49" opacity="0.62">
          {/* Bird 1 */}
          <ellipse cx="1296" cy="246" rx="6.5" ry="4.5" />
          <circle cx="1301" cy="242" r="3" />
          <path d="M1303.5 241.5 L1307 242.5 L1303.5 243.8 Z" />
          <path d="M1290 247 L1284 251 L1289 249.5 Z" />
          {/* Bird 2 */}
          <ellipse cx="1319" cy="248" rx="6" ry="4.2" />
          <circle cx="1314.5" cy="244.5" r="2.8" />
          <path d="M1312 244 L1308.5 245 L1312 246 Z" />
          <path d="M1325 249 L1330.5 253 L1325.5 251.2 Z" />
        </g>

        {/* Distant Small Flying Bird */}
        <path
          d="M526 142 Q 533 135, 539 142 Q 545 135, 552 142"
          stroke="#8a725c"
          strokeWidth="1.7"
          strokeLinecap="round"
          opacity="0.45"
        />

        {/* Classic Folded Paper Airplane + Dashed Flight Arc (upper right-center) */}
        <g className="plane-bob" opacity="0.82">
          <path
            d="M786 164 C842 126, 902 154, 944 128 C966 114, 984 96, 1002 92"
            stroke="#c48a5b"
            strokeWidth="1.5"
            strokeDasharray="4 6"
            strokeLinecap="round"
            opacity="0.6"
          />
          <g transform="translate(1004, 80) rotate(-14)">
            <path d="M0 10 L30 0 L12 21 Z" fill="#fffaf0" stroke="#9d7b58" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M9 14 L30 0 L16 17 Z" fill="#ebd5b6" stroke="#9d7b58" strokeWidth="1" strokeLinejoin="round" />
            <path d="M9 14 L12 21 L16 17 Z" fill="#d9b489" />
          </g>
        </g>
      </svg>

      {/* Subtle Outer-Margin 2011 Nostalgia Editorial Doodles (Desktop Only — Zero Mobile Clutter) */}
      <div className="hidden xl:block">
        {/* Left margin floating pixel envelope & signal wave */}
        <svg
          className="mote-a absolute left-[3.5%] top-[44%] w-12 h-12 opacity-45"
          viewBox="0 0 48 48"
          fill="none"
        >
          <rect x="6" y="14" width="28" height="20" rx="2" fill="#fffaf0" stroke="#9a7957" strokeWidth="1.8" />
          <path d="M7 15 L20 25 L33 15" stroke="#9a7957" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M36 10 Q42 12, 42 18" stroke="#c8864c" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M38 6 Q46 9, 46 18" stroke="#c8864c" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        </svg>

        {/* Right margin tiny retro SMS bubble & sparkle */}
        <svg
          className="mote-b absolute right-[3.8%] top-[52%] w-12 h-12 opacity-42"
          viewBox="0 0 48 48"
          fill="none"
        >
          <path
            d="M10 12 H36 C38 12 40 14 40 16 V29 C40 31 38 33 36 33 H22 L15 39 V33 H10 C8 33 6 31 6 29 V16 C6 14 8 12 10 12 Z"
            fill="#fffaf0"
            stroke="#9a7957"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <line x1="13" y1="20" x2="31" y2="20" stroke="#b59472" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="13" y1="25.5" x2="25" y2="25.5" stroke="#b59472" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </div>

      {/* Bottom Sunlit 2011 Rooftop Horizon Silhouette (Warm Sandstone & Dusty Terracotta) */}
      <svg
        className="absolute inset-x-0 bottom-0 w-full h-[112px] sm:h-[138px]"
        viewBox="0 0 1440 160"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
      >
        {/* Soft Back Horizon Ridge (distant town rooftops & trees) */}
        <path
          d="M0 160 V106 H68 V82 H152 V98 H212 V68 H298 V92 H356 V76 H448 V102 H524 V86 H610 V108 H710 V88 H798 V104 H884 V74 H986 V96 H1072 V70 H1164 V94 H1238 V64 H1334 V88 H1392 V74 H1440 V160 Z"
          fill="#e7d1b6"
          opacity="0.88"
        />

        {/* Soft Distant Tree Crowns on Horizon */}
        <g fill="#d5c1a3" opacity="0.72">
          <circle cx="182" cy="96" r="18" />
          <circle cx="200" cy="99" r="14" />
          <circle cx="652" cy="102" r="20" />
          <circle cx="675" cy="106" r="15" />
          <circle cx="1026" cy="94" r="19" />
          <circle cx="1046" cy="97" r="14" />
        </g>

        {/* Foreground Rooftop Silhouette: Parapets, Water Tank & Classic 2011 TV Antenna */}
        <path
          d="M0 160 V120 H94 V104 H102 V108 H172 V104 H180 V124 H284 V112 H374 V128 H496 V116 H574 V134 H742 V122 H838 V130 H948 V112 H1042 V126 H1156 V106 H1258 V122 H1356 V108 H1440 V160 Z"
          fill="#d9bc9e"
          opacity="0.92"
        />

        {/* Rooftop Overhead Water Tank (left-side nostalgia detail) */}
        <g fill="#c9a888">
          <rect x="116" y="88" width="28" height="16" rx="2" />
          <rect x="114" y="85" width="32" height="4" rx="1.5" />
          <rect x="121" y="104" width="3" height="8" />
          <rect x="136" y="104" width="3" height="8" />
        </g>

        {/* Classic 2011 Rooftop Yagi TV Antenna (right side) */}
        <g stroke="#b69374" strokeWidth="1.6" strokeLinecap="round" opacity="0.85">
          <line x1="1208" y1="68" x2="1208" y2="108" />
          <line x1="1194" y1="74" x2="1222" y2="74" />
          <line x1="1197" y1="81" x2="1219" y2="81" />
          <line x1="1201" y1="88" x2="1215" y2="88" />
          <line x1="1198" y1="68" x2="1218" y2="71" strokeWidth="1.2" />
        </g>

        {/* Subtle Warm Sunlit Rooftop Window Slits */}
        <g fill="#fff5e0" opacity="0.62">
          <rect x="38" y="128" width="8" height="10" rx="1" />
          <rect x="54" y="128" width="8" height="10" rx="1" />
          <rect x="308" y="122" width="7" height="10" rx="1" />
          <rect x="322" y="122" width="7" height="10" rx="1" />
          <rect x="976" y="122" width="8" height="10" rx="1" />
          <rect x="992" y="122" width="8" height="10" rx="1" />
          <rect x="1182" y="116" width="8" height="10" rx="1" />
          <rect x="1228" y="116" width="8" height="10" rx="1" />
          <rect x="1378" y="118" width="8" height="10" rx="1" />
        </g>
      </svg>

      {/* Whisper-light archival Risograph paper grain */}
      <div className="desk-grain absolute inset-0" />
    </div>
  );
};
