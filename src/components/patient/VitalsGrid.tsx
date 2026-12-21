import {
  Activity,
  Droplets,
  Heart,
  Scale,
  Thermometer,
  Wind,
} from 'lucide-react-native';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Text } from '@/components/ui/Text';
import type { Vitals } from '@/types/models';

const VITALS = [
  { key: 'bp', label: 'BP', unit: 'mmHg', icon: Activity, color: '#ef4444', bg: '#fef2f2' },
  { key: 'pulse_rate', label: 'Pulse', unit: 'bpm', icon: Heart, color: '#ec4899', bg: '#fdf2f8' },
  { key: 'temperature', label: 'Temp', unit: '°F', icon: Thermometer, color: '#f97316', bg: '#fff7ed' },
  { key: 'spo2', label: 'SpO2', unit: '%', icon: Wind, color: '#3b82f6', bg: '#eff6ff' },
  { key: 'sugar', label: 'Sugar', unit: 'mg/dL', icon: Droplets, color: '#8b5cf6', bg: '#f5f3ff' },
  { key: 'weight', label: 'Weight', unit: 'kg', icon: Scale, color: '#10b981', bg: '#ecfdf5' },
] as const;

interface VitalsGridProps {
  vitals?: Vitals | null;
  columns?: number;
  compact?: boolean;
  style?: ViewStyle;
}

export const VitalsGrid = ({ vitals, columns = 3, compact = false, style }: VitalsGridProps) => {
  const { colors } = useAppTheme();
  const width = `${100 / columns}%` as `${number}%`;

  return (
    <View style={[styles.grid, style]}>
      {VITALS.map((item) => {
        const value = vitals?.[item.key];
        const Icon = item.icon;
        return (
          <View key={item.key} style={[styles.cell, { width }]}>
            <View
              style={[
                styles.inner,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  paddingVertical: compact ? 7 : 9,
                },
              ]}
            >
              <View style={[styles.icon, { backgroundColor: item.bg }]}>
                <Icon size={compact ? 12 : 14} color={item.color} />
              </View>
              <Text
                variant="caption"
                color={colors.textMuted}
                style={styles.label}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              <Text
                variant="bodyStrong"
                numberOfLines={1}
                color={value ? colors.text : colors.textMuted}
                style={compact ? styles.valueCompact : styles.value}
              >
                {value || '—'}
              </Text>
              {value ? (
                <Text variant="caption" color={colors.textMuted} style={styles.unit} numberOfLines={1}>
                  {item.unit}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  cell: { padding: 4 },
  inner: {
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 1,
    minHeight: 74,
    justifyContent: 'center',
  },
  icon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  label: { fontSize: 9.5, lineHeight: 12 },
  value: { fontSize: 13, lineHeight: 17 },
  valueCompact: { fontSize: 12, lineHeight: 15 },
  unit: { fontSize: 8.5, lineHeight: 10 },
});