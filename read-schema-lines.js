const fs = require('fs');

const content = fs.readFileSync('packages/database/prisma/schema.prisma', 'utf-8');
const lines = content.split('\n');

// Extract Category model (lines 260-280)
console.log('=== CATEGORY MODEL ===');
console.log(lines.slice(259, 281).join('\n'));
console.log('\n');

// Extract Product model (lines 283-362)
console.log('=== PRODUCT MODEL ===');
console.log(lines.slice(282, 363).join('\n'));
console.log('\n');

// Extract ProductVariant model (lines 365-387)
console.log('=== PRODUCT VARIANT MODEL ===');
console.log(lines.slice(364, 388).join('\n'));
console.log('\n');

// Also show ProductStatus enum
const statusMatch = content.match(/enum ProductStatus[\s\S]*?^}/m);
if (statusMatch) {
  console.log('=== PRODUCT STATUS ENUM ===');
  console.log(statusMatch[0]);
}
