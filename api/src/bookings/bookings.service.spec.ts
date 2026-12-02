import { BadRequestException, ConflictException } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let prisma: {
    space: {
      count: jest.Mock;
      createMany: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
    booking: {
      findFirst: jest.Mock;
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      space: {
        count: jest.fn(),
        createMany: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      booking: {
        findFirst: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new BookingsService(prisma as unknown as PrismaService);
  });

  it('creates a confirmed booking when no overlapping booking exists', async () => {
    const space = { id: 1, name: 'Quiet Study Pod A', capacity: 2, description: 'Floor 2' };
    const createdBooking = {
      id: 10,
      userId: 5,
      spaceId: 1,
      date: '2026-12-20',
      startTime: '10:00',
      endTime: '12:00',
      status: BookingStatus.CONFIRMED,
      space,
    };

    prisma.space.findUnique.mockResolvedValue(space);
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockResolvedValue(createdBooking);

    const result = await service.create(5, {
      spaceId: 1,
      date: '2026-12-20',
      startTime: '10:00',
      endTime: '12:00',
    });

    expect(prisma.booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 1,
        date: '2026-12-20',
        status: BookingStatus.CONFIRMED,
        startTime: { lt: '12:00' },
        endTime: { gt: '10:00' },
      },
    });
    expect(prisma.booking.create).toHaveBeenCalledWith({
      data: {
        userId: 5,
        spaceId: 1,
        date: '2026-12-20',
        startTime: '10:00',
        endTime: '12:00',
        status: BookingStatus.CONFIRMED,
      },
      include: { space: true },
    });
    expect(result).toEqual(createdBooking);
  });

  it('throws ConflictException when an overlapping confirmed booking exists', async () => {
    prisma.space.findUnique.mockResolvedValue({
      id: 1,
      name: 'Quiet Study Pod A',
      capacity: 2,
    });
    prisma.booking.findFirst.mockResolvedValue({
      id: 99,
      spaceId: 1,
      date: '2026-12-20',
      startTime: '10:00',
      endTime: '12:00',
      status: BookingStatus.CONFIRMED,
    });

    await expect(
      service.create(5, {
        spaceId: 1,
        date: '2026-12-20',
        startTime: '11:00',
        endTime: '13:00',
      }),
    ).rejects.toThrow(ConflictException);

    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it('throws BadRequestException when endTime is not after startTime', async () => {
    await expect(
      service.create(5, {
        spaceId: 1,
        date: '2026-12-20',
        startTime: '14:00',
        endTime: '13:00',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
