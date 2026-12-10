import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { TrendPoint } from '../../types/models';
import { useAppTheme, radii, shadows } from '../../utils/theme';

type Props = {
  data: TrendPoint[];
  title?: string;
  subtitle?: string;
  isDark?: boolean;
};

export function PerformanceLineChart({
  data,
  title = 'Performance Trend',
  subtitle = 'Score progression across recent attempts',
  isDark: isDarkProp,
}: Props) {
  const { colors, isDark: isDarkTheme } = useAppTheme();
  const isDark = isDarkProp ?? isDarkTheme;
  const [chartWidth, setChartWidth] = useState(300);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.max(220, Math.floor(e.nativeEvent.layout.width));
    if (w !== chartWidth) setChartWidth(w);
  };

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  if (data.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            No attempts match the current filter. Complete quizzes or adjust filters to view the trend.
          </Text>
        </View>
      </View>
    );
  }

  const svgHeight = 190;
  const padLeft = 34;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 28;
  const plotW = Math.max(chartWidth - padLeft - padRight, 120);
  const plotH = svgHeight - padTop - padBottom;

  const points = data.map((point, idx) => {
    const clamped = Math.min(Math.max(Number(point.percentage) || 0, 0), 100);
    const x =
      data.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (data.length - 1)) * plotW;
    const y = padTop + plotH - (clamped / 100) * plotH;
    return { x, y, value: Math.round(clamped), label: point.label };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const accentColor = isDark ? '#60A5FA' : colors.primary;
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.15)' : '#E2E8F0';
  const axisLabelColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : colors.primaryLight }]}>
          <Text style={{ color: accentColor, fontSize: 11, fontWeight: '700' }}>
            Last {data.length} {data.length === 1 ? 'Attempt' : 'Attempts'}
          </Text>
        </View>
      </View>

      <View onLayout={onLayout} style={styles.svgWrapper}>
        <Svg width={chartWidth} height={svgHeight}>
          <Defs>
            <LinearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
              <Stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
            </LinearGradient>
          </Defs>

          {[0, 50, 100].map((tick) => {
            const y = padTop + plotH - (tick / 100) * plotH;
            return (
              <React.Fragment key={tick}>
                <Line
                  x1={padLeft}
                  y1={y}
                  x2={padLeft + plotW}
                  y2={y}
                  stroke={gridColor}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
                <SvgText
                  x={padLeft - 6}
                  y={y + 4}
                  fontSize="10"
                  fill={axisLabelColor}
                  textAnchor="end"
                  fontWeight="600"
                >
                  {tick}%
                </SvgText>
              </React.Fragment>
            );
          })}

          {areaPath ? <Path d={areaPath} fill="url(#trendAreaGrad)" /> : null}
          {points.length > 1 ? (
            <Path d={linePath} fill="none" stroke={accentColor} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          ) : null}

          {points.map((pt, idx) => (
            <React.Fragment key={`${pt.label}-${idx}`}>
              <Circle
                cx={pt.x}
                cy={pt.y}
                r={4.5}
                fill={cardBg}
                stroke={accentColor}
                strokeWidth={2.5}
              />
              <SvgText
                x={pt.x}
                y={Math.max(pt.y - 9, 12)}
                fontSize="10"
                fill={colors.textPrimary}
                textAnchor="middle"
                fontWeight="700"
              >
                {pt.value}%
              </SvgText>
              <SvgText
                x={pt.x}
                y={svgHeight - 8}
                fontSize="10"
                fill={axisLabelColor}
                textAnchor="middle"
                fontWeight="600"
              >
                {pt.label}
              </SvgText>
            </React.Fragment>
          ))}
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  svgWrapper: {
    width: '100%',
    marginTop: 4,
  },
  emptyBox: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
});
