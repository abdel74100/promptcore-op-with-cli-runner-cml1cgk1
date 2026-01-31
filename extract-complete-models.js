const fs = require('fs');

const content = fs.readFileSync('packages/database/prisma/schema.prisma', 'utf8');
const lines = content.split('\n');

// Extract lines 252-392 (ProductStatus enum through ProductVariant model)
const section = lines.slice(251, 392).join('\n');

console.log('=== CURRENT PRODUCT-RELATED MODELS ===\n');
console.log(section);
console.log('\n=== END OF SECTION ===');
