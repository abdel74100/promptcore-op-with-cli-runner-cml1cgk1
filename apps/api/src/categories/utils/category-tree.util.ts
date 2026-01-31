import { Category } from '@prisma/client';

export interface CategoryTree extends Omit<Category, 'parentId'> {
  children: CategoryTree[];
  level: number;
  path: string[];
  productCount?: number;
}

export class CategoryTreeUtil {
  /**
   * Build a tree structure from flat category array
   */
  static buildTree(
    categories: (Category & { _count?: { products?: number; children?: number } })[],
    parentId: string | null = null,
    level: number = 0,
    path: string[] = [],
  ): CategoryTree[] {
    return categories
      .filter((cat) => cat.parentId === parentId)
      .sort((a, b) => a.order - b.order)
      .map((category) => {
        const currentPath = [...path, category.id];
        const { _count, ...categoryData } = category;
        return {
          ...categoryData,
          level,
          path: currentPath,
          productCount: _count?.products,
          children: this.buildTree(categories, category.id, level + 1, currentPath),
        };
      });
  }

  /**
   * Flatten tree structure to array
   */
  static flattenTree(tree: CategoryTree[]): CategoryTree[] {
    const result: CategoryTree[] = [];
    
    const traverse = (nodes: CategoryTree[]) => {
      for (const node of nodes) {
        result.push(node);
        if (node.children && node.children.length > 0) {
          traverse(node.children);
        }
      }
    };
    
    traverse(tree);
    return result;
  }

  /**
   * Get all descendant categories
   */
  static getDescendants(
    parentId: string,
    categories: Category[],
  ): Category[] {
    const descendants: Category[] = [];
    
    const findChildren = (id: string) => {
      const children = categories.filter((cat) => cat.parentId === id);
      for (const child of children) {
        descendants.push(child);
        findChildren(child.id);
      }
    };
    
    findChildren(parentId);
    return descendants;
  }

  /**
   * Get all descendant category IDs (including the category itself)
   */
  static getDescendantIds(
    categories: Category[],
    parentId: string,
  ): string[] {
    const descendants = this.getDescendants(parentId, categories);
    return [parentId, ...descendants.map((cat) => cat.id)];
  }

  /**
   * Get all ancestor categories
   */
  static getAncestors(
    categoryId: string,
    categories: Category[],
  ): Category[] {
    const ancestors: Category[] = [];
    
    const findParent = (id: string) => {
      const category = categories.find((cat) => cat.id === id);
      if (category && category.parentId) {
        const parent = categories.find((cat) => cat.id === category.parentId);
        if (parent) {
          ancestors.push(parent);
          findParent(parent.id);
        }
      }
    };
    
    findParent(categoryId);
    return ancestors.reverse(); // Return in order from root to immediate parent
  }

  /**
   * Get breadcrumb path for a category
   */
  static getBreadcrumb(categories: Category[], categoryId: string): Category[] {
    const ancestors = this.getAncestors(categoryId, categories);
    const currentCategory = categories.find((cat) => cat.id === categoryId);
    
    if (currentCategory) {
      ancestors.push(currentCategory);
    }
    
    return ancestors;
  }

  /**
   * Get the depth/level of a category in the tree
   */
  static getCategoryLevel(categories: Category[], categoryId: string): number {
    return this.getAncestors(categoryId, categories).length;
  }

  /**
   * Check if a category is an ancestor of another category
   */
  static isAncestor(categories: Category[], ancestorId: string, categoryId: string): boolean {
    const ancestors = this.getAncestors(categoryId, categories);
    return ancestors.some((cat) => cat.id === ancestorId);
  }

  /**
   * Check if a category is a descendant of another category
   */
  static isDescendant(categories: Category[], descendantId: string, categoryId: string): boolean {
    const descendants = this.getDescendants(categoryId, categories);
    return descendants.some((cat) => cat.id === descendantId);
  }

