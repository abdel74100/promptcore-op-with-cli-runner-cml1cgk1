import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString, IsInt, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class CategoryOrderItem {
  @ApiProperty({
    description: 'Category ID',
    example: 'clx123456789',
  })
  @IsString()
  id: string;

  @ApiProperty({
    description: 'New display order',
    example: 1,
  })
  @IsInt()
  @Min(0)
  order: number;
}

export class ReorderCategoriesDto {
  @ApiProperty({
    description: 'Array of category IDs with their new order',
    type: [CategoryOrderItem],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CategoryOrderItem)
  categories: CategoryOrderItem[];
}
