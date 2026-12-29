import { Image } from 'expo-image';
import type { Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { studyCoverImage } from '@/constants/study-artwork';
import { StudyIcon } from '@/components/ui/study-icon';
import { StudyActionButton, StudyPanel, StudyScreen, StudyText, useStudyColors } from '@/components/ui/study-screen';
import { aiIcons, type AiScenario } from '@/features/ai/ai-catalog';

export type DialoguePreviewProps = { scene: AiScenario; back: Href; threadId?: string; onStart: () => void };

export function DialoguePreview({ scene, back, onStart }: DialoguePreviewProps) {
  return (
    <StudyScreen title={scene.title} back={back} footer={<StudyActionButton label="Bắt đầu luyện nói" icon={aiIcons.play} onPress={onStart} />}>
      <View style={styles.cover}>
        <Image accessible={false} source={studyCoverImage} style={StyleSheet.absoluteFill} contentFit="cover" />
        <View style={styles.coverCaption}><Text style={styles.coverTitle}>{scene.title}</Text></View>
      </View>
      <StudyText>{scene.description}</StudyText>
      <View style={styles.row}>
        {[['Cấp độ', scene.level], ['Thời lượng', scene.duration], ['Kỹ năng', 'Nói · Nghe']].map(([label, value]) => (
          <StudyPanel key={label} style={styles.fill}><StudyText>{label}</StudyText><StudyText heading>{value}</StudyText></StudyPanel>
        ))}
      </View>
      <StudyPanel><StudyText heading>Mục tiêu</StudyText>{scene.objectives.map((objective) => <Objective key={objective} text={objective} />)}</StudyPanel>
    </StudyScreen>
  );
}

function Objective({ text }: { text: string }) {
  const colors = useStudyColors();
  return <View style={styles.row}><StudyIcon name={aiIcons.check} size={17} color={colors.icon} /><StudyText>{text}</StudyText></View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  cover: { aspectRatio: 2.2, borderRadius: 19, overflow: 'hidden', justifyContent: 'flex-end' },
  coverCaption: { padding: 12, backgroundColor: '#162D4C8A' },
  coverTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
});
