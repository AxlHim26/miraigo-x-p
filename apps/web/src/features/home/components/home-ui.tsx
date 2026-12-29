import * as Haptics from 'expo-haptics';
import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

/** Japanese-looking serif for kanji and dates: Mincho on iOS, the system serif (Noto Serif CJK) on Android. */
export const serif = Platform.select({ ios: 'Hiragino Mincho ProN', default: 'serif' });

/** A block that eases in when the screen opens; `index` staggers the blocks. */
export function Rise({ index = 0, style, children }: { index?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 70).springify().damping(20).stiffness(170)} style={style}>{children}</Animated.View>;
}

/** A pressable that gives under the finger and ticks lightly, so taps feel answered. */
export function Tap({ onPress, style, wrapStyle, children, haptic = true, ...rest }: Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>; wrapStyle?: StyleProp<ViewStyle>; children: React.ReactNode; haptic?: boolean;
}) {
  const scale = useSharedValue(1);
  const press = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      {...rest}
      style={wrapStyle}
      onPressIn={(event) => { scale.set(withSpring(0.97, { damping: 22, stiffness: 420 })); rest.onPressIn?.(event); }}
      onPressOut={(event) => { scale.set(withSpring(1, { damping: 14, stiffness: 300 })); rest.onPressOut?.(event); }}
      onPress={(event) => {
        if (haptic && Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
        onPress?.(event);
      }}>
      <Animated.View style={[style, press]}>{children}</Animated.View>
    </Pressable>
  );
}

const weekdays = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

/** "12月16日" and the Vietnamese weekday. */
export function dateLabel(date = new Date()) {
  return { japanese: `${date.getMonth() + 1}月${date.getDate()}日`, weekday: weekdays[date.getDay()] };
}
