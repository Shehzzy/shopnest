import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    description: { type: String, required: true, maxlength: 4000 },
    brand: { type: String, trim: true, default: '' },
    category: { type: String, required: true, trim: true, index: true },
    tags: [{ type: String, trim: true }],
    price: { type: Number, required: true, min: 0 },
    comparePrice: { type: Number, min: 0 }, // original price for "sale" display
    images: { type: [String], validate: [(v) => v.length > 0, 'Add at least one image'] },
    stock: { type: Number, required: true, min: 0, default: 0 },
    sold: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

productSchema.index({ category: 1, price: 1 });
productSchema.index({ active: 1, createdAt: -1 });

export const Product = mongoose.model('Product', productSchema);
