import { ChevronRight, Clock3, Stethoscope } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Avatar, Badge, Text } from '@/components/ui';
import { ageLabel, genderLabel, patientStatusMeta, queueStatusMeta, vitalsSummary } from '@/utils/format';
import type { Patient } from '@/types/models';

interface PatientCardProps {
  patient: Patient;
  onPress?: () => void;
  showQueueStatus?: boolean;
  showDoctor?: boolean;
  right?: React.ReactNode;
}

export const PatientCard = memo(
  ({ patient, onPress, showQueueStatus = false, showDoctor = true, right }: PatientCardProps) => {
    const { colors, shadows } = useAppTheme();
    const status = patientStatusMeta(patient.status);
    const queue = queueStatusMeta(patient.queue_status);
    const summary = vitalsSummary(patient.vitals, 2);

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${patient.name}`}
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            opacity: pressed ? 0.92 : 1,
          },
          shadows.card,
        ]}
      >
        <Avatar name={patient.name} uri={undefined} size={46} />

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text variant="bodyStrong" numberOfLines={1} style={styles.name}>
              {patient.name}
            </Text>
            {typeof patient.queue_position === 'number' && patient.queue_position > 0 ? (
              <Badge
                label={`#${patient.queue_position}`}
                color={colors.primaryText}
                background={colors.primarySoft}
              />
            ) : null}
          </View>

          <Text variant="caption" color={colors.textMuted} numberOfLines={1}>
            {ageLabel(patient)} · {genderLabel(patient.gender)}
            {showDoctor && patient.doctor_name ? ` · Dr. ${patient.doctor_name}` : ''}
          </Text>

          {summary ? (
            <Text variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.summary}>
              {summary}
            </Text>
          ) : patient.chief_complaint ? (
            <Text variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.summary}>
              {patient.chief_complaint}
            </Text>
          ) : null}

          <View style={styles.badges}>
            <View style={[styles.status, { backgroundColor: status.bg }]}>
              <View style={[styles.dot, { backgroundColor: status.dot }]} />
              <Text variant="caption" color={status.fg} weight="semibold" style={styles.statusText}>
                {patient.status || 'active'}
              </Text>
            </View>

            {showQueueStatus && patient.queue_status ? (
              <Badge label={queue.label} color={queue.fg} background={queue.bg} />
            ) : null}

            {patient.visit_type === 'revisit' ? (
              <Badge label="Revisit" color="#7c3aed" background="#f3e8ff" />
            ) : null}
          </View>
        </View>

        {right ?? (
          <View style={styles.right}>
            {patient.queue_entered_at || patient.created_at ? (
              <View style={styles.time}>
                <Clock3 size={11} color={colors.textMuted} />
                <Text variant="caption" color={colors.textMuted} style={styles.timeText}>
                  {new Date(patient.queue_entered_at || patient.created_at).toLocaleTimeString('en-IN', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            ) : null}
            {onPress ? <ChevronRight size={18} color={colors.textMuted} /> : null}
          </View>
        )}
      </Pressable>
    );
  },
);

PatientCard.displayName = 'PatientCard';

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  body: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1 },
  summary: { marginTop: 1 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 5 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, lineHeight: 12, textTransform: 'capitalize' },
  right: { alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, alignSelf: 'stretch' },
  time: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  timeText: { fontSize: 10, lineHeight: 12 },
});