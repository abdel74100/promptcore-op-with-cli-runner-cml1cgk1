const fs = require('fs');
const path = require('path');

const schemaPath = path.join(__dirname, 'packages/database/prisma/schema.prisma');
const content = fs.readFileSync(schemaPath, 'utf8');

// Find Category model
const categoryStart = content.indexOf('model Category {');
const categoryEnd = content.indexOf('\n}', categoryStart) + 2;
const categoryModel = content.substring(categoryStart, categoryEnd);

// Find Product model
const productStart = content.indexOf('model Product {');
const productEnd = content.indexOf('\n}', productStart) + 2;
const productModel = content.substring(productStart, productEnd);

// Find ProductVariant model
const variantStart = content.indexOf('model ProductVariant {');
const variantEnd = content.indexOf('\n}', variantStart) + 2;
const variantModel = content.substring(variantStart, variantEnd);

// Find ProductStatus enum
const statusStart = content.indexOf('enum ProductStatus {');
const statusEnd = content.indexOf('\n}', statusStart) + 2;
const statusEnum = content.substring(statusStart, statusEnd);

console.log('=== PRODUCT STATUS ENUM ===');
console.log(statusEnum);
console.log('\n=== CATEGORY MODEL ===');
console.log(categoryModel);
console.log('\n=== PRODUCT MODEL ===');
console.log(productModel);
console.log('\n=== PRODUCT VARIANT MODEL ===');
console.log(variantModel);

// Check if models are complete
const hasProductImages = content.includes('model ProductImage');
const hasProductTag = content.includes('model ProductTag');
const hasReview = content.includes('model Review');

console.log('\n=== RELATED MODELS CHECK ===');
console.log('ProductImage:', hasProductImages);
console.log('ProductTag:', hasProductTag);
console.log('Review:', hasReview);
