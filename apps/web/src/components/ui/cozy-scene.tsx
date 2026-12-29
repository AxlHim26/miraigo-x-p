import Svg, { Path } from 'react-native-svg';
import { StyleSheet } from 'react-native';

import type { StudyColors } from '@/constants/study-colors';

/** Flat blue mountains and green hills behind a screen's header. Fills its parent and sticks to the bottom. */
export function CozyScene({ colors }: { colors: StudyColors }) {
  return (
    <Svg accessible={false} style={StyleSheet.absoluteFill} viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice">
      <Path d="M-10 270L110 150L160 196L262 96L402 236V300H-10Z" fill={colors.mountain} />
      <Path d="M262 96L300 134L280 128L262 146L246 126L236 128Z" fill="#FFFFFF" opacity={0.7} />
      <Path d="M-10 280L70 214L150 260L214 200L300 262L402 214V300H-10Z" fill={colors.mountainFar} />
      <Path d="M0 300V236Q90 198 190 238T390 220V300Z" fill={colors.hill} />
      <Path d="M0 300V266Q120 242 230 266T390 256V300Z" fill={colors.hillNear} />
    </Svg>
  );
}
