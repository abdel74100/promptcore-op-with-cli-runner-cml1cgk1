import { Test, TestingModule } from '@nestjs/testing';
import { AddressesController } from './addresses.controller';
import { AddressesService } from './addresses.service';
import { AddressType } from '@prisma/client';

describe('AddressesController', () => {
  let controller: AddressesController;
  let service: AddressesService;

  const mockUserId = 'user_123';
  const mockAddressId = 'addr_123';

  const mockUser = {
    id: mockUserId,
    email: 'test@example.com',
    role: 'CUSTOMER',
  } as any;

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

  const mockAddressesService = {
    findAll: jest.fn(),
    findById: jest.fn(),
    getDefaultAddress: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    setDefault: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AddressesController],
      providers: [
        {
          provide: AddressesService,
          useValue: mockAddressesService,
        },
      ],
    }).compile();

    controller = module.get<AddressesController>(AddressesController);
    service = module.get<AddressesService>(AddressesService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all addresses for current user', async () => {
      const addresses = [mockAddress];
      mockAddressesService.findAll.mockResolvedValue(addresses);

      const result = await controller.findAll(mockUser);

      expect(result).toEqual(addresses);
      expect(service.findAll).toHaveBeenCalledWith(mockUserId);
    });
  });

  describe('findById', () => {
    it('should return a specific address', async () => {
      mockAddressesService.findById.mockResolvedValue(mockAddress);

      const result = await controller.findById(mockUser, mockAddressId);

      expect(result).toEqual(mockAddress);
      expect(service.findById).toHaveBeenCalledWith(mockUserId, mockAddressId);
    });
  });

  describe('getDefault', () => {
    it('should return the default address', async () => {
      const defaultAddress = { ...mockAddress, isDefault: true };
      mockAddressesService.getDefaultAddress.mockResolvedValue(defaultAddress);

      const result = await controller.getDefault(mockUser);

      expect(result).toEqual(defaultAddress);
      expect(service.getDefaultAddress).toHaveBeenCalledWith(mockUserId);
    });

    it('should return null if no default address', async () => {
      mockAddressesService.getDefaultAddress.mockResolvedValue(null);

      const result = await controller.getDefault(mockUser);

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create a new address', async () => {
      const createDto = {
        type: AddressType.SHIPPING,
        firstName: 'John',
        lastName: 'Doe',
        addressLine1: '123 Main St',
        city: 'Paris',
        postalCode: '75001',
        country: 'FR',
      };
      mockAddressesService.create.mockResolvedValue(mockAddress);

      const result = await controller.create(mockUser, createDto);

      expect(result).toEqual(mockAddress);
      expect(service.create).toHaveBeenCalledWith(mockUserId, createDto);
    });
  });

  describe('update', () => {
    it('should update an address', async () => {
      const updateDto = {
        firstName: 'Jane',
        city: 'Lyon',
      };
      const updatedAddress = { ...mockAddress, ...updateDto };
      mockAddressesService.update.mockResolvedValue(updatedAddress);

      const result = await controller.update(mockUser, mockAddressId, updateDto);

      expect(result).toEqual(updatedAddress);
      expect(service.update).toHaveBeenCalledWith(mockUserId, mockAddressId, updateDto);
    });
  });

  describe('setDefault', () => {
    it('should set an address as default', async () => {
      const defaultAddress = { ...mockAddress, isDefault: true };
      mockAddressesService.setDefault.mockResolvedValue(defaultAddress);

      const result = await controller.setDefault(mockUser, mockAddressId);

      expect(result).toEqual(defaultAddress);
      expect(service.setDefault).toHaveBeenCalledWith(mockUserId, mockAddressId);
    });
  });

  describe('delete', () => {
    it('should delete an address', async () => {
      mockAddressesService.delete.mockResolvedValue(undefined);

      await controller.delete(mockUser, mockAddressId);

      expect(service.delete).toHaveBeenCalledWith(mockUserId, mockAddressId);
    });
  });
});
