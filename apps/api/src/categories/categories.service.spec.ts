import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { PrismaService } from '../prisma/prisma.service';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: PrismaService;

  const mockPrismaService = {
    category: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(mockPrismaService)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createDto = {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Electronic devices',
      isActive: true,
    };

    it('should create a category successfully', async () => {
      const mockCategory = { id: '1', ...createDto, parentId: null, order: 0, createdAt: new Date(), updatedAt: new Date() };
      mockPrismaService.category.findUnique.mockResolvedValue(null);
      mockPrismaService.category.findFirst.mockResolvedValue(null);
      mockPrismaService.category.count.mockResolvedValue(0);
      mockPrismaService.category.create.mockResolvedValue(mockCategory);

      const result = await service.create(createDto);

      expect(result).toEqual(mockCategory);
      expect(mockPrismaService.category.findUnique).toHaveBeenCalledWith({
        where: { slug: createDto.slug },
      });
      expect(mockPrismaService.category.create).toHaveBeenCalled();
    });

    it('should throw ConflictException if slug already exists', async () => {
      mockPrismaService.category.findUnique.mockResolvedValue({ id: '1', slug: createDto.slug });

      await expect(service.create(createDto)).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException if parent category does not exist', async () => {
      const dtoWithParent = { ...createDto, parentId: 'non-existent' };
      mockPrismaService.category.findUnique.mockResolvedValue(null);
      mockPrismaService.category.findFirst.mockResolvedValue(null);

      await expect(service.create(dtoWithParent)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('should return paginated categories', async () => {
      const mockCategories = [
        { id: '1', name: 'Electronics', slug: 'electronics', parentId: null, order: 0 },
        { id: '2', name: 'Clothing', slug: 'clothing', parentId: null, order: 1 },
      ];
      mockPrismaService.category.findMany.mockResolvedValue(mockCategories);
      mockPrismaService.category.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual(mockCategories);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.totalPages).toBe(1);
    });

    it('should filter by search term', async () => {
      const mockCategories = [{ id: '1', name: 'Electronics', slug: 'electronics' }];
      mockPrismaService.category.findMany.mockResolvedValue(mockCategories);
      mockPrismaService.category.count.mockResolvedValue(1);

      await service.findAll({ page: 1, limit: 10, search: 'elec' });

      expect(mockPrismaService.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { name: { contains: 'elec', mode: 'insensitive' } },
            ]),
          }),
        }),
      );
    });
  });

  describe('findById', () => {
    it('should return a category by id', async () => {
      const mockCategory = { id: '1', name: 'Electronics', slug: 'electronics', children: [] };
      mockPrismaService.category.findUnique.mockResolvedValue(mockCategory);

      const result = await service.findById('1');

      expect(result).toEqual(mockCategory);
    });

    it('should throw NotFoundException if category not found', async () => {
      mockPrismaService.category.findUnique.mockResolvedValue(null);

      await expect(service.findById('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a category successfully', async () => {
      const updateDto = { name: 'Updated Electronics' };
      const existingCategory = { id: '1', name: 'Electronics', slug: 'electronics', parentId: null };
      const updatedCategory = { ...existingCategory, ...updateDto };

      mockPrismaService.category.findUnique.mockResolvedValue(existingCategory);
      mockPrismaService.category.update.mockResolvedValue(updatedCategory);

      const result = await service.update('1', updateDto);

      expect(result).toEqual(updatedCategory);
    });

    it('should throw NotFoundException if category not found', async () => {
      mockPrismaService.category.findUnique.mockResolvedValue(null);

      await expect(service.update('non-existent', {})).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if trying to set category as its own parent', async () => {
      const existingCategory = { id: '1', name: 'Electronics', parentId: null };
      mockPrismaService.category.findUnique.mockResolvedValue(existingCategory);

      await expect(service.update('1', { parentId: '1' })).rejects.toThrow(BadRequestException);
    });
  });

  describe('delete', () => {
    it('should soft delete a category without children', async () => {
      const mockCategory = { id: '1', name: 'Electronics', children: [] };
      mockPrismaService.category.findUnique.mockResolvedValue(mockCategory);
      mockPrismaService.category.update.mockResolvedValue({ ...mockCategory, deletedAt: new Date() });

      await service.delete('1');

      expect(mockPrismaService.category.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { deletedAt: expect.any(Date) },
      });
    });

    it('should throw BadRequestException if category has children', async () => {
      const mockCategory = { id: '1', name: 'Electronics', children: [{ id: '2' }] };
      mockPrismaService.category.findUnique.mockResolvedValue(mockCategory);

      await expect(service.delete('1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('getHierarchy', () => {
    it('should return category hierarchy', async () => {
      const mockCategories = [
        { id: '1', name: 'Electronics', parentId: null, children: [] },
        { id: '2', name: 'Clothing', parentId: null, children: [] },
      ];
      mockPrismaService.category.findMany.mockResolvedValue(mockCategories);

      const result = await service.getHierarchy();

      expect(result).toEqual(mockCategories);
      expect(mockPrismaService.category.findMany).toHaveBeenCalledWith({
        where: { parentId: null },
        orderBy: { order: 'asc' },
        include: expect.any(Object),
      });
    });
  });
});
