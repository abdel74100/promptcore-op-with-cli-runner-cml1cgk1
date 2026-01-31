# Cart Module

## Overview

The Cart Module provides comprehensive shopping cart functionality with multi-vendor support for the Orient Privé marketplace. It handles cart management, item operations, stock validation, and vendor grouping.

## Features

### Core Features
- ✅ Multi-vendor cart support with automatic vendor grouping
- ✅ Product and variant management
- ✅ Real-time stock validation
- ✅ Cart synchronization and validation
- ✅ Guest cart merging after login
- ✅ Vendor-specific cart operations
- ✅ Price calculation with discounts
- ✅ Comprehensive error handling

### Cart Operations
- Get cart with vendor grouping
- Get cart summary (quick stats)
- Add items to cart
- Update item quantities
- Remove items from cart
- Clear entire cart
- Clear vendor-specific items
- Validate cart before checkout
- Sync cart with latest product data
- Merge guest cart with user cart

## Architecture

### Database Structure
```prisma
model Cart {
  id          String     @id @default(cuid())
  userId      String     @unique
  sessionId   String?    @unique // For guest carts
  metadata    Json?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  user        User       @relation(...)
  items       CartItem[]
}

model CartItem {
  id          String          @id @default(cuid())
  cartId      String
  productId   String
  variantId   String?
  quantity    Int             @default(1)
  price       Float           // Price at time of adding
  metadata    Json?
  createdAt   DateTime        @default(now())
  updatedAt   DateTime        @updatedAt

  cart        Cart            @relation(...)
  product     Product         @relation(...)
  variant     ProductVariant? @relation(...)
}
```

### Service Structure
- **CartService**: Main service handling all cart operations
- **Private Methods**: Helper methods for calculations and grouping
- **Validation**: Stock and availability checks
- **Error Handling**: Comprehensive exception handling

## API Endpoints

### Get Cart
```http
GET /cart
Authorization: Bearer {token}
```

Returns cart items grouped by vendor with totals.

**Response:**
```json
{
  "vendors": [
    {
      "vendorId": "vendor123",
      "vendorName": "Artisan Shop",
      "vendorSlug": "artisan-shop",
      "vendorLogo": "https://...",
      "items": [
        {
          "id": "item123",
          "productId": "prod123",
          "productName": "Traditional Rug",
          "productSlug": "traditional-rug",
          "productImage": "https://...",
          "variantId": null,
          "variantName": null,
          "quantity": 2,
          "price": 150.00,
          "compareAtPrice": 200.00,
          "stock": 10,
          "isAvailable": true,
          "subtotal": 300.00,
          "discount": 100.00,
          "createdAt": "2024-01-15T10:00:00Z",
          "updatedAt": "2024-01-15T10:00:00Z"
        }
      ],
      "itemCount": 1,
      "subtotal": 300.00,
      "discount": 100.00,
      "total": 200.00
    }
  ],
  "totalItems": 1,
  "totalQuantity": 2,
  "subtotal": 300.00,
  "discount": 100.00,
  "total": 200.00,
  "updatedAt": "2024-01-15T10:00:00Z"
}
```

### Get Cart Summary
```http
GET /cart/summary
Authorization: Bearer {token}
```

Returns quick cart statistics.

**Response:**
```json
{
  "itemCount": 3,
  "totalQuantity": 5,
  "total": 450.00
}
```

### Add to Cart
```http
POST /cart/items
Authorization: Bearer {token}
Content-Type: application/json

{
  "productId": "prod123",
  "variantId": "var456",  // optional
  "quantity": 2
}
```

**Validations:**
- Product must exist and be active
- Vendor must be active
- Stock must be sufficient
- Variant must be available (if specified)

**Response:** Full cart response (same as GET /cart)

### Update Cart Item
```http
PUT /cart/items/:id
Authorization: Bearer {token}
Content-Type: application/json

{
  "quantity": 3
}
```

**Validations:**
- Cart item must belong to user
- Stock must be sufficient for new quantity

**Response:** Full cart response

