const fs = require('fs');

const content = fs.readFileSync('packages/database/prisma/schema.prisma', 'utf8');
const lines = content.split('\n');

// Extract lines 252-390 (covering ProductStatus enum through ProductVariant model)
const section = lines.slice(251, 390).join('\n');
console.log(section);
