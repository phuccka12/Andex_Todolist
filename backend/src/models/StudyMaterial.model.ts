import mongoose, { Schema, Document } from 'mongoose';

export type MaterialSkill = 'writing' | 'vocab' | 'grammar' | 'listening' | 'reading' | 'general';
export type MaterialLevel = 'all' | 'foundation' | 'band_5_6' | 'band_65_plus';
export type MaterialFileType = 'pdf' | 'doc' | 'audio' | 'image' | 'link';
export type MaterialStorageMode = 'cloudinary' | 'local' | 'external';

export interface IStudyMaterialDocument extends Document {
  title: string;
  description: string;
  skill: MaterialSkill;
  level: MaterialLevel;
  fileType: MaterialFileType;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  fileUrl: string;
  cloudinaryPublicId?: string;
  storageMode: MaterialStorageMode;
  tags: string[];
  isPublished: boolean;
  downloadCount: number;
  uploadedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const StudyMaterialSchema = new Schema<IStudyMaterialDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: '', trim: true, maxlength: 1500 },
    skill: {
      type: String,
      enum: ['writing', 'vocab', 'grammar', 'listening', 'reading', 'general'],
      default: 'general',
      index: true,
    },
    level: {
      type: String,
      enum: ['all', 'foundation', 'band_5_6', 'band_65_plus'],
      default: 'all',
    },
    fileType: {
      type: String,
      enum: ['pdf', 'doc', 'audio', 'image', 'link'],
      default: 'pdf',
    },
    fileName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    fileSizeBytes: { type: Number, default: 0 },
    fileUrl: { type: String, required: true, trim: true },
    cloudinaryPublicId: { type: String, default: '' },
    storageMode: {
      type: String,
      enum: ['cloudinary', 'local', 'external'],
      default: 'local',
    },
    tags: [{ type: String, trim: true }],
    isPublished: { type: Boolean, default: true, index: true },
    downloadCount: { type: Number, default: 0 },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc: any, ret: Record<string, any>) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
      },
    },
  }
);

export const StudyMaterialModel = mongoose.model<IStudyMaterialDocument>(
  'StudyMaterial',
  StudyMaterialSchema
);

