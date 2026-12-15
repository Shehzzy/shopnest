import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createOrder, myOrders, getOrder, cancelMyOrder, createOrderSchema } from '../controllers/orderController.js';

const router = Router();
router.use(protect);
router.post('/', validate(createOrderSchema), createOrder);
router.get('/mine', myOrders);
router.get('/:id', getOrder);
router.patch('/:id/cancel', cancelMyOrder);
export default router;
