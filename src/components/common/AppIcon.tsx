import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type AppIconName =
  | 'home'
  | 'book'
  | 'chart'
  | 'bell'
  | 'user'
  | 'users'
  | 'plus'
  | 'search'
  | 'calendar'
  | 'clock'
  | 'award'
  | 'target'
  | 'flame'
  | 'check'
  | 'alert'
  | 'info'
  | 'sun'
  | 'moon'
  | 'graduation'
  | 'sparkles'
  | 'filter'
  | 'sliders'
  | 'trendingUp'
  | 'layers'
  | 'shield'
  | 'chevronRight'
  | 'edit'
  | 'bolt'
  | 'folder'
  | 'send'
  | 'x';

type AppIconProps = {
  name: AppIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

/**
 * Clean, lightweight vector icon set powered by react-native-svg.
 * Renders identically across web, phone, tablet, and desktop without emoji inconsistencies.
 */
export function AppIcon({ name, size = 18, color = '#0F172A', strokeWidth = 2 }: AppIconProps) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'home' && (
        <>
          <Path d="M3 10.5L12 3l9 7.5" {...common} />
          <Path d="M5 9.5V20a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V9.5" {...common} />
        </>
      )}
      {name === 'book' && (
        <>
          <Path d="M4 19.5A2.5 2.5 0 016.5 17H20" {...common} />
          <Path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" {...common} />
        </>
      )}
      {name === 'chart' && (
        <>
          <Line x1="18" y1="20" x2="18" y2="10" {...common} />
          <Line x1="12" y1="20" x2="12" y2="4" {...common} />
          <Line x1="6" y1="20" x2="6" y2="14" {...common} />
        </>
      )}
      {name === 'bell' && (
        <>
          <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" {...common} />
          <Path d="M13.73 21a2 2 0 01-3.46 0" {...common} />
        </>
      )}
      {name === 'user' && (
        <>
          <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" {...common} />
          <Circle cx="12" cy="7" r="4" {...common} />
        </>
      )}
      {name === 'users' && (
        <>
          <Path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" {...common} />
          <Circle cx="9" cy="7" r="4" {...common} />
          <Path d="M23 21v-2a4 4 0 00-3-3.87" {...common} />
          <Path d="M16 3.13a4 4 0 010 7.75" {...common} />
        </>
      )}
      {name === 'plus' && (
        <>
          <Line x1="12" y1="5" x2="12" y2="19" {...common} />
          <Line x1="5" y1="12" x2="19" y2="12" {...common} />
        </>
      )}
      {name === 'search' && (
        <>
          <Circle cx="11" cy="11" r="8" {...common} />
          <Line x1="21" y1="21" x2="16.65" y2="16.65" {...common} />
        </>
      )}
      {name === 'calendar' && (
        <>
          <Rect x="3" y="4" width="18" height="18" rx="2" ry="2" {...common} />
          <Line x1="16" y1="2" x2="16" y2="6" {...common} />
          <Line x1="8" y1="2" x2="8" y2="6" {...common} />
          <Line x1="3" y1="10" x2="21" y2="10" {...common} />
        </>
      )}
      {name === 'clock' && (
        <>
          <Circle cx="12" cy="12" r="10" {...common} />
          <Polyline points="12 6 12 12 16 14" {...common} />
        </>
      )}
      {name === 'award' && (
        <>
          <Circle cx="12" cy="8" r="7" {...common} />
          <Polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" {...common} />
        </>
      )}
      {name === 'target' && (
        <>
          <Circle cx="12" cy="12" r="10" {...common} />
          <Circle cx="12" cy="12" r="6" {...common} />
          <Circle cx="12" cy="12" r="2" {...common} />
        </>
      )}
      {name === 'flame' && (
        <Path
          d="M12 2c.5 3.5-2 5.5-2 8.5a4 4 0 008 0c0-2-1-3.5-2-5 2.5 1.5 4 4 4 7a8 8 0 11-16 0c0-4 2.5-7 8-10.5z"
          {...common}
        />
      )}
      {name === 'check' && <Polyline points="20 6 9 17 4 12" {...common} />}
      {name === 'alert' && (
        <>
          <Path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" {...common} />
          <Line x1="12" y1="9" x2="12" y2="13" {...common} />
          <Line x1="12" y1="17" x2="12.01" y2="17" {...common} />
        </>
      )}
      {name === 'info' && (
        <>
          <Circle cx="12" cy="12" r="10" {...common} />
          <Line x1="12" y1="16" x2="12" y2="12" {...common} />
          <Line x1="12" y1="8" x2="12.01" y2="8" {...common} />
        </>
      )}
      {name === 'sun' && (
        <>
          <Circle cx="12" cy="12" r="5" {...common} />
          <Line x1="12" y1="1" x2="12" y2="3" {...common} />
          <Line x1="12" y1="21" x2="12" y2="23" {...common} />
          <Line x1="4.22" y1="4.22" x2="5.64" y2="5.64" {...common} />
          <Line x1="18.36" y1="18.36" x2="19.78" y2="19.78" {...common} />
          <Line x1="1" y1="12" x2="3" y2="12" {...common} />
          <Line x1="21" y1="12" x2="23" y2="12" {...common} />
          <Line x1="4.22" y1="19.78" x2="5.64" y2="18.36" {...common} />
          <Line x1="18.36" y1="5.64" x2="19.78" y2="4.22" {...common} />
        </>
      )}
      {name === 'moon' && <Path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" {...common} />}
      {name === 'graduation' && (
        <>
          <Path d="M22 10l-10-5-10 5 10 5 10-5z" {...common} />
          <Path d="M6 12v5c3 3 9 3 12 0v-5" {...common} />
        </>
      )}
      {name === 'sparkles' && (
        <>
          <Path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" {...common} />
          <Path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" {...common} />
        </>
      )}
      {name === 'filter' && (
        <Path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" {...common} />
      )}
      {name === 'sliders' && (
        <>
          <Line x1="4" y1="21" x2="4" y2="14" {...common} />
          <Line x1="4" y1="10" x2="4" y2="3" {...common} />
          <Line x1="12" y1="21" x2="12" y2="12" {...common} />
          <Line x1="12" y1="8" x2="12" y2="3" {...common} />
          <Line x1="20" y1="21" x2="20" y2="16" {...common} />
          <Line x1="20" y1="12" x2="20" y2="3" {...common} />
          <Line x1="1" y1="14" x2="7" y2="14" {...common} />
          <Line x1="9" y1="8" x2="15" y2="8" {...common} />
          <Line x1="17" y1="16" x2="23" y2="16" {...common} />
        </>
      )}
      {name === 'trendingUp' && (
        <>
          <Polyline points="23 6 13.5 15.5 8.5 10.5 1 18" {...common} />
          <Polyline points="17 6 23 6 23 12" {...common} />
        </>
      )}
      {name === 'layers' && (
        <>
          <Path d="M12 2L2 7l10 5 10-5-10-5z" {...common} />
          <Path d="M2 17l10 5 10-5" {...common} />
          <Path d="M2 12l10 5 10-5" {...common} />
        </>
      )}
      {name === 'shield' && (
        <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" {...common} />
      )}
      {name === 'chevronRight' && <Polyline points="9 18 15 12 9 6" {...common} />}
      {name === 'edit' && (
        <>
          <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" {...common} />
          <Path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" {...common} />
        </>
      )}
      {name === 'bolt' && <Polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" {...common} />}
      {name === 'folder' && (
        <Path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" {...common} />
      )}
      {name === 'send' && (
        <>
          <Line x1="22" y1="2" x2="11" y2="13" {...common} />
          <Path d="M22 2l-7 20-4-9-9-4 20-7z" {...common} />
        </>
      )}
      {name === 'x' && (
        <>
          <Line x1="18" y1="6" x2="6" y2="18" {...common} />
          <Line x1="6" y1="6" x2="18" y2="18" {...common} />
        </>
      )}
    </Svg>
  );
}
