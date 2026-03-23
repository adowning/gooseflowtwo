/**
 * Distributes timestamps realistically across a date range.
 */

/**
 * Get a random date between start and end, weighted toward recent dates.
 * Uses a cubic curve to bias toward the end of the range.
 */
export function getWeightedRandomDate(start: Date, end: Date): Date {
  const startTime = start.getTime();
  const endTime = end.getTime();
  const duration = endTime - startTime;
  const randomFactor = Math.random() ** 3;
  const randomTime = startTime + Math.floor(duration * randomFactor);
  return new Date(randomTime);
}

/**
 * Get session start times for a given day, distributed with realistic patterns.
 * Higher activity 6PM-12AM, lower 2AM-8AM.
 */
export function getSessionTimes(day: Date, sessionsPerDay: number): Date[] {
  const times: Date[] = [];
  const dayStart = new Date(day);
  dayStart.setHours(0, 0, 0, 0);

  // Peak hours: 18:00 - 00:00 (weight 3)
  // Normal hours: 12:00 - 18:00, 00:00 - 02:00 (weight 2)
  // Low hours: 08:00 - 12:00 (weight 1)
  // Dead hours: 02:00 - 08:00 (weight 0.5)
  const hourWeights: { hour: number; weight: number }[] = [];
  for (let h = 0; h < 24; h++) {
    let weight: number;
    if (h >= 18 || h < 2) weight = 3;
    else if (h >= 12 || h === 0 || h === 1) weight = 2;
    else if (h >= 8) weight = 1;
    else weight = 0.5;
    hourWeights.push({ hour: h, weight });
  }

  const totalWeight = hourWeights.reduce((s, h) => s + h.weight, 0);

  for (let i = 0; i < sessionsPerDay; i++) {
    let roll = Math.random() * totalWeight;
    let selectedHour = 12;
    for (const { hour, weight } of hourWeights) {
      roll -= weight;
      if (roll <= 0) {
        selectedHour = hour;
        break;
      }
    }

    const sessionTime = new Date(dayStart);
    sessionTime.setHours(selectedHour, Math.floor(Math.random() * 60), 0, 0);
    times.push(sessionTime);
  }

  return times.sort((a, b) => a.getTime() - b.getTime());
}

/**
 * Check if a given day is a weekend (Friday-Sunday).
 * Weekend days have 2x activity.
 */
export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 5 || day === 6; // Sunday, Friday, Saturday
}

/**
 * Get the activity multiplier for a given day.
 */
export function getActivityMultiplier(date: Date): number {
  return isWeekend(date) ? 2 : 1;
}
