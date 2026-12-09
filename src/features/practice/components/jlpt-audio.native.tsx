import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/features/practice/components/jlpt-ui';
import { useJlptTheme } from '@/features/practice/theme/jlpt-theme';
import { demoVideoSource } from '@/integrations/demo/demo-media.native';

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The listening clip: a round ink button and a hairline that fills as it plays, like a player in a printed-style layout. */
export function JlptAudio({ url }: { url: string }) {
  return <Player key={url} url={url} />;
}

function Player({ url }: { url: string }) {
  const t = useJlptTheme();
  const player = useAudioPlayer(demoVideoSource(url) ?? url);
  const status = useAudioPlayerStatus(player);
  useFocusEffect(useCallback(() => () => player.pause(), [player]));
  const share = status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0;

  const toggle = async () => {
    if (player.playing) {
      player.pause();
      return;
    }
    if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration)) await player.seekTo(0);
    player.play();
  };

  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={status.playing ? 'Tạm dừng âm thanh' : 'Phát âm thanh'} onPress={toggle}
        style={[styles.button, { backgroundColor: t.ink }]}>
        <Txt size={20} weight="800" style={{ color: t.onInk }}>{status.playing ? '❚❚' : '▶'}</Txt>
      </Pressable>
      <View style={styles.track}>
        <View style={[styles.line, { backgroundColor: t.rule }]}>
          <View style={{ width: `${share * 100}%`, height: '100%', backgroundColor: t.shu }} />
        </View>
        <Txt size={12} color="soft" weight="600" style={styles.time}>{clock(status.currentTime)} / {clock(status.duration)}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  button: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  track: { flex: 1, gap: 6 },
  line: { height: 4, borderRadius: 1, overflow: 'hidden' },
  time: { fontVariant: ['tabular-nums'] },
});
