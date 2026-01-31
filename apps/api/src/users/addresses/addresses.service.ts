import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Address, AddressType, Prisma } from '@prisma/client';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Injectable()
export class AddressesService {
  private readonly logger = new Logger(AddressesService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all addresses for a user
   */
  async findAll(userId: string): Promise<Address[]> {
    const addresses = await this.prisma.address.findMany({
      where: {
        userId,
      },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    return addresses;
  }

  /**
   * Get all addresses for a user (alias for backward compatibility)
   */
  async findAllByUserId(userId: string): Promise<Address[]> {
    return this.findAll(userId);
  }

  /**
   * Get a specific address by ID for a user
   */
  async findOne(userId: string, addressId: string): Promise<Address> {
    const address = await this.prisma.address.findFirst({
      where: {
        id: addressId,
        userId,
      },
    });

    if (!address) {
      throw new NotFoundException(`Address with ID ${addressId} not found`);
    }

    return address;
  }

  /**
   * Get the default address for a user
   */
  async getDefaultAddress(userId: string, type?: 'SHIPPING' | 'BILLING'): Promise<Address | null> {
    const where: Prisma.AddressWhereInput = {
      userId,
      isDefault: true,
    };

    if (type) {
      const addressType = type === 'SHIPPING' ? AddressType.SHIPPING : AddressType.BILLING;
      where.OR = [
        { type: addressType },
        { type: AddressType.BOTH },
      ];
    }

    const address = await this.prisma.address.findFirst({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return address;
  }

  /**
   * Get the default address for a user (alias)
   */
  async findDefault(userId: string, type?: AddressType): Promise<Address | null> {
    const where: Prisma.AddressWhereInput = {
      userId,
      isDefault: true,
    };

    if (type) {
      where.OR = [
        { type },
        { type: AddressType.BOTH },
      ];
    }

    const address = await this.prisma.address.findFirst({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return address;
  }

  /**
   * Create a new address
   */
  async create(userId: string, createAddressDto: CreateAddressDto): Promise<Address> {
    const { isDefault, type, ...addressData } = createAddressDto;

    // If this is set as default, unset other defaults of the same type
    if (isDefault) {
      await this.unsetDefaultAddresses(userId, type);
    }

    // If this is the first address for the user, make it default automatically
    const existingAddressesCount = await this.prisma.address.count({
      where: { userId },
    });

    const shouldBeDefault = isDefault || existingAddressesCount === 0;

    const address = await this.prisma.address.create({
      data: {
        userId,
        type,
        ...addressData,
        isDefault: shouldBeDefault,
      },
    });

    this.logger.log(`Address created for user ${userId}: ${address.id}`);
    return address;
  }

  /**
   * Update an existing address
   */
  async update(
    userId: string,
    addressId: string,
    updateAddressDto: UpdateAddressDto,
  ): Promise<Address> {
    // Verify the address belongs to the user
    const existingAddress = await this.findOne(userId, addressId);

    const { isDefault, type, ...addressData } = updateAddressDto;

    // If setting as default, unset other defaults
    if (isDefault) {
      const newType = type || existingAddress.type;
      await this.unsetDefaultAddresses(userId, newType, addressId);
    }

    const address = await this.prisma.address.update({
      where: { id: addressId },
      data: {
        ...addressData,
        ...(type && { type }),
        ...(isDefault !== undefined && { isDefault }),
      },
    });

    this.logger.log(`Address updated: ${addressId}`);
    return address;
  }

  /**
   * Delete an address
   */
  async remove(userId: string, addressId: string): Promise<void> {
    // Verify the address belongs to the user
    const address = await this.findOne(userId, addressId);

    // Check if this address is used in any pending or active orders
    const ordersUsingAddress = await this.prisma.order.count({
      where: {
        OR: [
          { shippingAddressId: addressId },
          { billingAddressId: addressId },
        ],
        status: {
          notIn: ['DELIVERED', 'CANCELLED', 'RETURNED', 'REFUNDED'],
        },
      },
    });

    if (ordersUsingAddress > 0) {
      throw new BadRequestException(
        'Cannot delete address that is being used in active orders',
      );
    }

    await this.prisma.address.delete({
      where: { id: addressId },
    });

    // If this was the default address, set another one as default
    if (address.isDefault) {
      await this.setNextAddressAsDefault(userId, address.type);
    }

    this.logger.log(`Address deleted: ${addressId}`);
  }

  /**
   * Delete an address (alias for backward compatibility)
   */
  async delete(userId: string, addressId: string): Promise<void> {
    return this.remove(userId, addressId);
  }

  /**
   * Set an address as default
   */
  async setDefault(userId: string, addressId: string): Promise<Address> {
    // Verify the address belongs to the user
    const address = await this.findOne(userId, addressId);

    // Unset other defaults of the same type
    await this.unsetDefaultAddresses(userId, address.type, addressId);

    // Set this address as default
    const updatedAddress = await this.prisma.address.update({
      where: { id: addressId },
      data: { isDefault: true },
    });

    this.logger.log(`Default address set: ${addressId} for type ${address.type}`);
    return updatedAddress;
  }

  /**
   * Validate an address for completeness (for checkout)
   */
  async validateForCheckout(addressId: string, userId: string): Promise<boolean> {
    const address = await this.findOne(userId, addressId);

    const requiredFields = [
      address.firstName,
      address.lastName,
      address.addressLine1,
      address.city,
      address.postalCode,
      address.country,
    ];

    const isValid = requiredFields.every(field => field && field.trim().length > 0);

    if (!isValid) {
      throw new BadRequestException('Address is incomplete and cannot be used for checkout');
    }

    return true;
  }

  /**
   * Validate address format and data
   */
  async validateAddress(createAddressDto: CreateAddressDto): Promise<{
    valid: boolean;
    errors: string[];
    suggestions: any[];
  }> {
    const errors: string[] = [];
    const suggestions: any[] = [];

    // Validate required fields
    if (!createAddressDto.firstName || createAddressDto.firstName.trim().length === 0) {
      errors.push('First name is required');
    }

    if (!createAddressDto.lastName || createAddressDto.lastName.trim().length === 0) {
      errors.push('Last name is required');
    }

    if (!createAddressDto.addressLine1 || createAddressDto.addressLine1.trim().length === 0) {
      errors.push('Address line 1 is required');
    }

    if (!createAddressDto.city || createAddressDto.city.trim().length === 0) {
      errors.push('City is required');
    }

    if (!createAddressDto.postalCode || createAddressDto.postalCode.trim().length === 0) {
      errors.push('Postal code is required');
    }

    if (!createAddressDto.country || createAddressDto.country.trim().length === 0) {
      errors.push('Country is required');
    }

    // Validate postal code format for France
    if (createAddressDto.country === 'FR' && createAddressDto.postalCode) {
      const frenchPostalCodeRegex = /^\d{5}$/;
      if (!frenchPostalCodeRegex.test(createAddressDto.postalCode)) {
        errors.push('French postal code must be 5 digits');
      }
    }

    // Validate country code format (ISO 3166-1 alpha-2)
    if (createAddressDto.country && !/^[A-Z]{2}$/.test(createAddressDto.country)) {
      errors.push('Country must be a valid ISO 3166-1 alpha-2 code (e.g., FR, US, GB)');
    }

    // Validate phone number format if provided
    if (createAddressDto.phone && createAddressDto.phone.trim().length > 0) {
      const phoneRegex = /^\+?[1-9]\d{1,14}$/;
      if (!phoneRegex.test(createAddressDto.phone.replace(/[\s-]/g, ''))) {
        errors.push('Phone number format is invalid');
        suggestions.push({
          field: 'phone',
          message: 'Phone number should be in E.164 format (e.g., +33123456789)',
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      suggestions,
    };
  }

  /**
   * Get addresses by type
   */
  async findByType(userId: string, type: AddressType): Promise<Address[]> {
    const addresses = await this.prisma.address.findMany({
      where: {
        userId,
        OR: [
          { type },
          { type: AddressType.BOTH },
        ],
      },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    return addresses;
  }

  /**
   * Count addresses for a user
   */
  async countByUserId(userId: string): Promise<number> {
    return this.prisma.address.count({
      where: { userId },
    });
  }

  /**
   * Private helper: Unset default flag for other addresses
   */
  private async unsetDefaultAddresses(
    userId: string,
    type: AddressType,
    excludeAddressId?: string,
  ): Promise<void> {
    const where: Prisma.AddressWhereInput = {
      userId,
      isDefault: true,
    };

    // Only unset addresses of the same type or BOTH
    where.OR = [
      { type },
      { type: AddressType.BOTH },
    ];

    if (excludeAddressId) {
      where.id = { not: excludeAddressId };
    }

    await this.prisma.address.updateMany({
      where,
      data: { isDefault: false },
    });
  }

  /**
   * Private helper: Set the next available address as default
   */
  private async setNextAddressAsDefault(
    userId: string,
    type: AddressType,
  ): Promise<void> {
    const nextAddress = await this.prisma.address.findFirst({
      where: {
        userId,
        OR: [
          { type },
          { type: AddressType.BOTH },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    if (nextAddress) {
      await this.prisma.address.update({
        where: { id: nextAddress.id },
        data: { isDefault: true },
      });
    }
  }

  /**
   * Bulk delete addresses (for cleanup/admin)
   */
  async bulkDelete(userId: string, addressIds: string[]): Promise<number> {
    // Verify all addresses belong to the user
    const addresses = await this.prisma.address.findMany({
      where: {
        id: { in: addressIds },
        userId,
      },
    });

    if (addresses.length !== addressIds.length) {
      throw new BadRequestException('Some addresses do not belong to the user');
    }

    // Check if any are used in active orders
    const ordersUsingAddresses = await this.prisma.order.count({
      where: {
        OR: [
          { shippingAddressId: { in: addressIds } },
          { billingAddressId: { in: addressIds } },
        ],
        status: {
          notIn: ['DELIVERED', 'CANCELLED', 'RETURNED', 'REFUNDED'],
        },
      },
    });

    if (ordersUsingAddresses > 0) {
      throw new BadRequestException(
        'Cannot delete addresses that are being used in active orders',
      );
    }

    const result = await this.prisma.address.deleteMany({
      where: {
        id: { in: addressIds },
        userId,
      },
    });

    this.logger.log(`Bulk deleted ${result.count} addresses for user ${userId}`);
    return result.count;
  }

  /**
   * Verify address ownership
   */
  async validateAddressOwnership(userId: string, addressId: string): Promise<void> {
    const address = await this.prisma.address.findUnique({
      where: { id: addressId },
    });

    if (!address) {
      throw new NotFoundException(`Address with ID ${addressId} not found`);
    }

    if (address.userId !== userId) {
      throw new ForbiddenException('You do not have permission to access this address');
    }
  }
}
