import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { studySymbol } from '@/components/ui/study-icon';
import { Chip, shadowingGreen } from '@/features/youtube/components/controls';
import { formatTime } from '@/features/youtube/utils/youtube';

const closeIcon = studySymbol('xmark', 'close');

/** Asked when a video is opened again before it was finished. */
export function ResumeDialog({ position, onResume, onRestart, onClose }: {
  /** Seconds. */
  position: number;
  onResume: () => void;
  onRestart: () => void;
  onClose: () => void;
}) {
  const palette = useLearnerPalette();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal style={[styles.card, { backgroundColor: palette.background, borderColor: palette.border }]}>
          <View style={styles.heading}>
            <ThemedText accessibilityRole="header" style={styles.title}>Tiếp tục xem?</ThemedText>
            <Chip label="Đóng" icon={closeIcon} onPress={onClose} />
          </View>
          <ThemedText themeColor="textSecondary">
            Bạn đã xem đến {formatTime(position)}. Bạn có muốn tiếp tục từ chỗ đã dừng không?
          </ThemedText>
          <View style={styles.buttons}>
            <Pressable accessibilityRole="button" onPress={onRestart} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              <ThemedText type="smallBold">Xem lại từ đầu</ThemedText>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onResume} style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}>
              <ThemedText type="smallBold" style={styles.primaryText}>Tiếp tục</ThemedText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.6)' },
  card: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 10, padding: 18, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 18, fontWeight: '800' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 6 },
  button: { minHeight: 44, paddingHorizontal: 18, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  primary: { backgroundColor: shadowingGreen },
  primaryText: { color: '#06281E' },
  pressed: { opacity: 0.7 },
});
