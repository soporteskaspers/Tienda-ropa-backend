import mongoose, { Schema, Document } from 'mongoose';

export interface IYouTubeVideo extends Document {
  videoId: string;
  title: string;
  duration: number;
  thumbnailUrl: string;
  order: number;
  createdAt: Date;
}

const YouTubeVideoSchema = new Schema<IYouTubeVideo>({
  videoId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  duration: { type: Number, required: true },
  thumbnailUrl: { type: String, required: true },
  order: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<IYouTubeVideo>('YouTubeVideo', YouTubeVideoSchema);
