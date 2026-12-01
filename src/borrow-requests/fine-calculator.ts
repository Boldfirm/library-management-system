const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay = 10,
): number {
  const daysLate = Math.max(
    Math.ceil((returnDate.getTime() - dueDate.getTime()) / MS_PER_DAY),
    0,
  );
  return daysLate * ratePerDay;
}
