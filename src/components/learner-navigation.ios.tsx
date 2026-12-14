import { usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';

import { useLearnerPalette } from '@/components/ui/learner-glass';
import { learnerTabs, shouldHideLearnerTabs } from '@/constants/learner-navigation';
import { studyColors } from '@/constants/study-colors';

export default function LearnerNavigation() {
  const pathname = usePathname();
  const { dark } = useLearnerPalette();

  return (
    <NativeTabs hidden={shouldHideLearnerTabs(pathname)} minimizeBehavior="automatic"
      tintColor={dark ? studyColors.dark.icon : undefined}>
      {learnerTabs.map(({ name, label, icon }) => (
        <NativeTabs.Trigger key={name} name={name}>
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={icon.ios} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
