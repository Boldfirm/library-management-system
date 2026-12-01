import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const DEFAULT_SPACES = [
  {
    name: 'Quiet Study Pod A',
    capacity: 2,
    description: 'Floor 2 • Silent zone with power outlets and desk lamp',
  },
  {
    name: 'Collaborative Room B',
    capacity: 6,
    description: 'Floor 3 • Whiteboard, 55" display, HDMI & USB-C',
  },
  {
    name: 'Media & Research Booth C',
    capacity: 4,
    description: 'Floor 2 • Dual monitors, acoustic panels, audio rig',
  },
  {
    name: 'Reading Hall Table 1',
    capacity: 4,
    description: 'Floor 1 • Natural light with archival reference access',
  },
];

@Injectable()
export class BookingsService implements OnModuleInit {
  private readonly logger = new Logger(BookingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      const count = await this.prisma.space.count();
      if (count === 0) {
        await this.prisma.space.createMany({ data: DEFAULT_SPACES });
        this.logger.log('Seeded default study spaces');
      }
    } catch (err) {
      this.logger.warn(
        `Could not verify/seed default spaces on startup: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async getSpaces() {
    return this.prisma.space.findMany({
      orderBy: { id: 'asc' },
    });
  }

  async create(userId: number, dto: CreateBookingDto) {
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException('End time must be later than start time');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });
    if (!space) {
      throw new NotFoundException(`Space with ID ${dto.spaceId} not found`);
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date: dto.date,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });

    if (conflict) {
      throw new ConflictException('This space is already booked for that time');
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
        status: BookingStatus.CONFIRMED,
      },
      include: {
        space: true,
      },
    });
  }

  async findAllForUser(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        space: true,
      },
      orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
    });
  }

  async findAll() {
    return this.prisma.booking.findMany({
      include: {
        space: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async cancel(id: number, user: { id: number; role?: string }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
    });
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }

    const isStaff = user.role === 'LIBRARIAN' || user.role === 'ADMIN';
    if (booking.userId !== user.id && !isStaff) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: {
        space: true,
      },
    });
  }
}
