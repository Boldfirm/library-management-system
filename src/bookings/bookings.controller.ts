import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

interface AuthenticatedRequest {
  user: {
    id?: number;
    userId?: number;
    sub?: number;
    email?: string;
    role?: string;
  };
}

@Controller()
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('spaces')
  getSpaces() {
    return this.bookingsService.getSpaces();
  }

  @Post('bookings')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBookingDto) {
    const userId = req.user.id ?? req.user.userId ?? req.user.sub;
    return this.bookingsService.create(Number(userId), dto);
  }

  @Get('bookings/my')
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: AuthenticatedRequest) {
    const userId = req.user.id ?? req.user.userId ?? req.user.sub;
    return this.bookingsService.findAllForUser(Number(userId));
  }

  @Get('bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN', 'ADMIN')
  findAll() {
    return this.bookingsService.findAll();
  }

  @Get('admin/bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN', 'ADMIN')
  findAllAdmin() {
    return this.bookingsService.findAll();
  }

  @Patch('bookings/:id/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id ?? req.user.userId ?? req.user.sub;
    return this.bookingsService.cancel(id, {
      id: Number(userId),
      role: req.user.role,
    });
  }
}
