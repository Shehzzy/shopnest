import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { stats } from '../controllers/adminController.js';
import { adminListProducts, createProduct, updateProduct, deleteProduct, productSchema } from '../controllers/productController.js';
import { adminListOrders, updateOrderStatus, statusSchema } from '../controllers/orderController.js';

const router = Router();
router.use(protect, authorize('admin'));

router.get('/stats', stats);
router.get('/products', adminListProducts);
router.post('/products', validate(productSchema), createProduct);
router.put('/products/:id', validate(productSchema), updateProduct);
router.delete('/products/:id', deleteProduct);
router.get('/orders', adminListOrders);
router.patch('/orders/:id/status', validate(statusSchema), updateOrderStatus);

export default router;
