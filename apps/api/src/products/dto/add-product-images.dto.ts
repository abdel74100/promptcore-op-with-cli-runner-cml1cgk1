import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString, IsUrl, ArrayMinSize, ArrayMaxSize } from 'class-validator';

/**
 * DTO for adding images to an existing product
 */
export class AddProductImagesDto {
  @ApiProperty({
    description: 'Array of image URLs to add to the product',
    example: [
      'https://cdn.example.com/products/image1.jpg',
      'https://cdn.example.com/products/image2.jpg',
    ],
    type: [String],
    minItems: 1,
    maxItems: 10,
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one image URL is required' })
  @ArrayMaxSize(10, { message: 'Cannot add more than 10 images at once' })
  @IsString({ each: true })
  @IsUrl({}, { each: true, message: 'Each image must be a valid URL' })
  images: string[];
}
