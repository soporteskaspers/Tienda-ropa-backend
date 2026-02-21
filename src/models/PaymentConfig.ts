import mongoose, { Schema, Document } from 'mongoose';

export interface IPaymentConfig extends Document {
  qrImageUrl: string;
  qrImageFilename: string;
  accountInfo?: string;
  whatsappNumber: string;
  storeAddress?: string;
  pickupEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentConfigSchema = new Schema<IPaymentConfig>({
  qrImageUrl: { type: String, required: true },
  qrImageFilename: { type: String, required: true },
  accountInfo: { type: String },
  whatsappNumber: { type: String, required: true },
  storeAddress: { type: String },
  pickupEnabled: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

PaymentConfigSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.model<IPaymentConfig>('PaymentConfig', PaymentConfigSchema);