### Remove from Cart
```http
DELETE /cart/items/:id
Authorization: Bearer {token}
```

**Response:** Full cart response

### Clear Cart
```http
DELETE /cart
Authorization: Bearer {token}
```

**Response:** 204 No Content

### Clear Vendor Cart
```http
DELETE /cart/vendors/:vendorId
Authorization: Bearer {token}
```

Removes all items from a specific vendor.

**Response:** Full cart response

### Validate Cart
```http
POST /cart/validate
Authorization: Bearer {token}
```

Validates cart items for checkout readiness.

**Response:**
```json
{
  "valid": true,
  "errors": [],
  "warnings": [
    "Item 'Traditional Rug' price has changed from $150.00 to $140.00"
  ]
}
```

**Validation Checks:**
- Product availability
- Vendor status
- Stock sufficiency
- Price changes
- Variant availability

### Sync Cart
```http
POST /cart/sync
Authorization: Bearer {token}
```

Synchronizes cart with latest product data, updating quantities and removing unavailable items.

**Response:** Full cart response

### Merge Guest Cart
```http
POST /cart/merge
Authorization: Bearer {token}
Content-Type: application/json

[
  {
    "productId": "prod123",
    "variantId": "var456",
    "quantity": 2
  },
  {
    "productId": "prod789",
    "quantity": 1
  }
]
```

Merges guest cart items into authenticated user's cart after login.

**Response:** Full cart response

## Data Transfer Objects (DTOs)

### AddToCartDto
```typescript
{
  productId: string;      // Required
  variantId?: string;     // Optional
  quantity: number;       // Min: 1
}
```

### UpdateCartItemDto
```typescript
{
  quantity: number;       // Min: 1
}
```

### CartItemResponseDto
```typescript
{
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage?: string;
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  variantId?: string;
  variantName?: string;
  quantity: number;
  price: number;
  compareAtPrice?: number;
  stock: number;
  isAvailable: boolean;
  subtotal: number;
  discount?: number;
  createdAt: Date;
  updatedAt: Date;
}
```

### VendorCartGroupDto
```typescript
{
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  vendorLogo?: string;
  items: CartItemResponseDto[];
  itemCount: number;
  subtotal: number;
  discount: number;
  total: number;
}
```

### CartResponseDto
```typescript
{
  vendors: VendorCartGroupDto[];
  totalItems: number;
  totalQuantity: number;
  subtotal: number;
  discount: number;
  total: number;
  updatedAt: Date;
}
```

### CartSummaryDto
```typescript
{
  itemCount: number;
  totalQuantity: number;
  total: number;
}
```

## Business Logic

### Multi-Vendor Grouping
Cart items are automatically grouped by vendor to:
- Facilitate multi-vendor checkout process
- Calculate vendor-specific totals
- Enable vendor-specific operations
- Prepare for separate order creation per vendor

### Price Calculation
```typescript
Subtotal = Sum(item.price × item.quantity)
Discount = Sum(item.discount)
Total = Subtotal - Discount
```

### Stock Validation
- Checks performed on add/update operations
- Real-time stock availability verification
- Prevents overselling
- Handles both product and variant stock

### Cart Synchronization
Sync operation:
1. Fetches latest product data
2. Updates prices (preserves snapshot prices in cart item)
3. Adjusts quantities if stock reduced
4. Removes unavailable items
5. Updates vendor availability status

## Error Handling

### Common Errors

**404 Not Found**
- Product not found
- Product variant not found
- Cart item not found

**400 Bad Request**
- Insufficient stock
- Product not available
- Vendor not active
- Invalid quantity
- Variant not available

**409 Conflict**
- Cart operation conflicts

### Error Response Format
```json
{
  "statusCode": 400,
  "message": "Only 5 items available in stock",
  "error": "Bad Request",
  "timestamp": "2024-01-15T10:00:00.000Z",
  "path": "/cart/items"
}
```

## Security

### Authentication
- All endpoints require JWT authentication
- Only CUSTOMER role can access cart operations
- Users can only access their own cart

