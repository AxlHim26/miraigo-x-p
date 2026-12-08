import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { studySymbol } from '@/components/ui/study-icon';
import { StudyIconButton, useStudyColors } from '@/components/ui/study-screen';
import { monthWeeks } from '@/features/vocabulary/data/review-calendar';

const icons = {
  previous: studySymbol('chevron.left', 'chevron_left'),
  next: studySymbol('chevron.right', 'chevron_right'),
};
const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const accent = '#10B981';

/** A month with the number of words due on each day. */
export function ReviewCalendar({ today, reviews }: { today: string; reviews: ReadonlyMap<string, number> }) {
  const colors = useStudyColors();
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(today);
  const shown = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + offset, 1));
  const year = shown.getUTCFullYear();
  const month = shown.getUTCMonth();
  const count = reviews.get(selected) ?? 0;

  return (
    <View style={[styles.calendar, { backgroundColor: colors.surface }]}>
      <View style={styles.heading}>
        <StudyIconButton size={36} icon={icons.previous} label="Tháng trước" onPress={() => setOffset((value) => value - 1)} />
        <Text accessibilityLiveRegion="polite" style={[styles.month, { color: colors.title }]}>Tháng {month + 1}/{year}</Text>
        <StudyIconButton size={36} icon={icons.next} label="Tháng sau" onPress={() => setOffset((value) => value + 1)} />
      </View>
      <View style={styles.week}>
        {weekdays.map((day) => <Text key={day} style={[styles.weekday, { color: colors.secondary }]}>{day}</Text>)}
      </View>
      {monthWeeks(year, month).map((week) => (
        <View key={week[0].date} style={styles.week}>
          {week.map((day) => {
            const due = reviews.get(day.date) ?? 0;
            return (
              <Pressable
                key={day.date}
                accessibilityRole="button"
                accessibilityLabel={`${day.date}${due ? `, ${due} từ đến hạn` : ''}`}
                accessibilityState={{ selected: day.date === selected }}
                onPress={() => setSelected(day.date)}
                style={[
                  styles.day,
                  { backgroundColor: day.inMonth ? colors.iconFill : 'transparent' },
                  day.date === selected && { backgroundColor: 'rgba(16,185,129,0.22)' },
                  day.date === today && styles.today,
                ]}>
                <Text style={[styles.number, { color: day.inMonth ? colors.title : colors.secondary }]}>{day.day}</Text>
                <Text style={styles.due}>{due || ' '}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      <Text style={[styles.summary, { color: colors.secondary }]}>
        Ngày {Number(selected.slice(8))}/{Number(selected.slice(5, 7))}: {count ? `${count} từ đến hạn ôn` : 'không có từ đến hạn'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: { borderRadius: 12, padding: 8, gap: 4 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { fontSize: 14, fontWeight: '800' },
  week: { flexDirection: 'row', gap: 3 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '600' },
  day: { flex: 1, minHeight: 40, borderRadius: 8, borderWidth: 1.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  today: { borderColor: accent },
  number: { fontSize: 12, fontWeight: '600' },
  due: { fontSize: 10, lineHeight: 12, fontWeight: '800', color: accent },
  summary: { fontSize: 12, textAlign: 'center', paddingTop: 2 },
});
