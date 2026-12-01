import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional } from 'class-validator';

export class CreateBorrowRequestDto {
  @Type(() => Number)
  @IsInt()
  bookId: number;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
