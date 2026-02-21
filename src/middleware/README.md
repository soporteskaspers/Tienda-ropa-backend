# Authentication Middleware

## Overview

The `authenticateToken` middleware verifies JWT tokens and protects administrative routes.

## Usage

### Protecting a Single Route

```typescript
import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { createProduct, updateProduct, deleteProduct } from '../controllers/productController';

const router = Router();

// Public route - no authentication required
router.get('/products', getProducts);

// Protected routes - authentication required
router.post('/products', authenticateToken, createProduct);
router.put('/products/:id', authenticateToken, updateProduct);
router.delete('/products/:id', authenticateToken, deleteProduct);

export default router;
```

### Protecting All Routes in a Router

```typescript
import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Apply middleware to all routes in this router
router.use(authenticateToken);

// All these routes are now protected
router.post('/carousel', addCarouselItem);
router.put('/carousel/reorder', reorderCarousel);
router.delete('/carousel/:id', deleteCarouselItem);

export default router;
```

## How It Works

1. **Extracts Token**: Reads the JWT from the `Authorization` header (format: `Bearer <token>`)
2. **Verifies Token**: Validates the token signature and expiration
3. **Attaches User**: Adds decoded user information to `req.user`
4. **Calls Next**: Proceeds to the next middleware/controller if valid

## Error Responses

### 401 - No Token
```json
{
  "success": false,
  "error": {
    "code": "NO_TOKEN",
    "message": "Access token is required"
  }
}
```

### 401 - Token Expired
```json
{
  "success": false,
  "error": {
    "code": "TOKEN_EXPIRED",
    "message": "Access token has expired"
  }
}
```

### 403 - Invalid Token
```json
{
  "success": false,
  "error": {
    "code": "INVALID_TOKEN",
    "message": "Invalid access token"
  }
}
```

## Accessing User Information

After the middleware runs successfully, user information is available in controllers:

```typescript
export const createProduct = async (req: Request, res: Response): Promise<void> => {
  // Access authenticated user information
  const user = (req as any).user;
  console.log('User ID:', user.userId);
  console.log('Username:', user.username);
  console.log('Role:', user.role);
  
  // Your controller logic here
};
```

## Requirements Validated

- **Requisito 4.5**: CUANDO un usuario no autenticado intenta acceder al Panel_Admin, EL Sistema DEBERÁ redirigirlo a la página de inicio de sesión
- **Propiedad 23**: Protección de rutas administrativas

## Testing

See `authMiddleware.test.ts` for comprehensive unit tests covering:
- Valid token authentication
- Missing token rejection
- Invalid token rejection
- Expired token rejection
- User information extraction
