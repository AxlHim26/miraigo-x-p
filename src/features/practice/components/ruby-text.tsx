import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { Txt } from '@/features/practice/components/jlpt-ui';
import { SERIF, useJlptTheme } from '@/features/practice/theme/jlpt-theme';
import { useFurigana } from '@/features/practice/utils/furigana-store';
import { parseRuby, stripRuby } from '@/features/practice/utils/ruby';

/** Japanese set in a serif, with furigana over the annotated kanji; plain selectable text when furigana is off or there is none. */
export function RubyText({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  const t = useJlptTheme();
  const visible = useFurigana((state) => state.visible);
  const size = useFurigana((state) => state.size);
  const plain = stripRuby(text);
  const flat = StyleSheet.flatten(style) ?? {};
  const fontSize = (flat.fontSize ?? 17) * size;
  const lineHeight = (flat.lineHeight ?? flat.fontSize ?? 17) * size;
  const base = [{ fontFamily: SERIF, color: t.ink }, style, { fontSize, lineHeight }];
  if (!visible || plain === text) return <Text selectable style={base}>{plain}</Text>;

  const rubySize = Math.max(8, Math.round(fontSize * 0.5));
  return (
    <View accessible accessibilityLabel={plain} style={styles.line}>
      {parseRuby(text).map((piece, index) => piece.text === '\n'
        ? <View key={index} style={styles.newline} />
        : (
          <View key={index} style={styles.piece}>
            <Text accessible={false} style={{ fontSize: rubySize, lineHeight: rubySize + 3, color: t.inkSoft, fontWeight: '600', textAlign: 'center' }}>{piece.reading ?? ' '}</Text>
            <Text style={base.concat([{ lineHeight: Math.max(fontSize, lineHeight - rubySize) }])}>{piece.text}</Text>
          </View>
        ))}
    </View>
  );
}

/** Furigana on or off, as one quiet line of text. */
export function FuriganaToggle() {
  const t = useJlptTheme();
  const { visible, toggle } = useFurigana();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: visible }} accessibilityLabel="Furigana" onPress={toggle} hitSlop={8} style={styles.tool}>
      <Txt size={13} weight="700" style={{ color: visible ? t.shu : t.inkSoft }}>ふりがな {visible ? '有' : '無'}</Txt>
    </Pressable>
  );
}

/** Furigana and text size: a single hairline-quiet row over the passage, not a toolbar. */
export function TextTools() {
  const { bigger, smaller } = useFurigana();
  return (
    <View style={styles.tools}>
      <FuriganaToggle />
      <Pressable accessibilityRole="button" accessibilityLabel="Giảm cỡ chữ" onPress={smaller} hitSlop={8} style={styles.tool}><Txt size={13} weight="700" color="soft">文字 −</Txt></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Tăng cỡ chữ" onPress={bigger} hitSlop={8} style={styles.tool}><Txt size={13} weight="700" color="soft">＋</Txt></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', rowGap: 2 },
  newline: { width: '100%', height: 0 },
  piece: { alignItems: 'center' },
  tools: { flexDirection: 'row', gap: 18, justifyContent: 'flex-end', alignItems: 'center' },
  tool: { minHeight: 32, justifyContent: 'center' },
});
