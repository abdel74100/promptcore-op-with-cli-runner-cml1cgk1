import { Test, TestingModule } from '@nestjs/testing';
import { AddressesService } from './addresses.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { AddressType } from '@prisma/client';

describe('AddressesService', () => {
  let service: AddressesService;
  let prisma: PrismaService;

  const mockUserId = 'user_123';
  const mockAddressId = 'addr_123';

  const mockAddress = {
    id: mockAddressId,
    userId: mockUserId,
    type: AddressType.BOTH,
    firstName: 'John',
    lastName: 'Doe',
    company: null,
    addressLine1: '123 Main St',
    addressLine2: null,
    city: 'Paris',
    state: 'Île-de-France',
    postalCode: '75001',
    country: 'FR',
    phone: '+33123456789',
    isDefault: false,
    metadata: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrismaService = {
    address: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(mockPrismaService)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AddressesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<AddressesService>(AddressesService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all addresses for a user', async () => {
      const addresses = [mockAddress, { ...mockAddress, id: 'addr_456', isDefault: true }];
      mockPrismaService.address.findMany.mockResolvedValue(addresses);

      const result = await service.findAll(mockUserId);

      expect(result).toEqual(addresses);
      expect(mockPrismaService.address.findMany).toHaveBeenCalledWith({
        where: { userId: mockUserId },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      });
    });

    it('should return empty array if user has no addresses', async () => {
      mockPrismaService.address.findMany.mockResolvedValue([]);

      const result = await service.findAll(mockUserId);

      expect(result).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should return an address by id', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(mockAddress);

      const result = await service.findById(mockUserId, mockAddressId);

      expect(result).toEqual(mockAddress);
      expect(mockPrismaService.address.findUnique).toHaveBeenCalledWith({
        where: { id: mockAddressId, userId: mockUserId },
      });
    });

    it('should throw NotFoundException if address not found', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(null);

      await expect(service.findById(mockUserId, mockAddressId)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if address belongs to different user', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue({
        ...mockAddress,
        userId: 'different_user',
      });

      await expect(service.findById(mockUserId, mockAddressId)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getDefaultAddress', () => {
    it('should return the default address', async () => {
      const defaultAddress = { ...mockAddress, isDefault: true };
      mockPrismaService.address.findFirst.mockResolvedValue(defaultAddress);

      const result = await service.getDefaultAddress(mockUserId);

      expect(result).toEqual(defaultAddress);
      expect(mockPrismaService.address.findFirst).toHaveBeenCalledWith({
        where: { userId: mockUserId, isDefault: true },
      });
    });

    it('should return null if no default address', async () => {
      mockPrismaService.address.findFirst.mockResolvedValue(null);

      const result = await service.getDefaultAddress(mockUserId);

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    const createDto = {
      type: AddressType.SHIPPING,
      firstName: 'John',
      lastName: 'Doe',
      addressLine1: '123 Main St',
      city: 'Paris',
      postalCode: '75001',
      country: 'FR',
      isDefault: false,
    };

    it('should create a new address', async () => {
      mockPrismaService.address.count.mockResolvedValue(2);
      mockPrismaService.address.create.mockResolvedValue(mockAddress);

      const result = await service.create(mockUserId, createDto);

      expect(result).toEqual(mockAddress);
      expect(mockPrismaService.address.create).toHaveBeenCalledWith({
        data: {
          userId: mockUserId,
          ...createDto,
        },
      });
    });

    it('should enforce address limit', async () => {
      mockPrismaService.address.count.mockResolvedValue(10);

      await expect(service.create(mockUserId, createDto)).rejects.toThrow(BadRequestException);
      expect(mockPrismaService.address.create).not.toHaveBeenCalled();
    });

    it('should set as default if first address', async () => {
      mockPrismaService.address.count.mockResolvedValue(0);
      mockPrismaService.address.create.mockResolvedValue({ ...mockAddress, isDefault: true });

      const result = await service.create(mockUserId, createDto);

      expect(mockPrismaService.address.create).toHaveBeenCalledWith({
        data: {
          userId: mockUserId,
          ...createDto,
          isDefault: true,
        },
      });
    });

    it('should unset other defaults if isDefault is true', async () => {
      const createDtoWithDefault = { ...createDto, isDefault: true };
      mockPrismaService.address.count.mockResolvedValue(1);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrismaService);
      });
      mockPrismaService.address.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.address.create.mockResolvedValue({ ...mockAddress, isDefault: true });

      const result = await service.create(mockUserId, createDtoWithDefault);

      expect(mockPrismaService.address.updateMany).toHaveBeenCalledWith({
        where: { userId: mockUserId, isDefault: true },
        data: { isDefault: false },
      });
      expect(result.isDefault).toBe(true);
    });
  });

  describe('update', () => {
    const updateDto = {
      firstName: 'Jane',
      city: 'Lyon',
    };

    it('should update an address', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(mockAddress);
      mockPrismaService.address.update.mockResolvedValue({
        ...mockAddress,
        ...updateDto,
      });

      const result = await service.update(mockUserId, mockAddressId, updateDto);

      expect(result.firstName).toBe('Jane');
      expect(result.city).toBe('Lyon');
      expect(mockPrismaService.address.update).toHaveBeenCalledWith({
        where: { id: mockAddressId },
        data: updateDto,
      });
    });

    it('should handle setting as default', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(mockAddress);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrismaService);
      });
      mockPrismaService.address.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.address.update.mockResolvedValue({
        ...mockAddress,
        isDefault: true,
      });

      const result = await service.update(mockUserId, mockAddressId, { isDefault: true });

      expect(mockPrismaService.address.updateMany).toHaveBeenCalled();
      expect(result.isDefault).toBe(true);
    });

    it('should throw NotFoundException if address not found', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(null);

      await expect(service.update(mockUserId, mockAddressId, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('setDefault', () => {
    it('should set an address as default', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(mockAddress);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrismaService);
      });
      mockPrismaService.address.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.address.update.mockResolvedValue({
        ...mockAddress,
        isDefault: true,
      });

      const result = await service.setDefault(mockUserId, mockAddressId);

      expect(result.isDefault).toBe(true);
      expect(mockPrismaService.address.updateMany).toHaveBeenCalledWith({
        where: { userId: mockUserId, isDefault: true },
        data: { isDefault: false },
      });
      expect(mockPrismaService.address.update).toHaveBeenCalledWith({
        where: { id: mockAddressId },
        data: { isDefault: true },
      });
    });

    it('should throw NotFoundException if address not found', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(null);

      await expect(service.setDefault(mockUserId, mockAddressId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('delete', () => {
    it('should delete an address', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(mockAddress);
      mockPrismaService.address.delete.mockResolvedValue(mockAddress);

      await service.delete(mockUserId, mockAddressId);

      expect(mockPrismaService.address.delete).toHaveBeenCalledWith({
        where: { id: mockAddressId },
      });
    });

    it('should throw BadRequestException if trying to delete default address with other addresses', async () => {
      const defaultAddress = { ...mockAddress, isDefault: true };
      mockPrismaService.address.findUnique.mockResolvedValue(defaultAddress);
      mockPrismaService.address.count.mockResolvedValue(2);

      await expect(service.delete(mockUserId, mockAddressId)).rejects.toThrow(BadRequestException);
      expect(mockPrismaService.address.delete).not.toHaveBeenCalled();
    });

    it('should allow deleting default address if it is the only one', async () => {
      const defaultAddress = { ...mockAddress, isDefault: true };
      mockPrismaService.address.findUnique.mockResolvedValue(defaultAddress);
      mockPrismaService.address.count.mockResolvedValue(1);
      mockPrismaService.address.delete.mockResolvedValue(defaultAddress);

      await service.delete(mockUserId, mockAddressId);

      expect(mockPrismaService.address.delete).toHaveBeenCalled();
    });

    it('should throw NotFoundException if address not found', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(null);

      await expect(service.delete(mockUserId, mockAddressId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('validateAddressOwnership', () => {
    it('should validate address ownership', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(mockAddress);

      await expect(service.validateAddressOwnership(mockUserId, mockAddressId)).resolves.not.toThrow();
    });

    it('should throw NotFoundException if address not found', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue(null);

      await expect(service.validateAddressOwnership(mockUserId, mockAddressId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if address belongs to different user', async () => {
      mockPrismaService.address.findUnique.mockResolvedValue({
        ...mockAddress,
        userId: 'different_user',
      });

      await expect(service.validateAddressOwnership(mockUserId, mockAddressId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});
