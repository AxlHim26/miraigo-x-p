import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

export type MascotPose = 'wave' | 'read' | 'rest';

const ink = '#6B4A3A';
const cream = '#FFF6EC';

/** A limb drawn as an outlined stroke: brown underneath, cream on top. */
function Limb({ d }: { d: string }) {
  return (
    <G>
      <Path d={d} stroke={ink} strokeWidth={13} strokeLinecap="round" fill="none" />
      <Path d={d} stroke={cream} strokeWidth={9} strokeLinecap="round" fill="none" />
    </G>
  );
}

/**
 * Mầm, the study companion: a round sprout-topped dumpling. Drawn in code so it scales cleanly and follows no
 * outside artwork; swap the body for a final illustration later and keep the props.
 */
export function Mascot({ size = 120, pose = 'wave', bob = true }: { size?: number; pose?: MascotPose; bob?: boolean }) {
  const reduce = useReducedMotion();
  const lift = useSharedValue(0);
  useEffect(() => {
    if (!bob || reduce) { lift.set(0); return; }
    lift.set(withRepeat(withSequence(withTiming(-3, { duration: 1300 }), withTiming(0, { duration: 1300 })), -1));
  }, [bob, reduce, lift]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));

  return (
    <Animated.View accessible={false} importantForAccessibility="no-hide-descendants" style={[{ width: size, height: size * 140 / 120 }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 120 140">
        <Ellipse cx={60} cy={134} rx={30} ry={5} fill="#5E4339" opacity={0.12} />
        <Ellipse cx={46} cy={129} rx={10} ry={5.5} fill="#F3D5C0" stroke={ink} strokeWidth={2} />
        <Ellipse cx={74} cy={129} rx={10} ry={5.5} fill="#F3D5C0" stroke={ink} strokeWidth={2} />
        {pose === 'wave' && <Limb d="M98 88 Q114 80 110 60" />}
        {pose === 'wave' && <Limb d="M22 92 Q12 98 17 108" />}
        {pose === 'rest' && <Limb d="M98 92 Q108 100 103 110" />}
        {pose === 'rest' && <Limb d="M22 92 Q12 100 17 110" />}
        <Path d="M60 26C92 26 104 56 102 86C100 114 84 128 60 128C36 128 20 114 18 86C16 56 28 26 60 26Z" fill={cream} stroke={ink} strokeWidth={2.4} />
        <Ellipse cx={42} cy={48} rx={10} ry={5.5} fill="#FFFFFF" opacity={0.55} transform="rotate(-25 42 48)" />
        <Path d="M60 28Q60 20 62 14" stroke="#5E8F50" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <Path d="M62 15C60 3 44 3 38 11C48 17 56 19 62 15Z" fill="#98CC84" stroke="#5E8F50" strokeWidth={2} strokeLinejoin="round" />
        <Path d="M62 15C64 5 80 3 86 10C76 17 68 19 62 15Z" fill="#98CC84" stroke="#5E8F50" strokeWidth={2} strokeLinejoin="round" />
        <Ellipse cx={46} cy={70} rx={4.2} ry={5.2} fill="#5A3A2C" />
        <Circle cx={47.3} cy={68} r={1.5} fill="#FFFFFF" />
        <Ellipse cx={74} cy={70} rx={4.2} ry={5.2} fill="#5A3A2C" />
        <Circle cx={75.3} cy={68} r={1.5} fill="#FFFFFF" />
        <Ellipse cx={35} cy={84} rx={8} ry={5.5} fill="#F6B7A8" opacity={0.6} />
        <Ellipse cx={85} cy={84} rx={8} ry={5.5} fill="#F6B7A8" opacity={0.6} />
        <Path d="M52 80Q60 83 68 80Q67 94 60 94Q53 94 52 80Z" fill="#D9605E" stroke="#5A3A2C" strokeWidth={2} strokeLinejoin="round" />
        <Ellipse cx={60} cy={90} rx={4.5} ry={3} fill="#F59AA0" />
        {pose === 'read' && (
          <G>
            <Rect x={42} y={92} width={36} height={26} rx={4} fill="#E9B86B" stroke={ink} strokeWidth={2} />
            <Path d="M60 92V118" stroke={ink} strokeWidth={2} />
            <Limb d="M24 94 Q30 108 44 108" />
            <Limb d="M96 94 Q90 108 76 108" />
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}
