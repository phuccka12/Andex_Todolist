import mongoose, { Schema, Document } from 'mongoose';

export interface IUserVocabProgressDocument extends Document {
  userId: mongoose.Types.ObjectId;
  vocabId: mongoose.Types.ObjectId;
  isSaved: boolean;
  srsLevel: number;
  nextReviewAt: Date;
  lastReviewedAt?: Date;
  reviewCount: number;
  correctCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserVocabProgressSchema = new Schema<IUserVocabProgressDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vocabId: { type: Schema.Types.ObjectId, ref: 'Vocab', required: true, index: true },
    isSaved: { type: Boolean, default: false },
    srsLevel: { type: Number, default: 0, min: 0, max: 5 },
    nextReviewAt: { type: Date, default: () => new Date() },
    lastReviewedAt: { type: Date, default: null },
    reviewCount: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

UserVocabProgressSchema.index({ userId: 1, vocabId: 1 }, { unique: true });

export const UserVocabProgressModel = mongoose.model<IUserVocabProgressDocument>(
  'UserVocabProgress',
  UserVocabProgressSchema
);

