import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { StudyMaterialModel } from '../models/StudyMaterial.model';
import { optionalAuth } from '../middleware/auth.middleware';

export const materialsRouter = Router();

const MATERIALS_DIR = path.join(process.cwd(), 'uploads', 'materials');

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

// GET /api/materials - Public/student published materials library
materialsRouter.get('/', optionalAuth, async (req: Request, res: Response) => {
  try {
    const { skill, level, q } = req.query;
    const filter: Record<string, any> = { isPublished: true };
    if (skill && skill !== 'all') {
      filter.skill = String(skill);
    }
    if (level && level !== 'all') {
      filter.level = String(level);
    }
    if (q && String(q).trim()) {
      const escaped = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
        { tags: { $regex: escaped, $options: 'i' } },
      ];
    }

    const items = await StudyMaterialModel.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, items: items.map((i) => i.toJSON()) });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Lỗi tải tài liệu học tập.' });
  }
});

// GET /api/materials/file/:filename - Stream local uploaded study material safely
materialsRouter.get('/file/:filename', async (req: Request, res: Response) => {
  try {
    const safeName = path.basename(String(req.params.filename || ''));
    if (!safeName || safeName === '.' || safeName === '..') {
      return res.status(400).json({ success: false, message: 'Tên tệp không hợp lệ.' });
    }
    const fullPath = path.join(MATERIALS_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tệp tài liệu.' });
    }

    const ext = path.extname(safeName).toLowerCase();
    const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(safeName)}"`);
    fs.createReadStream(fullPath).pipe(res);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Không thể đọc tệp.' });
  }
});

// POST /api/materials/:id/download - Increment download counter
materialsRouter.post('/:id/download', async (req: Request, res: Response) => {
  try {
    const updated = await StudyMaterialModel.findByIdAndUpdate(
      req.params.id,
      { $inc: { downloadCount: 1 } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Tài liệu không tồn tại.' });
    }
    res.json({ success: true, downloadCount: updated.downloadCount });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

