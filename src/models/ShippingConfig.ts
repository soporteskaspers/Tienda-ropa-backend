import mongoose, { Schema, Document } from 'mongoose';

export interface IShippingConfig extends Document {
  district: string;
  cost: number;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ShippingConfigSchema = new Schema<IShippingConfig>({
  district: { type: String, required: true, unique: true },
  cost: { type: Number, required: true, min: 0 },
  enabled: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

ShippingConfigSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.model<IShippingConfig>('ShippingConfig', ShippingConfigSchema);
