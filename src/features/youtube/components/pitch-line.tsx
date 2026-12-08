import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { shadowingGreen } from '@/features/youtube/components/controls';
import type { AccentPhrase } from '@/integrations/ai/ai-client';

/**
 * Pitch accent in kana: a line above each high mora, and a downward stroke where the pitch falls.
 * The kana follow the pronunciation (は as a particle is ワ).
 */
export function PitchLine({ phrases, size = 15 }: { phrases: AccentPhrase[]; size?: number }) {
  const spoken = phrases
    .map((phrase) => phrase.moras.map((mora) => `${mora.kana}${mora.high ? ' cao' : ' thấp'}`).join(', '))
    .join('; ');
  return (
    <View accessible accessibilityLabel={`Âm nhấn: ${spoken}`} style={styles.line}>
      {phrases.map((phrase, index) => (
        <View key={index} style={styles.phrase}>
          {phrase.moras.map((mora, position) => (
            <View key={position} style={[styles.mora, mora.high && styles.high, phrase.drop === position + 1 && styles.drop]}>
              <ThemedText style={{ fontSize: size, lineHeight: size * 1.45 }}>{mora.kana}</ThemedText>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 10, rowGap: 4 },
  phrase: { flexDirection: 'row' },
  mora: { borderTopWidth: 2, borderRightWidth: 2, borderColor: 'transparent', paddingHorizontal: 1 },
  high: { borderTopColor: shadowingGreen },
  drop: { borderRightColor: shadowingGreen },
});