  /**
   * Get sibling categories (same parent)
   */
  static getSiblings(categories: Category[], categoryId: string): Category[] {
    const category = categories.find((cat) => cat.id === categoryId);
    if (!category) return [];
    
    return categories
      .filter((cat) => cat.parentId === category.parentId && cat.id !== categoryId)
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Get root categories (no parent)
   */
  static getRootCategories(categories: Category[]): Category[] {
    return categories
      .filter((cat) => cat.parentId === null)
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Get leaf categories (no children)
   */
  static getLeafCategories(categories: Category[]): Category[] {
    const parentIds = new Set(categories.map((cat) => cat.parentId).filter(Boolean));
    return categories.filter((cat) => !parentIds.has(cat.id));
  }

  /**
   * Validate tree structure (no cycles, valid parent references)
   */
  static validateTree(categories: Category[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const categoryIds = new Set(categories.map((cat) => cat.id));
    
    // Check for invalid parent references
    for (const category of categories) {
      if (category.parentId && !categoryIds.has(category.parentId)) {
        errors.push(`Category ${category.id} has invalid parent ${category.parentId}`);
      }
    }
    
    // Check for cycles
    for (const category of categories) {
      const visited = new Set<string>();
      let current = category.id;
      
      while (current) {
        if (visited.has(current)) {
          errors.push(`Cycle detected involving category ${category.id}`);
          break;
        }
        visited.add(current);
        
        const cat = categories.find((c) => c.id === current);
        current = cat?.parentId || '';
      }
    }
    
    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Calculate the maximum depth of the category tree
   */
  static getMaxDepth(categories: Category[]): number {
    let maxDepth = 0;
    
    for (const category of categories) {
      const depth = this.getCategoryLevel(categories, category.id);
      if (depth > maxDepth) {
        maxDepth = depth;
      }
    }
    
    return maxDepth;
  }

  /**
   * Get categories at a specific level
   */
  static getCategoriesAtLevel(categories: Category[], level: number): Category[] {
    return categories.filter((cat) => this.getCategoryLevel(categories, cat.id) === level);
  }

  /**
   * Convert tree to flat list with indentation for display
   */
  static toFlatListWithIndentation(tree: CategoryTree[]): Array<{ category: CategoryTree; indent: string }> {
    const result: Array<{ category: CategoryTree; indent: string }> = [];
    
    const traverse = (nodes: CategoryTree[], level: number) => {
      for (const node of nodes) {
        result.push({
          category: node,
          indent: '  '.repeat(level),
        });
        if (node.children && node.children.length > 0) {
          traverse(node.children, level + 1);
        }
      }
    };
    
    traverse(tree, 0);
    return result;
  }

  /**
   * Search categories by name (includes ancestors for context)
   */
  static searchWithContext(
    categories: Category[],
    searchTerm: string,
  ): Array<{ category: Category; breadcrumb: Category[] }> {
    const lowerSearch = searchTerm.toLowerCase();
    const matches = categories.filter((cat) =>
      cat.name.toLowerCase().includes(lowerSearch) ||
      (cat.description && cat.description.toLowerCase().includes(lowerSearch)),
    );
    
    return matches.map((category) => ({
      category,
      breadcrumb: this.getBreadcrumb(categories, category.id),
    }));
  }

  /**
   * Get category statistics
   */
  static getStatistics(categories: Category[]): {
    total: number;
    active: number;
    inactive: number;
    rootCategories: number;
    leafCategories: number;
    maxDepth: number;
    avgChildrenPerCategory: number;
  } {
    const parentIds = categories.map((cat) => cat.parentId).filter(Boolean);
    const parentCounts = new Map<string, number>();
    
    for (const parentId of parentIds) {
      if (parentId) {
        parentCounts.set(parentId, (parentCounts.get(parentId) || 0) + 1);
      }
    }
    
    const categoriesWithChildren = Array.from(parentCounts.values()).length;
    const totalChildren = Array.from(parentCounts.values()).reduce((sum, count) => sum + count, 0);
    
    return {
      total: categories.length,
      active: categories.filter((cat) => cat.isActive).length,
      inactive: categories.filter((cat) => !cat.isActive).length,
      rootCategories: categories.filter((cat) => cat.parentId === null).length,
      leafCategories: this.getLeafCategories(categories).length,
      maxDepth: this.getMaxDepth(categories),
      avgChildrenPerCategory: categoriesWithChildren > 0 ? totalChildren / categoriesWithChildren : 0,
    };
  }

  /**
   * Reorder categories within same parent
   */
  static reorderCategories(
    categories: Category[],
    reorderMap: Map<string, number>,
  ): Category[] {
    return categories.map((cat) => {
      const newOrder = reorderMap.get(cat.id);
      if (newOrder !== undefined) {
        return { ...cat, order: newOrder };
      }
      return cat;
    });
  }

  /**
   * Get path from root to category as string array
   */
  static getPathNames(categories: Category[], categoryId: string): string[] {
    const breadcrumb = this.getBreadcrumb(categories, categoryId);
    return breadcrumb.map((cat) => cat.name);
  }

  /**
   * Get path from root to category as slug array
   */
  static getPathSlugs(categories: Category[], categoryId: string): string[] {
    const breadcrumb = this.getBreadcrumb(categories, categoryId);
    return breadcrumb.map((cat) => cat.slug);
  }

  /**
   * Find category by slug
   */
  static findBySlug(categories: Category[], slug: string): Category | undefined {
    return categories.find((cat) => cat.slug === slug);
  }

  /**
   * Get all categories that can be parents (excluding category and its descendants)
   */
  static getValidParents(categories: Category[], excludeCategoryId: string): Category[] {
    const excludeIds = new Set(this.getDescendantIds(categories, excludeCategoryId));
    return categories.filter((cat) => !excludeIds.has(cat.id));
  }
}