### Authorization
- JwtAuthGuard: Verifies valid JWT token
- RolesGuard: Ensures CUSTOMER role
- User ID extracted from authenticated request

### Data Validation
- class-validator for DTO validation
- Minimum quantity: 1
- Required fields enforced
- Type validation for all inputs

## Usage Examples

### Frontend Integration

#### Add to Cart
```typescript
async function addToCart(productId: string, quantity: number, variantId?: string) {
  try {
    const response = await fetch('/cart/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ productId, variantId, quantity })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }
    
    const cart = await response.json();
    return cart;
  } catch (error) {
    console.error('Failed to add to cart:', error);
    throw error;
  }
}
```

#### Update Quantity
```typescript
async function updateQuantity(cartItemId: string, quantity: number) {
  const response = await fetch(`/cart/items/${cartItemId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ quantity })
  });
  
  return response.json();
}
```

#### Merge Guest Cart
```typescript
async function mergeGuestCart(guestItems: AddToCartDto[]) {
  const response = await fetch('/cart/merge', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(guestItems)
  });
  
  return response.json();
}
```

## Testing

### Unit Tests
Located in `cart.service.spec.ts`

Run tests:
```bash
npm run test:api -- cart.service
```

### E2E Tests
Located in `test/cart.e2e-spec.ts`

Run E2E tests:
```bash
npm run test:e2e:api -- cart
```

### Test Coverage
- ✅ Get cart operations
- ✅ Add to cart with validation
- ✅ Update cart items
- ✅ Remove items
- ✅ Clear operations
- ✅ Vendor grouping
- ✅ Stock validation
- ✅ Cart validation
- ✅ Cart synchronization
- ✅ Guest cart merging

## Performance Considerations

### Database Queries
- Efficient joins for cart items
- Indexed queries on userId and cartId
- Selective field loading with Prisma select
- Batch operations where possible

### Caching Strategies (Future)
- Cache cart summary for quick access
- Cache product availability status
- Invalidate on cart mutations

### Optimization Tips
- Use cart summary endpoint for header badge
- Implement optimistic updates in frontend
- Batch multiple add operations when possible
- Use pagination for large carts (if needed)

## Integration Points

### Products Module
- Validates product existence and status
- Fetches product data with variants
- Checks stock availability

### Vendors Module
- Validates vendor status
- Groups cart by vendor
- Fetches vendor information

### Orders Module
- Cart data used for order creation
- Validates cart before checkout
- Transfers cart items to orders

### Auth Module
- JWT authentication for all endpoints
- Role-based access control
- User identification

## Future Enhancements

### Planned Features
- [ ] Cart expiration for inactive carts
- [ ] Saved for later functionality
- [ ] Cart sharing (share cart via link)
- [ ] Bulk operations (add multiple items)
- [ ] Cart recommendations
- [ ] Price alerts for cart items
- [ ] Cart abandonment tracking
- [ ] Cart recovery emails

### Performance Improvements
- [ ] Redis caching for cart data
- [ ] Websocket updates for real-time stock
- [ ] Cart compression for large carts
- [ ] Background cart synchronization

## Troubleshooting

### Common Issues

**Cart items not appearing**
- Check user authentication
- Verify cart exists in database
- Check deletedAt fields on products

**Stock validation failing**
- Verify product stock in database
- Check variant stock if applicable
- Ensure product status is ACTIVE

**Vendor grouping incorrect**
- Verify product-vendor relationships
- Check vendor data in response
- Ensure joins are working correctly

### Debug Logging
Enable detailed logging:
```typescript
// In cart.service.ts
private readonly logger = new Logger(CartService.name);

// Logs are already in place for:
// - Add to cart operations
// - Update operations
// - Remove operations
// - Clear operations
```

## Support

For issues or questions:
1. Check this documentation
2. Review test files for examples
3. Check API logs for errors
4. Contact backend team

## Changelog

### Version 1.0.0 (Current)
- Initial implementation
- Multi-vendor cart support
- All core operations
- Comprehensive validation
- Guest cart merging
- Cart synchronization
