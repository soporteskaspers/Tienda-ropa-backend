import mongoose, { Schema, Document } from 'mongoose';

export interface OrderItem {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
}

export interface IOrder extends Document {
  orderNumber: string;
  items: OrderItem[];
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingType: 'delivery' | 'pickup';
  district?: string;
  address?: string;
  subtotal: number;
  shippingCost: number;
  total: number;
  paymentProof?: string;
  status: 'pending' | 'payment_confirmed' | 'shipped' | 'completed';
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<OrderItem>({
  productId: { type: String, required: true },
  productName: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true }
}, { _id: false });

const OrderSchema = new Schema<IOrder>({
  orderNumber: { type: String, required: true, unique: true },
  items: [OrderItemSchema],
  customerName: { type: String, required: true },
  customerPhone: { type: String, required: true },
  customerEmail: { type: String, required: true },
  shippingType: { type: String, enum: ['delivery', 'pickup'], required: true },
  district: { type: String },
  address: { type: String },
  subtotal: { type: Number, required: true },
  shippingCost: { type: Number, required: true, default: 0 },
  total: { type: Number, required: true },
  paymentProof: { type: String },
  status: { 
    type: String, 
    enum: ['pending', 'payment_confirmed', 'shipped', 'completed'], 
    default: 'pending' 
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

OrderSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.model<IOrder>('Order', OrderSchema);
