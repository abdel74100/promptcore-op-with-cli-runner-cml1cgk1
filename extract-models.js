const fs = require('fs');

const content = fs.readFileSync('packages/database/prisma/schema.prisma', 'utf-8');

// Find Category model
const categoryMatch = content.match(/model Category \{[\s\S]*?\n\}/);
if (categoryMatch) {
  console.log('=== CATEGORY MODEL ===');
  console.log(categoryMatch[0]);
  console.log('\n');
}

// Find Product model
const productMatch = content.match(/model Product \{[\s\S]*?\n\}/);
if (productMatch) {
  console.log('=== PRODUCT MODEL ===');
  console.log(productMatch[0]);
  console.log('\n');
}

// Find ProductVariant model
const variantMatch = content.match(/model ProductVariant \{[\s\S]*?\n\}/);
if (variantMatch) {
  console.log('=== PRODUCT VARIANT MODEL ===');
  console.log(variantMatch[0]);
  console.log('\n');
}
