import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Category, Prisma } from '@prisma/client';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  QueryCategoriesDto,
  MoveCategoryDto,
  ReorderCategoriesDto,
} from './dto';
import { CategoryTreeUtil } from './utils/category-tree.util';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new category
   */
  async create(createCategoryDto: CreateCategoryDto): Promise<any> {
    const { name, slug, parentId, description, image, order, isActive, metadata } = createCategoryDto;

    const slugExists = await this.prisma.category.findUnique({
      where: { slug },
    });

    if (slugExists) {
      throw new ConflictException(`Category with slug "${slug}" already exists`);
    }

    if (parentId) {
      const parentCategory = await this.prisma.category.findUnique({
        where: { id: parentId },
      });

      if (!parentCategory) {
        throw new NotFoundException(`Parent category with ID ${parentId} not found`);
      }
    }

    const category = await this.prisma.category.create({
      data: {
        name,
        slug,
        description,
        image,
        parentId,
        order: order ?? 0,
        isActive: isActive ?? true,
        metadata: metadata || Prisma.JsonNull,
      },
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: {
            children: true,
            products: true,
          },
        },
      },
    });

    this.logger.log(`Category created: ${category.name} (${category.id})`);
    return category;
  }

  /**
   * Find all categories with pagination and filtering (Admin)
   */
  async findAll(query: QueryCategoriesDto): Promise<any> {
    const {
      page = 1,
      limit = 10,
      search,
      isActive,
      parentId,
      rootOnly = false,
      includeChildren = false,
      sortBy = 'order',
      sortOrder = 'asc',
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.CategoryWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    if (rootOnly) {
      where.parentId = null;
    } else if (parentId !== undefined) {
      where.parentId = parentId === 'null' ? null : parentId;
    }

    const [categories, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          parent: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          children: includeChildren ? {
            select: {
              id: true,
              name: true,
              slug: true,
              image: true,
              order: true,
              isActive: true,
              _count: {
                select: {
                  products: true,
                  children: true,
                },
              },
            },
            orderBy: { order: 'asc' },
          } : false,
          _count: {
            select: {
              children: true,
              products: true,
            },
          },
        },
      }),
      this.prisma.category.count({ where }),
    ]);

    return {
      data: categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find all public categories (only active)
   */
  async findAllPublic(query: QueryCategoriesDto): Promise<any> {
    const {
      page = 1,
      limit = 10,
      search,
      parentId,
      rootOnly = false,
      includeChildren = false,
      sortBy = 'order',
      sortOrder = 'asc',
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.CategoryWhereInput = {
      isActive: true,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (rootOnly) {
      where.parentId = null;
    } else if (parentId !== undefined) {
      where.parentId = parentId === 'null' ? null : parentId;
    }

    const [categories, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          parent: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          children: includeChildren ? {
            where: { isActive: true },
            select: {
              id: true,
              name: true,
              slug: true,
              image: true,
              order: true,
              _count: {
                select: {
                  products: true,
                  children: true,
                },
              },
            },
            orderBy: { order: 'asc' },
          } : false,
          _count: {
            select: {
              children: true,
              products: true,
            },
          },
        },
      }),
      this.prisma.category.count({ where }),
    ]);

    return {
      data: categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get category tree (hierarchical structure)
   */
  async getCategoryTree(onlyActive = true): Promise<any> {
    const where: Prisma.CategoryWhereInput = {};

    if (onlyActive) {
      where.isActive = true;
    }

    const allCategories = await this.prisma.category.findMany({
      where,
      orderBy: { order: 'asc' },
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    return CategoryTreeUtil.buildTree(allCategories as any);
  }

  /**
   * Get root categories (categories without parent)
   */
  async getRootCategories(onlyActive = true): Promise<any> {
    const where: Prisma.CategoryWhereInput = {
      parentId: null,
    };

    if (onlyActive) {
      where.isActive = true;
    }

    const categories = await this.prisma.category.findMany({
      where,
      orderBy: { order: 'asc' },
      include: {
        children: {
          where: onlyActive ? { isActive: true } : undefined,
          orderBy: { order: 'asc' },
          include: {
            _count: {
              select: {
                products: true,
                children: true,
              },
            },
          },
        },
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    return categories;
  }

  /**
   * Find category by ID with optional hierarchy info
   */
  async findById(id: string, includeHierarchy = false): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        parent: includeHierarchy ? {
          include: {
            parent: {
              include: {
                parent: true,
              },
            },
          },
        } : {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        children: includeHierarchy ? {
          orderBy: { order: 'asc' },
          include: {
            children: {
              orderBy: { order: 'asc' },
              include: {
                _count: {
                  select: {
                    products: true,
                    children: true,
                  },
                },
              },
            },
            _count: {
              select: {
                products: true,
                children: true,
              },
            },
          },
        } : {
          select: {
            id: true,
            name: true,
            slug: true,
            image: true,
            order: true,
          },
          orderBy: { order: 'asc' },
        },
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    return category;
  }

  /**
   * Find category by slug (public - only active)
   */
  async findBySlugPublic(slug: string): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        parent: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        children: {
          where: { isActive: true },
          orderBy: { order: 'asc' },
          include: {
            _count: {
              select: {
                products: true,
                children: true,
              },
            },
          },
        },
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    if (!category || !category.isActive) {
      throw new NotFoundException(`Category with slug "${slug}" not found`);
    }

    return category;
  }

  /**
   * Get category children
   */
  async getCategoryChildren(id: string, onlyActive = true): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    const where: Prisma.CategoryWhereInput = {
      parentId: id,
    };

    if (onlyActive) {
      where.isActive = true;
    }

    const children = await this.prisma.category.findMany({
      where,
      orderBy: { order: 'asc' },
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    return children;
  }

  /**
   * Get category ancestors (breadcrumb)
   */
  async getCategoryAncestors(id: string): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        parent: {
          include: {
            parent: {
              include: {
                parent: {
                  include: {
                    parent: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    const breadcrumb = [];
    let current: any = category;

    while (current) {
      breadcrumb.unshift({
        id: current.id,
        name: current.name,
        slug: current.slug,
      });
      current = current.parent;
    }

    return breadcrumb;
  }

  /**
   * Get all descendants of a category
   */
  async getCategoryDescendants(id: string): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    const allCategories = await this.prisma.category.findMany({
      orderBy: { order: 'asc' },
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    const descendantIds = CategoryTreeUtil.getDescendantIds(allCategories, id);
    return allCategories.filter(cat => descendantIds.includes(cat.id));
  }

  /**
   * Update category
   */
  async update(id: string, updateCategoryDto: UpdateCategoryDto): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    if (updateCategoryDto.slug && updateCategoryDto.slug !== category.slug) {
      const slugExists = await this.prisma.category.findUnique({
        where: { slug: updateCategoryDto.slug },
      });

      if (slugExists) {
        throw new ConflictException(`Category with slug "${updateCategoryDto.slug}" already exists`);
      }
    }

    if (updateCategoryDto.parentId !== undefined) {
      if (updateCategoryDto.parentId === id) {
        throw new BadRequestException('Category cannot be its own parent');
      }

      if (updateCategoryDto.parentId) {
        const parentCategory = await this.prisma.category.findUnique({
          where: { id: updateCategoryDto.parentId },
        });

        if (!parentCategory) {
          throw new NotFoundException(`Parent category with ID ${updateCategoryDto.parentId} not found`);
        }

        const allCategories = await this.prisma.category.findMany();
        const descendantIds = CategoryTreeUtil.getDescendantIds(allCategories, id);

        if (descendantIds.includes(updateCategoryDto.parentId)) {
          throw new BadRequestException('Cannot move category to one of its descendants');
        }
      }
    }

    const updatedCategory = await this.prisma.category.update({
      where: { id },
      data: {
        name: updateCategoryDto.name,
        slug: updateCategoryDto.slug,
        description: updateCategoryDto.description,
        image: updateCategoryDto.image,
        parentId: updateCategoryDto.parentId,
        order: updateCategoryDto.order,
        isActive: updateCategoryDto.isActive,
        metadata: updateCategoryDto.metadata !== undefined ? updateCategoryDto.metadata : undefined,
      },
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        children: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
          orderBy: { order: 'asc' },
        },
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    this.logger.log(`Category updated: ${updatedCategory.name} (${id})`);
    return updatedCategory;
  }

  /**
   * Update category status (activate/deactivate)
   */
  async updateStatus(id: string, isActive: boolean): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    const updatedCategory = await this.prisma.category.update({
      where: { id },
      data: { isActive },
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    this.logger.log(`Category ${isActive ? 'activated' : 'deactivated'}: ${category.name}`);
    return updatedCategory;
  }

  /**
   * Move category to a new parent
   */
  async moveCategory(id: string, newParentId: string | null): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    if (newParentId === id) {
      throw new BadRequestException('Category cannot be its own parent');
    }

    if (newParentId) {
      const parentCategory = await this.prisma.category.findUnique({
        where: { id: newParentId },
      });

      if (!parentCategory) {
        throw new NotFoundException(`Parent category with ID ${newParentId} not found`);
      }

      const allCategories = await this.prisma.category.findMany();
      const descendantIds = CategoryTreeUtil.getDescendantIds(allCategories, id);

      if (descendantIds.includes(newParentId)) {
        throw new BadRequestException('Cannot move category to one of its descendants');
      }
    }

    const updatedCategory = await this.prisma.category.update({
      where: { id },
      data: {
        parentId: newParentId,
      },
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        children: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
          orderBy: { order: 'asc' },
        },
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    this.logger.log(`Category moved: ${category.name} to parent ${newParentId || 'root'}`);
    return updatedCategory;
  }

  /**
   * Reorder multiple categories
   */
  async reorderCategories(categories: Array<{ id: string; order: number }>): Promise<any> {
    const categoryIds = categories.map(c => c.id);
    const existingCategories = await this.prisma.category.findMany({
      where: { id: { in: categoryIds } },
    });

    if (existingCategories.length !== categoryIds.length) {
      throw new NotFoundException('One or more categories not found');
    }

    await this.prisma.$transaction(
      categories.map(({ id, order }) =>
        this.prisma.category.update({
          where: { id },
          data: { order },
        })
      )
    );

    this.logger.log(`Reordered ${categories.length} categories`);
    return { message: 'Categories reordered successfully', count: categories.length };
  }

  /**
   * Delete category (only if no products or children)
   */
  async delete(id: string, force = false): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    if (!force) {
      if (category._count.products > 0) {
        throw new BadRequestException(
          `Cannot delete category with ${category._count.products} products. Remove products first or use force delete.`
        );
      }

      if (category._count.children > 0) {
        throw new BadRequestException(
          `Cannot delete category with ${category._count.children} subcategories. Remove subcategories first or use force delete.`
        );
      }
    }

    if (force && category._count.children > 0) {
      await this.prisma.category.updateMany({
        where: { parentId: id },
        data: { parentId: category.parentId },
      });
    }

    await this.prisma.category.delete({
      where: { id },
    });

    this.logger.log(`Category deleted: ${category.name} (${id})`);
    return { message: 'Category deleted successfully', id };
  }

  /**
   * Get product count for a category (including descendants)
   */
  async getProductCount(id: string): Promise<any> {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    const allCategories = await this.prisma.category.findMany();
    const descendantIds = CategoryTreeUtil.getDescendantIds(allCategories, id);

    const totalProducts = await this.prisma.product.count({
      where: {
        categoryId: {
          in: [id, ...descendantIds],
        },
      },
    });

    const activeProducts = await this.prisma.product.count({
      where: {
        categoryId: {
          in: [id, ...descendantIds],
        },
        status: 'ACTIVE',
      },
    });

    return {
      categoryId: id,
      categoryName: category.name,
      directProducts: category._count.products,
      totalProducts,
      activeProducts,
      descendantCategories: descendantIds.length,
    };
  }

  /**
   * Check if slug is available
   */
  async isSlugAvailable(slug: string, excludeId?: string): Promise<boolean> {
    const where: Prisma.CategoryWhereInput = { slug };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    const category = await this.prisma.category.findFirst({
      where,
    });

    return !category;
  }
}
