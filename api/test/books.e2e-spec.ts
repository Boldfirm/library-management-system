import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { BookingStatus, BorrowStatus, Role } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

function createInMemoryPrismaMock() {
  const users = [
    {
      id: 1,
      name: 'Ada Librarian',
      email: 'ada.librarian@example.com',
      password: 'hashed-password',
      role: Role.LIBRARIAN,
      createdAt: new Date(),
    },
    {
      id: 2,
      name: 'Alan Patron',
      email: 'alan.patron@example.com',
      password: 'hashed-password',
      role: Role.PATRON,
      createdAt: new Date(),
    },
  ];

  const genres = [{ id: 1, name: 'Science Fiction', slug: 'sci-fi' }];
  const books: Array<{
    id: number;
    title: string;
    author: string;
    isbn: string;
    totalCopies: number;
    availableCopies: number;
    genreId: number;
  }> = [
    {
      id: 1,
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '9780441172719',
      totalCopies: 5,
      availableCopies: 5,
      genreId: 1,
    },
  ];
  const spaces = [
    { id: 1, name: 'Quiet Study Pod A', capacity: 2, description: 'Floor 2' },
  ];
  const bookings: Array<{
    id: number;
    userId: number;
    spaceId: number;
    date: string;
    startTime: string;
    endTime: string;
    status: BookingStatus;
    createdAt: Date;
  }> = [];
  const borrowRequests: Array<{
    id: number;
    userId: number;
    bookId: number;
    bookTitle: string;
    bookAuthor: string;
    status: BorrowStatus;
    requestDate: Date;
    dueDate: Date | null;
    returnDate: Date | null;
    fineAmount: number;
  }> = [];

  return {
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    user: {
      findUnique: jest.fn(({ where }) =>
        Promise.resolve(
          users.find(
            (u) =>
              (where.id !== undefined && u.id === where.id) ||
              (where.email !== undefined && u.email === where.email),
          ) ?? null,
        ),
      ),
    },
    genre: {
      findUnique: jest.fn(({ where }) =>
        Promise.resolve(genres.find((g) => g.id === where.id) ?? null),
      ),
    },
    book: {
      findUnique: jest.fn(({ where }) =>
        Promise.resolve(
          books.find(
            (b) =>
              (where.id !== undefined && b.id === where.id) ||
              (where.isbn !== undefined && b.isbn === where.isbn),
          ) ?? null,
        ),
      ),
      create: jest.fn(({ data }) => {
        const created = {
          id: books.length + 1,
          ...data,
          genre: genres.find((g) => g.id === data.genreId) ?? null,
        };
        books.push(created);
        return Promise.resolve(created);
      }),
    },
    space: {
      count: jest.fn(() => Promise.resolve(spaces.length)),
      createMany: jest.fn(() => Promise.resolve({ count: 0 })),
      findMany: jest.fn(() => Promise.resolve(spaces)),
      findUnique: jest.fn(({ where }) =>
        Promise.resolve(spaces.find((s) => s.id === where.id) ?? null),
      ),
    },
    booking: {
      findFirst: jest.fn(({ where }) => {
        const match = bookings.find(
          (b) =>
            b.spaceId === where.spaceId &&
            b.date === where.date &&
            b.status === where.status &&
            b.startTime < where.startTime.lt &&
            b.endTime > where.endTime.gt,
        );
        return Promise.resolve(match ?? null);
      }),
      create: jest.fn(({ data }) => {
        const created = {
          id: bookings.length + 1,
          ...data,
          createdAt: new Date(),
          space: spaces.find((s) => s.id === data.spaceId) ?? null,
        };
        bookings.push(created);
        return Promise.resolve(created);
      }),
      findMany: jest.fn(() => Promise.resolve(bookings)),
    },
    borrowRequest: {
      findMany: jest.fn(() => Promise.resolve(borrowRequests)),
      create: jest.fn(({ data }) => {
        const created = {
          id: borrowRequests.length + 1,
          requestDate: new Date(),
          returnDate: null,
          fineAmount: 0,
          ...data,
        };
        borrowRequests.push(created);
        return Promise.resolve(created);
      }),
    },
  };
}

describe('Library API RBAC, Auth Guards & Booking Conflicts (e2e)', () => {
  let app: INestApplication<App>;
  let patronToken: string;
  let librarianToken: string;

  beforeAll(async () => {
    const prismaMock = createInMemoryPrismaMock();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    const jwtService = moduleFixture.get(JwtService);
    librarianToken = jwtService.sign({
      sub: 1,
      email: 'ada.librarian@example.com',
      role: Role.LIBRARIAN,
    });
    patronToken = jwtService.sign({
      sub: 2,
      email: 'alan.patron@example.com',
      role: Role.PATRON,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth guard enforcement (401 Unauthorized)', () => {
    it('rejects unauthenticated POST /borrow-requests with 401', () => {
      return request(app.getHttpServer())
        .post('/borrow-requests')
        .send({ bookId: 1 })
        .expect(401);
    });

    it('rejects unauthenticated POST /bookings with 401', () => {
      return request(app.getHttpServer())
        .post('/bookings')
        .send({
          spaceId: 1,
          date: '2026-12-20',
          startTime: '10:00',
          endTime: '12:00',
        })
        .expect(401);
    });
  });

  describe('Role-based access control (403 vs 200/201)', () => {
    it('returns 403 Forbidden when PATRON calls POST /books', () => {
      return request(app.getHttpServer())
        .post('/books')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({
          title: 'Unauthorized Book',
          author: 'Test Author',
          isbn: '9780000000001',
          totalCopies: 2,
          genreId: 1,
        })
        .expect(403);
    });

    it('returns 403 Forbidden when PATRON calls GET /admin/borrow-requests', () => {
      return request(app.getHttpServer())
        .get('/admin/borrow-requests')
        .set('Authorization', `Bearer ${patronToken}`)
        .expect(403);
    });

    it('succeeds with 201 Created when LIBRARIAN calls POST /books', () => {
      return request(app.getHttpServer())
        .post('/books')
        .set('Authorization', `Bearer ${librarianToken}`)
        .send({
          title: 'Hyperion',
          author: 'Dan Simmons',
          isbn: '9780553283686',
          totalCopies: 4,
          genreId: 1,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.title).toBe('Hyperion');
        });
    });

    it('succeeds with 200 OK when LIBRARIAN calls GET /admin/borrow-requests', () => {
      return request(app.getHttpServer())
        .get('/admin/borrow-requests')
        .set('Authorization', `Bearer ${librarianToken}`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });
  });

  describe('Booking conflict check (201 vs 409 Conflict)', () => {
    it('creates a booking on an open slot (201) and rejects an overlapping slot (409)', async () => {
      await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({
          spaceId: 1,
          date: '2026-12-20',
          startTime: '10:00',
          endTime: '12:00',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.status).toBe(BookingStatus.CONFIRMED);
        });

      await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({
          spaceId: 1,
          date: '2026-12-20',
          startTime: '11:00',
          endTime: '13:00',
        })
        .expect(409)
        .expect((res) => {
          expect(res.body.message).toContain('already booked');
        });
    });
  });
});
