import mongoose, { Schema, Document } from 'mongoose';

export interface ICarouselItem extends Document {
  type: 'image' | 'video';
  url: string;
  filename: string;
  alt?: string;
  order: number;
  createdAt: Date;
}

const CarouselItemSchema = new Schema<ICarouselItem>({
  type: { type: String, enum: ['image', 'video'], required: true },
  url: { type: String, required: true },
  filename: { type: String, required: true },
  alt: { type: String },
  order: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<ICarouselItem>('CarouselItem', CarouselItemSchema);
