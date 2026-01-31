import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { AddressesService } from './addresses.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { User } from '@prisma/client';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { AddressResponseDto } from './dto/address-response.dto';

@ApiTags('addresses')
@Controller('users/me/addresses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all user addresses' })
  @ApiResponse({
    status: 200,
    description: 'Addresses retrieved successfully',
    type: [AddressResponseDto],
  })
  async findAll(@CurrentUser() user: User): Promise<AddressResponseDto[]> {
    return this.addressesService.findAll(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific address by ID' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiResponse({
    status: 200,
    description: 'Address retrieved successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async findOne(
    @CurrentUser() user: User,
    @Param('id') id: string,
  ): Promise<AddressResponseDto> {
    return this.addressesService.findOne(user.id, id);
  }

  @Get('default/shipping')
  @ApiOperation({ summary: 'Get default shipping address' })
  @ApiResponse({
    status: 200,
    description: 'Default shipping address retrieved successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 404, description: 'No default shipping address found' })
  async getDefaultShipping(@CurrentUser() user: User): Promise<AddressResponseDto | null> {
    return this.addressesService.getDefaultAddress(user.id, 'SHIPPING');
  }

  @Get('default/billing')
  @ApiOperation({ summary: 'Get default billing address' })
  @ApiResponse({
    status: 200,
    description: 'Default billing address retrieved successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 404, description: 'No default billing address found' })
  async getDefaultBilling(@CurrentUser() user: User): Promise<AddressResponseDto | null> {
    return this.addressesService.getDefaultAddress(user.id, 'BILLING');
  }

  @Post()
  @ApiOperation({ summary: 'Create a new address' })
  @ApiResponse({
    status: 201,
    description: 'Address created successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async create(
    @CurrentUser() user: User,
    @Body() createAddressDto: CreateAddressDto,
  ): Promise<AddressResponseDto> {
    return this.addressesService.create(user.id, createAddressDto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an address' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiResponse({
    status: 200,
    description: 'Address updated successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Address not found' })
  @ApiResponse({ status: 403, description: 'Not authorized to update this address' })
  async update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() updateAddressDto: UpdateAddressDto,
  ): Promise<AddressResponseDto> {
    return this.addressesService.update(user.id, id, updateAddressDto);
  }

  @Post(':id/set-default')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Set address as default' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiResponse({
    status: 200,
    description: 'Default address set successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Address not found' })
  @ApiResponse({ status: 403, description: 'Not authorized to update this address' })
  async setDefault(
    @CurrentUser() user: User,
    @Param('id') id: string,
  ): Promise<AddressResponseDto> {
    return this.addressesService.setDefault(user.id, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an address' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiResponse({ status: 204, description: 'Address deleted successfully' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  @ApiResponse({ status: 403, description: 'Not authorized to delete this address' })
  async remove(
    @CurrentUser() user: User,
    @Param('id') id: string,
  ): Promise<void> {
    await this.addressesService.remove(user.id, id);
  }

  @Post('validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate address format and existence' })
  @ApiResponse({
    status: 200,
    description: 'Address validation result',
    schema: {
      type: 'object',
      properties: {
        valid: { type: 'boolean' },
        errors: { type: 'array', items: { type: 'string' } },
        suggestions: { type: 'array', items: { type: 'object' } },
      },
    },
  })
  async validate(
    @CurrentUser() user: User,
    @Body() createAddressDto: CreateAddressDto,
  ): Promise<{
    valid: boolean;
    errors: string[];
    suggestions: any[];
  }> {
    return this.addressesService.validateAddress(createAddressDto);
  }
}
