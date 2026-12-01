import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  it('returns 0 when returned on the due date', () => {
    const dueDate = new Date('2026-12-10T12:00:00Z');
    const returnDate = new Date('2026-12-10T12:00:00Z');

    expect(calculateFine(dueDate, returnDate)).toBe(0);
  });

  it('returns 0 when returned before the due date', () => {
    const dueDate = new Date('2026-12-10T12:00:00Z');
    const returnDate = new Date('2026-12-08T12:00:00Z');

    expect(calculateFine(dueDate, returnDate)).toBe(0);
  });

  it('charges default ratePerDay (10) per day late (e.g. 3 days late => 30)', () => {
    const dueDate = new Date('2026-12-10T12:00:00Z');
    const returnDate = new Date('2026-12-13T12:00:00Z');

    expect(calculateFine(dueDate, returnDate)).toBe(30);
  });

  it('rounds partial late days up to the next full day', () => {
    const dueDate = new Date('2026-12-10T12:00:00Z');
    const returnDate = new Date('2026-12-10T13:00:00Z');

    expect(calculateFine(dueDate, returnDate)).toBe(10);
  });

  it('supports a custom ratePerDay', () => {
    const dueDate = new Date('2026-12-10T12:00:00Z');
    const returnDate = new Date('2026-12-14T12:00:00Z');

    expect(calculateFine(dueDate, returnDate, 25)).toBe(100);
  });
});
