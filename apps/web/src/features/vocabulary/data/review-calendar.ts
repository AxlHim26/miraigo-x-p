/** Month calendar of when words are due for review. Dates are `YYYY-MM-DD`. */

export type CalendarDay = { date: string; day: number; inMonth: boolean };

const key = (year: number, month: number, day: number) => {
  const date = new Date(Date.UTC(year, month, day));
  return date.toISOString().slice(0, 10);
};

/** The weeks (Monday first) that show every day of the month; `month` is 0 for January. */
export function monthWeeks(year: number, month: number): CalendarDay[][] {
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = Math.ceil((lead + length) / 7) * 7;
  const days = Array.from({ length: cells }, (_, index): CalendarDay => {
    const date = key(year, month, 1 - lead + index);
    return { date, day: Number(date.slice(8)), inMonth: index >= lead && index < lead + length };
  });
  return Array.from({ length: cells / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7));
}

/** How many words are due on each day. Overdue words count for today, since that is when they can be reviewed. */
export function reviewsByDay(
  progress: readonly { nextReviewAt: string | null }[],
  today: string,
): Map<string, number> {
  const days = new Map<string, number>();
  for (const { nextReviewAt } of progress) {
    if (!nextReviewAt) continue;
    const date = nextReviewAt.slice(0, 10);
    const shown = date < today ? today : date;
    days.set(shown, (days.get(shown) ?? 0) + 1);
  }
  return days;
}
