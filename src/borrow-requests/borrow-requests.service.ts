import { Injectable, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

const DEFAULT_LOAN_DAYS = 14;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({
      where: { id: dto.bookId },
    });
    if (!book) {
      throw new NotFoundException(`Book with ID ${dto.bookId} not found`);
    }

    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : new Date(Date.now() + DEFAULT_LOAN_DAYS * MS_PER_DAY);

    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
        status: BorrowStatus.REQUESTED,
        dueDate,
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            availableCopies: true,
            totalCopies: true,
          },
        },
      },
    });
  }

  async findAllForUser(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            availableCopies: true,
            totalCopies: true,
          },
        },
      },
      orderBy: { requestDate: 'desc' },
    });
  }

  async findAll() {
    return this.prisma.borrowRequest.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            availableCopies: true,
            totalCopies: true,
          },
        },
      },
      orderBy: { requestDate: 'desc' },
    });
  }

  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    const existing = await this.prisma.borrowRequest.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Borrow request with ID ${id} not found`);
    }

    const effectiveDueDate = dto.dueDate ? new Date(dto.dueDate) : existing.dueDate;
    const data: {
      status: BorrowStatus;
      dueDate?: Date;
      returnDate?: Date;
      fineAmount?: number;
    } = {
      status: dto.status,
    };

    if (dto.dueDate) {
      data.dueDate = new Date(dto.dueDate);
    }

    if (dto.status === BorrowStatus.RETURNED) {
      const returnDate = dto.returnDate ? new Date(dto.returnDate) : new Date();
      data.returnDate = returnDate;
      data.fineAmount = effectiveDueDate ? calculateFine(effectiveDueDate, returnDate) : 0;
    } else if (dto.returnDate) {
      data.returnDate = new Date(dto.returnDate);
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            availableCopies: true,
            totalCopies: true,
          },
        },
      },
    });
  }
}
