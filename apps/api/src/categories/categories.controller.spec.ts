import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { UserRole } from '@prisma/client';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  QueryCategoriesDto,
  MoveCategoryDto,
  ReorderCategoriesDto,
} from './dto';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  let service: CategoriesService;

  const mockUser = {
    id: 'user-1',
    email: 'admin@test.com',
    role: UserRole.ADMIN,
  };

  const mockCategory = {
    id: 'cat-1',
    name: 'Electronics',
    slug: 'electronics',
    description: 'Electronic devices',
    image: 'https://example.com/electronics.jpg',
    parentId: null,
    order: 0,
    isActive: true,
    metadata: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    parent: null,
    children: [],
    _count: {
      products: 10,
      children: 2,
    },
  };

  const mockCategoriesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findAllPublic: jest.fn(),
    findById: jest.fn(),
    findBySlug: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    toggleActive: jest.fn(),
    move: jest.fn(),
    reorder: jest.fn(),
    getTree: jest.fn(),
    getBreadcrumbs: jest.fn(),
    getAncestors: jest.fn(),
    getDescendants: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: CategoriesService,
          useValue: mockCategoriesService,
        },
      ],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
    service = module.get<CategoriesService>(CategoriesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a category', async () => {
      const createDto: CreateCategoryDto = {
        name: 'Electronics',
        slug: 'electronics',
        description: 'Electronic devices',
        image: 'https://example.com/electronics.jpg',
      };

      mockCategoriesService.create.mockResolvedValue(mockCategory);

      const result = await controller.create(createDto);

      expect(result).toEqual(mockCategory);
      expect(service.create).toHaveBeenCalledWith(createDto);
    });
  });

  describe('findAll', () => {
    it('should return paginated categories', async () => {
      const query: QueryCategoriesDto = {
        page: 1,
        limit: 10,
      };

      const mockResponse = {
        data: [mockCategory],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
        },
      };

      mockCategoriesService.findAll.mockResolvedValue(mockResponse);

      const result = await controller.findAll(query);

      expect(result).toEqual(mockResponse);
      expect(service.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('findAllPublic', () => {
    it('should return active categories for public', async () => {
      const query: QueryCategoriesDto = {
        page: 1,
        limit: 10,
      };

      const mockResponse = {
        data: [{ ...mockCategory, isActive: true }],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
        },
      };

      mockCategoriesService.findAllPublic.mockResolvedValue(mockResponse);

      const result = await controller.findAllPublic(query);

      expect(result).toEqual(mockResponse);
      expect(service.findAllPublic).toHaveBeenCalledWith(query);
    });
  });

  describe('getTree', () => {
    it('should return category tree', async () => {
      const mockTree = {
        id: 'cat-1',
        name: 'Electronics',
        slug: 'electronics',
        children: [
          {
            id: 'cat-2',
            name: 'Phones',
            slug: 'phones',
            children: [],
          },
        ],
      };

      mockCategoriesService.getTree.mockResolvedValue([mockTree]);

      const result = await controller.getTree();

      expect(result).toEqual([mockTree]);
      expect(service.getTree).toHaveBeenCalledWith(undefined);
    });
  });

  describe('findById', () => {
    it('should return a category by ID', async () => {
      mockCategoriesService.findById.mockResolvedValue(mockCategory);

      const result = await controller.findById('cat-1');

      expect(result).toEqual(mockCategory);
      expect(service.findById).toHaveBeenCalledWith('cat-1');
    });
  });

  describe('findBySlug', () => {
    it('should return a category by slug', async () => {
      mockCategoriesService.findBySlug.mockResolvedValue(mockCategory);

      const result = await controller.findBySlug('electronics');

      expect(result).toEqual(mockCategory);
      expect(service.findBySlug).toHaveBeenCalledWith('electronics');
    });
  });

  describe('getBreadcrumbs', () => {
    it('should return breadcrumbs for a category', async () => {
      const mockBreadcrumbs = [
        { id: 'cat-1', name: 'Electronics', slug: 'electronics' },
        { id: 'cat-2', name: 'Phones', slug: 'phones' },
      ];

      mockCategoriesService.getBreadcrumbs.mockResolvedValue(mockBreadcrumbs);

      const result = await controller.getBreadcrumbs('cat-2');

      expect(result).toEqual(mockBreadcrumbs);
      expect(service.getBreadcrumbs).toHaveBeenCalledWith('cat-2');
    });
  });

  describe('getAncestors', () => {
    it('should return ancestors of a category', async () => {
      const mockAncestors = [
        { id: 'cat-1', name: 'Electronics', slug: 'electronics' },
      ];

      mockCategoriesService.getAncestors.mockResolvedValue(mockAncestors);

      const result = await controller.getAncestors('cat-2');

      expect(result).toEqual(mockAncestors);
      expect(service.getAncestors).toHaveBeenCalledWith('cat-2');
    });
  });

  describe('getDescendants', () => {
    it('should return descendants of a category', async () => {
      const mockDescendants = [
        { id: 'cat-2', name: 'Phones', slug: 'phones', level: 1 },
      ];

      mockCategoriesService.getDescendants.mockResolvedValue(mockDescendants);

      const result = await controller.getDescendants('cat-1');

      expect(result).toEqual(mockDescendants);
      expect(service.getDescendants).toHaveBeenCalledWith('cat-1');
    });
  });

  describe('update', () => {
    it('should update a category', async () => {
      const updateDto: UpdateCategoryDto = {
        name: 'Electronics Updated',
        description: 'Updated description',
      };

      const updatedCategory = {
        ...mockCategory,
        name: 'Electronics Updated',
        description: 'Updated description',
      };

      mockCategoriesService.update.mockResolvedValue(updatedCategory);

      const result = await controller.update('cat-1', updateDto);

      expect(result).toEqual(updatedCategory);
      expect(service.update).toHaveBeenCalledWith('cat-1', updateDto);
    });
  });

  describe('toggleActive', () => {
    it('should toggle category active status', async () => {
      const toggledCategory = {
        ...mockCategory,
        isActive: false,
      };

      mockCategoriesService.toggleActive.mockResolvedValue(toggledCategory);

      const result = await controller.toggleActive('cat-1');

      expect(result).toEqual(toggledCategory);
      expect(service.toggleActive).toHaveBeenCalledWith('cat-1');
    });
  });

  describe('move', () => {
    it('should move a category to new parent', async () => {
      const moveDto: MoveCategoryDto = {
        newParentId: 'cat-2',
      };

      const movedCategory = {
        ...mockCategory,
        parentId: 'cat-2',
      };

      mockCategoriesService.move.mockResolvedValue(movedCategory);

      const result = await controller.move('cat-1', moveDto);

      expect(result).toEqual(movedCategory);
      expect(service.move).toHaveBeenCalledWith('cat-1', moveDto.newParentId);
    });
  });

  describe('reorder', () => {
    it('should reorder categories', async () => {
      const reorderDto: ReorderCategoriesDto = {
        categoryIds: ['cat-2', 'cat-1', 'cat-3'],
      };

      mockCategoriesService.reorder.mockResolvedValue({
        message: 'Categories reordered successfully',
        updatedCount: 3,
      });

      const result = await controller.reorder(reorderDto);

      expect(result).toEqual({
        message: 'Categories reordered successfully',
        updatedCount: 3,
      });
      expect(service.reorder).toHaveBeenCalledWith(reorderDto.categoryIds);
    });
  });

  describe('delete', () => {
    it('should delete a category', async () => {
      mockCategoriesService.delete.mockResolvedValue(undefined);

      await controller.delete('cat-1');

      expect(service.delete).toHaveBeenCalledWith('cat-1');
    });
  });
});
