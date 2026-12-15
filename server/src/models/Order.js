import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true }, // snapshot, so old orders stay accurate
    slug: String,
    image: String,
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [itemSchema], validate: [(v) => v.length > 0, 'Order has no items'] },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: String,
    },
    paymentMethod: { type: String, enum: ['cod'], default: 'cod' },
    isPaid: { type: Boolean, default: false },
    itemsTotal: { type: Number, required: true },
    shippingFee: { type: Number, required: true },
    total: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'], default: 'pending', index: true },
    statusHistory: [{ status: String, at: { type: Date, default: Date.now }, by: String, _id: false }],
    notes: { type: String, maxlength: 500 },
  },
  { timestamps: true },
);

export const Order = mongoose.model('Order', orderSchema);
