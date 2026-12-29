import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { studyCoverImage } from '@/constants/study-artwork';

export function LessonPoster() {
  return (
    <Image
      accessible={false}
      source={studyCoverImage}
      contentFit="cover"
      style={StyleSheet.absoluteFill}
    />
  );
}
