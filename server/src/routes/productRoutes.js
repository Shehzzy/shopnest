import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listProducts, productMeta, getProduct, addReview, reviewSchema } from '../controllers/productController.js';

const router = Router();
router.get('/', listProducts);
router.get('/meta', productMeta);
router.get('/:slug', getProduct);
router.post('/:id/reviews', protect, validate(reviewSchema), addReview);
export default router;
