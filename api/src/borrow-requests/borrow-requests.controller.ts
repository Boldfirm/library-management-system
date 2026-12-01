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
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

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
@UseGuards(JwtAuthGuard, RolesGuard)
export class BorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  @Post('borrow-requests')
  @HttpCode(HttpStatus.CREATED)
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBorrowRequestDto) {
    const userId = req.user.id ?? req.user.userId ?? req.user.sub;
    return this.borrowRequestsService.create(Number(userId), dto);
  }

  @Get('borrow-requests/my')
  findMine(@Req() req: AuthenticatedRequest) {
    const userId = req.user.id ?? req.user.userId ?? req.user.sub;
    return this.borrowRequestsService.findAllForUser(Number(userId));
  }

  @Get('borrow-requests')
  @Roles('LIBRARIAN', 'ADMIN')
  findAll() {
    return this.borrowRequestsService.findAll();
  }

  @Get('admin/borrow-requests')
  @Roles('LIBRARIAN', 'ADMIN')
  findAllAdmin() {
    return this.borrowRequestsService.findAll();
  }

  @Patch('borrow-requests/:id')
  @Roles('LIBRARIAN', 'ADMIN')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.updateStatus(id, dto);
  }

  @Patch('admin/borrow-requests/:id')
  @Roles('LIBRARIAN', 'ADMIN')
  updateStatusAdmin(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.updateStatus(id, dto);
  }
}
