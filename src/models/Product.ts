import mongoose, { Schema, Document } from 'mongoose';

export interface ProductImage {
  id: string;
  url: string;
  filename: string;
  order: number;
}

export interface IProduct extends Document {
  name: string;
  description: string;
  price: number;
  category: 'polos' | 'accesorios';
  stock: number;
  images: ProductImage[];
  mainImageId?: string;
  createdAt: Date;
  updatedAt: Date;
  isAvailable: boolean;
}

const ProductImageSchema = new Schema<ProductImage>({
  id: { type: String, required: true },
  url: { type: String, required: true },
  filename: { type: String, required: true },
  order: { type: Number, required: true }
}, { _id: false });

const ProductSchema = new Schema<IProduct>({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, enum: ['polos', 'accesorios'], required: true },
  stock: { type: Number, required: true, min: 0, default: 0 },
  images: [ProductImageSchema],
  mainImageId: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt timestamp before saving
ProductSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Virtual property for availability status based on stock
// Requisitos: 2.2, 2.3, 7.5, 7.6
ProductSchema.virtual('isAvailable').get(function() {
  return this.stock > 0;
});

// Ensure virtuals are included in JSON output
ProductSchema.set('toJSON', { virtuals: true });
ProductSchema.set('toObject', { virtuals: true });

export default mongoose.model<IProduct>('Product', ProductSchema);
