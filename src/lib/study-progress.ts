export type StudyActivityDay = {
  date: string;
  count: number;
};

export type StudyProgress = {
  completedExams: number;
  streakDays: number;
  lastSevenDays: StudyActivityDay[];
};

function shiftUtcDay(dateKey: string, offset: number) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function summarizeStudyProgress(
  activityDays: StudyActivityDay[],
  today = new Date(),
): StudyProgress {
  const sortedDays = [...activityDays].sort((left, right) => right.date.localeCompare(left.date));
  const countsByDay = new Map(sortedDays.map(({ date, count }) => [date, count]));
  const completedExams = sortedDays.reduce((total, { count }) => total + count, 0);
  const todayKey = today.toISOString().slice(0, 10);
  const latestActivity = sortedDays[0]?.date;
  let streakDays = 0;

  if (latestActivity === todayKey || latestActivity === shiftUtcDay(todayKey, -1)) {
    let expectedDate = latestActivity;
    for (const activity of sortedDays) {
      if (activity.date !== expectedDate) break;
      streakDays += 1;
      expectedDate = shiftUtcDay(expectedDate, -1);
    }
  }

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = shiftUtcDay(todayKey, index - 6);
    return { date, count: countsByDay.get(date) ?? 0 };
  });

  return { completedExams, streakDays, lastSevenDays };
}
