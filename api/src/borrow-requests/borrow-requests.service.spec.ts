import { NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BorrowRequestsService } from './borrow-requests.service';

describe('BorrowRequestsService', () => {
  let service: BorrowRequestsService;
  let prisma: {
    book: { findUnique: jest.Mock };
    borrowRequest: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      book: { findUnique: jest.fn() },
      borrowRequest: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new BorrowRequestsService(prisma as unknown as PrismaService);
  });

  it('creates a borrow request with snapshotted bookTitle and bookAuthor', async () => {
    const book = {
      id: 3,
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '9780441172719',
    };
    const created = {
      id: 1,
      userId: 7,
      bookId: 3,
      bookTitle: 'Dune',
      bookAuthor: 'Frank Herbert',
      status: BorrowStatus.REQUESTED,
      dueDate: new Date('2026-12-16T00:00:00Z'),
      fineAmount: 0,
    };

    prisma.book.findUnique.mockResolvedValue(book);
    prisma.borrowRequest.create.mockResolvedValue(created);

    const result = await service.create(7, {
      bookId: 3,
      dueDate: '2026-12-16T00:00:00Z',
    });

    expect(prisma.borrowRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 7,
          bookId: 3,
          bookTitle: 'Dune',
          bookAuthor: 'Frank Herbert',
          status: BorrowStatus.REQUESTED,
        }),
      }),
    );
    expect(result.bookTitle).toBe('Dune');
    expect(result.bookAuthor).toBe('Frank Herbert');
  });

  it('throws NotFoundException when requested book does not exist', async () => {
    prisma.book.findUnique.mockResolvedValue(null);

    await expect(service.create(7, { bookId: 999 })).rejects.toThrow(NotFoundException);
  });

  it('calculates overdue fineAmount server-side when status becomes RETURNED', async () => {
    const dueDate = new Date('2026-12-10T12:00:00Z');
    const returnDate = '2026-12-14T12:00:00Z'; // 4 days late => 4 * 10 = 40

    prisma.borrowRequest.findUnique.mockResolvedValue({
      id: 12,
      userId: 7,
      bookId: 3,
      bookTitle: 'Dune',
      bookAuthor: 'Frank Herbert',
      status: BorrowStatus.BORROWED,
      dueDate,
      returnDate: null,
      fineAmount: 0,
    });

    prisma.borrowRequest.update.mockImplementation(async ({ data }) => ({
      id: 12,
      ...data,
    }));

    const updated = await service.updateStatus(12, {
      status: BorrowStatus.RETURNED,
      returnDate,
    });

    expect(prisma.borrowRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 12 },
        data: expect.objectContaining({
          status: BorrowStatus.RETURNED,
          fineAmount: 40,
          returnDate: new Date(returnDate),
        }),
      }),
    );
    expect(updated.fineAmount).toBe(40);
  });
});
