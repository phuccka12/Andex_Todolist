import { Router, Response } from 'express';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth.middleware';
import { UserModel } from '../models/User.model';
import { TaskModel } from '../models/Task.model';
import { VocabModel } from '../models/Vocab.model';
import { UserVocabProgressModel } from '../models/UserVocabProgress.model';
import { WritingAttemptModel } from '../models/WritingAttempt.model';
import { JournalModel } from '../models/Journal.model';
import { ReminderSettingModel } from '../models/ReminderSetting.model';
import { EmailLogModel } from '../models/EmailLog.model';
import { StudyMaterialModel, MaterialFileType } from '../models/StudyMaterial.model';
import { vocabService, classifyTopicByKeywords } from '../services/vocab.service';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';
import { emailService } from '../services/email.service';

export const adminRouter = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'cbp_atelier_jwt_secret_super_secure_key_2026';
const MATERIALS_DIR = path.join(process.cwd(), 'uploads', 'materials');

const isConfiguredAdminEmail = (email?: string): boolean => {
  const raw = process.env.ADMIN_EMAIL || '';
  if (!raw.trim() || !email) return false;
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.trim().toLowerCase());
};

const inferMaterialFileType = (fileName: string, mimeType: string): MaterialFileType => {
  const ext = path.extname(fileName || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase();
  if (ext === '.pdf' || mime.includes('pdf')) return 'pdf';
  if (['.mp3', '.wav', '.m4a', '.ogg'].includes(ext) || mime.startsWith('audio/')) return 'audio';
  if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext) || mime.startsWith('image/')) return 'image';
  return 'doc';
};

// GET /api/admin/status - Check whether current user is Admin or can claim initial Admin
adminRouter.get('/status', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const dbUser = await UserModel.findById(req.user?.id).select('role email name').lean();
    if (!dbUser) {
      return res.status(404).json({ success: false, message: 'Tài khoản không tồn tại.' });
    }
    const adminCount = await UserModel.countDocuments({ role: 'admin' });
    const canClaimInitialAdmin =
      dbUser.role !== 'admin' && (adminCount === 0 || isConfiguredAdminEmail(dbUser.email));

    res.json({
      success: true,
      isAdmin: dbUser.role === 'admin',
      canClaimInitialAdmin,
      adminCount,
      user: { id: dbUser._id.toString(), email: dbUser.email, name: dbUser.name, role: dbUser.role },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/claim-initial-admin - One-time bootstrap ONLY when DB has 0 admins (or ADMIN_EMAIL matches)
adminRouter.post('/claim-initial-admin', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await UserModel.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    const adminCount = await UserModel.countDocuments({ role: 'admin' });
    const allowed = user.role === 'admin' || adminCount === 0 || isConfiguredAdminEmail(user.email);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Hệ thống đã có Quản trị viên. Hãy nhờ Admin hiện tại cấp quyền cho bạn.',
      });
    }

    user.role = 'admin';
    await user.save();

    const token = jwt.sign(
      { id: user._id.toString(), email: user.email, role: 'admin' },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      message: 'Đã kích hoạt quyền Quản trị viên thành công!',
      token,
      user: user.toJSON(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// All routes below require Admin role in MongoDB
adminRouter.use(requireAuth, requireAdmin);

// GET /api/admin/overview - Comprehensive system & learning KPIs
adminRouter.get('/overview', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    const todayStr = now.toISOString().split('T')[0];

    const [
      totalUsers,
      newUsers7d,
      totalTasks,
      doneTasks,
      scheduledToday,
      tasksByColumnAgg,
      totalVocab,
      sharedVocabCount,
      masteredPersonalVocab,
      masteredSharedProgress,
      guestVocab,
      dueVocab,
      vocabSummaryAgg,
      sharedProgressAgg,
      vocabTopicsAgg,
      totalWriting,
      writingAgg,
      writingBandDistAgg,
      totalMaterials,
      publishedMaterials,
      materialDownloadAgg,
      activeReminders,
      users7dAgg,
      tasksDone7dAgg,
      vocab7dAgg,
      writing7dAgg,
      topUsersRaw,
    ] = await Promise.all([
      UserModel.countDocuments(),
      UserModel.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      TaskModel.countDocuments(),
      TaskModel.countDocuments({ column: 'done' }),
      TaskModel.countDocuments({ scheduled_date: todayStr }),
      TaskModel.aggregate([{ $group: { _id: '$column', count: { $sum: 1 } } }]),
      VocabModel.countDocuments(),
      VocabModel.countDocuments({ isShared: true }),
      VocabModel.countDocuments({ isShared: { $ne: true }, srsLevel: { $gte: 4 } }),
      UserVocabProgressModel.countDocuments({ srsLevel: { $gte: 4 } }),
      VocabModel.countDocuments({
        isShared: { $ne: true },
        $or: [{ userId: null }, { userId: { $exists: false } }],
      }),
      VocabModel.countDocuments({ nextReviewAt: { $lte: now } }),
      VocabModel.aggregate([
        { $match: { isShared: { $ne: true } } },
        {
          $group: {
            _id: null,
            totalReviews: { $sum: '$reviewCount' },
            totalCorrect: { $sum: '$correctCount' },
            lv0: { $sum: { $cond: [{ $eq: ['$srsLevel', 0] }, 1, 0] } },
            lv1_2: {
              $sum: { $cond: [{ $and: [{ $gte: ['$srsLevel', 1] }, { $lte: ['$srsLevel', 2] }] }, 1, 0] },
            },
            lv3: { $sum: { $cond: [{ $eq: ['$srsLevel', 3] }, 1, 0] } },
            lv4_5: { $sum: { $cond: [{ $gte: ['$srsLevel', 4] }, 1, 0] } },
          },
        },
      ]),
      UserVocabProgressModel.aggregate([
        {
          $group: {
            _id: null,
            totalReviews: { $sum: '$reviewCount' },
            totalCorrect: { $sum: '$correctCount' },
            lv1_2: {
              $sum: { $cond: [{ $and: [{ $gte: ['$srsLevel', 1] }, { $lte: ['$srsLevel', 2] }] }, 1, 0] },
            },
            lv3: { $sum: { $cond: [{ $eq: ['$srsLevel', 3] }, 1, 0] } },
            lv4_5: { $sum: { $cond: [{ $gte: ['$srsLevel', 4] }, 1, 0] } },
          },
        },
      ]),
      VocabModel.aggregate([
        {
          $group: {
            _id: { $ifNull: ['$topic', 'Chung'] },
            count: { $sum: 1 },
            sharedCount: { $sum: { $cond: ['$isShared', 1, 0] } },
            mastered: { $sum: { $cond: [{ $gte: ['$srsLevel', 4] }, 1, 0] } },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 12 },
      ]),
      WritingAttemptModel.countDocuments(),
      WritingAttemptModel.aggregate([
        {
          $group: {
            _id: null,
            avgOverall: { $avg: '$scores.overall' },
            avgTA: { $avg: '$scores.taskAchievement' },
            avgCC: { $avg: '$scores.coherenceCohesion' },
            avgLR: { $avg: '$scores.lexicalResource' },
            avgGRA: { $avg: '$scores.grammaticalRange' },
            avgWords: { $avg: '$localDiagnostics.wordCount' },
            task1Count: { $sum: { $cond: [{ $eq: ['$taskType', 'task1'] }, 1, 0] } },
            task2Count: { $sum: { $cond: [{ $eq: ['$taskType', 'task2'] }, 1, 0] } },
          },
        },
      ]),
      WritingAttemptModel.aggregate([
        {
          $group: {
            _id: null,
            below55: { $sum: { $cond: [{ $lt: ['$scores.overall', 5.5] }, 1, 0] } },
            band55_60: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ['$scores.overall', 5.5] }, { $lte: ['$scores.overall', 6.0] }] },
                  1,
                  0,
                ],
              },
            },
            band65_70: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ['$scores.overall', 6.5] }, { $lte: ['$scores.overall', 7.0] }] },
                  1,
                  0,
                ],
              },
            },
            band75Plus: { $sum: { $cond: [{ $gte: ['$scores.overall', 7.5] }, 1, 0] } },
          },
        },
      ]),
      StudyMaterialModel.countDocuments(),
      StudyMaterialModel.countDocuments({ isPublished: true }),
      StudyMaterialModel.aggregate([{ $group: { _id: null, totalDownloads: { $sum: '$downloadCount' } } }]),
      ReminderSettingModel.countDocuments({ $or: [{ autoUpcomingReminder: true }, { autoMorningBriefing: true }] }),
      UserModel.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      ]),
      TaskModel.aggregate([
        { $match: { column: 'done', updatedAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$updatedAt' } }, count: { $sum: 1 } } },
      ]),
      VocabModel.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      ]),
      WritingAttemptModel.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      ]),
      UserModel.find().select('name email streak avatar').sort({ streak: -1 }).limit(15).lean(),
    ]);

    const wStats = writingAgg[0] || {};
    const wBands = writingBandDistAgg[0] || {};
    const vStats = vocabSummaryAgg[0] || {};
    const spStats = sharedProgressAgg[0] || {};
    const dStats = materialDownloadAgg[0] || {};

    const totalReviews = Number(vStats.totalReviews || 0) + Number(spStats.totalReviews || 0);
    const totalCorrect = Number(vStats.totalCorrect || 0) + Number(spStats.totalCorrect || 0);
    const masteredVocab = masteredPersonalVocab + masteredSharedProgress;
    const personalVocabCount = Math.max(0, totalVocab - sharedVocabCount);
    const lv1_2 = Number(vStats.lv1_2 || 0) + Number(spStats.lv1_2 || 0);
    const lv3 = Number(vStats.lv3 || 0) + Number(spStats.lv3 || 0);
    const lv4_5 = Number(vStats.lv4_5 || 0) + Number(spStats.lv4_5 || 0);
    const unstartedCount = Math.max(0, totalVocab - lv1_2 - lv3 - lv4_5);

    const colMap = new Map(tasksByColumnAgg.map((c: any) => [String(c._id), Number(c.count || 0)]));
    const toDateMap = (arr: any[]) => new Map(arr.map((x: any) => [String(x._id), Number(x.count || 0)]));
    const uMap = toDateMap(users7dAgg);
    const tMap = toDateMap(tasksDone7dAgg);
    const vMap = toDateMap(vocab7dAgg);
    const wMap = toDateMap(writing7dAgg);

    const activity7d = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sevenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split('T')[0];
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      return {
        date: key,
        label: `${dd}/${mm}`,
        users: uMap.get(key) || 0,
        tasksDone: tMap.get(key) || 0,
        vocabAdded: vMap.get(key) || 0,
        writingCount: wMap.get(key) || 0,
      };
    });

    const topIds = topUsersRaw.map((u: any) => u._id);
    const [topUserVocab, topUserWriting, topUserTasks] = await Promise.all([
      VocabModel.aggregate([
        { $match: { userId: { $in: topIds } } },
        {
          $group: {
            _id: '$userId',
            total: { $sum: 1 },
            mastered: { $sum: { $cond: [{ $gte: ['$srsLevel', 4] }, 1, 0] } },
          },
        },
      ]),
      WritingAttemptModel.aggregate([
        { $match: { userId: { $in: topIds } } },
        { $group: { _id: '$userId', total: { $sum: 1 }, avgBand: { $avg: '$scores.overall' } } },
      ]),
      TaskModel.aggregate([
        { $match: { userId: { $in: topIds }, column: 'done' } },
        { $group: { _id: '$userId', done: { $sum: 1 } } },
      ]),
    ]);
    const uvMap = new Map(topUserVocab.map((x: any) => [String(x._id), x]));
    const uwMap = new Map(topUserWriting.map((x: any) => [String(x._id), x]));
    const utMap = new Map(topUserTasks.map((x: any) => [String(x._id), x]));

    const topLearners = topUsersRaw
      .map((u: any) => {
        const uid = u._id.toString();
        const uv = uvMap.get(uid);
        const uw = uwMap.get(uid);
        const ut = utMap.get(uid);
        const score = (uv?.mastered || 0) * 3 + (ut?.done || 0) * 2 + (uw?.total || 0) * 5 + (u.streak || 0);
        return {
          id: uid,
          name: u.name,
          email: u.email,
          streak: u.streak || 0,
          vocabTotal: uv?.total || 0,
          vocabMastered: uv?.mastered || 0,
          writingCount: uw?.total || 0,
          avgBand: uw?.avgBand ? Number(uw.avgBand.toFixed(1)) : 0,
          tasksDone: ut?.done || 0,
          score,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    res.json({
      success: true,
      overview: {
        users: { total: totalUsers, new7d: newUsers7d },
        tasks: {
          total: totalTasks,
          done: doneTasks,
          scheduledToday,
          completionRate: totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0,
          byColumn: {
            draft: colMap.get('draft') || 0,
            in_progress: colMap.get('in_progress') || 0,
            editing: colMap.get('editing') || 0,
            done: colMap.get('done') || 0,
          },
        },
        vocab: {
          total: totalVocab,
          sharedCount: sharedVocabCount,
          personalCount: personalVocabCount,
          mastered: masteredVocab,
          guestCount: guestVocab,
          userCount: Math.max(0, personalVocabCount - guestVocab),
          dueCount: dueVocab,
          totalReviews,
          accuracyRate: totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : 0,
          masteryRate: totalVocab > 0 ? Math.round((masteredVocab / totalVocab) * 100) : 0,
          funnel: {
            unstarted: unstartedCount,
            learning: lv1_2,
            familiar: lv3,
            mastered: lv4_5,
          },
          topTopics: vocabTopicsAgg.map((t: any) => ({
            topic: String(t._id || 'Chung'),
            count: Number(t.count || 0),
            sharedCount: Number(t.sharedCount || 0),
            mastered: Number(t.mastered || 0),
          })),
        },
        writing: {
          total: totalWriting,
          avgOverall: Number((wStats.avgOverall || 0).toFixed(1)),
          avgWordCount: Math.round(wStats.avgWords || 0),
          task1Count: Number(wStats.task1Count || 0),
          task2Count: Number(wStats.task2Count || 0),
          avgCriteria: {
            taskAchievement: Number((wStats.avgTA || 0).toFixed(1)),
            coherenceCohesion: Number((wStats.avgCC || 0).toFixed(1)),
            lexicalResource: Number((wStats.avgLR || 0).toFixed(1)),
            grammaticalRange: Number((wStats.avgGRA || 0).toFixed(1)),
          },
          bandDistribution: {
            below55: Number(wBands.below55 || 0),
            band55_60: Number(wBands.band55_60 || 0),
            band65_70: Number(wBands.band65_70 || 0),
            band75Plus: Number(wBands.band75Plus || 0),
          },
        },
        materials: {
          total: totalMaterials,
          published: publishedMaterials,
          totalDownloads: Number(dStats.totalDownloads || 0),
        },
        reminders: {
          activeConfigs: activeReminders,
        },
        activity7d,
        topLearners,
        services: {
          mongo: mongoose.connection.readyState === 1,
          smtp: emailService.isRealSmtpConfigured(),
          cloudinary: isCloudinaryConfigured(),
          gemini: Boolean(process.env.GEMINI_API_KEY),
        },
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/users - List users with per-user learning stats
adminRouter.get('/users', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const q = String(req.query.q || '').trim();
    const roleFilter = String(req.query.filter || 'all');
    const filter: Record<string, any> = {};
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
      ];
    }
    if (roleFilter === 'admin') filter.role = 'admin';
    else if (roleFilter === 'user') filter.role = 'user';
    else if (roleFilter === 'blocked') filter.isBlocked = true;

    const users = await UserModel.find(filter).select('-password').sort({ createdAt: -1 }).limit(150).lean();
    const userIds = users.map((u: any) => u._id);

    const [taskCounts, vocabCounts, sharedProgressCounts, writingStats, reminderConfigs] = await Promise.all([
      TaskModel.aggregate([
        { $match: { userId: { $in: userIds } } },
        {
          $group: {
            _id: '$userId',
            total: { $sum: 1 },
            done: { $sum: { $cond: [{ $eq: ['$column', 'done'] }, 1, 0] } },
          },
        },
      ]),
      VocabModel.aggregate([
        { $match: { userId: { $in: userIds }, isShared: { $ne: true } } },
        {
          $group: {
            _id: '$userId',
            total: { $sum: 1 },
            mastered: { $sum: { $cond: [{ $gte: ['$srsLevel', 4] }, 1, 0] } },
          },
        },
      ]),
      UserVocabProgressModel.aggregate([
        { $match: { userId: { $in: userIds } } },
        {
          $group: {
            _id: '$userId',
            reviewed: { $sum: 1 },
            mastered: { $sum: { $cond: [{ $gte: ['$srsLevel', 4] }, 1, 0] } },
          },
        },
      ]),
      WritingAttemptModel.aggregate([
        { $match: { userId: { $in: userIds } } },
        {
          $group: {
            _id: '$userId',
            total: { $sum: 1 },
            avgBand: { $avg: '$scores.overall' },
          },
        },
      ]),
      ReminderSettingModel.find({ userId: { $in: userIds } }).select('userId targetEmail autoUpcomingReminder autoMorningBriefing').lean(),
    ]);

    const taskMap = new Map(taskCounts.map((x: any) => [String(x._id), x]));
    const vocabMap = new Map(vocabCounts.map((x: any) => [String(x._id), x]));
    const spMap = new Map(sharedProgressCounts.map((x: any) => [String(x._id), x]));
    const writingMap = new Map(writingStats.map((x: any) => [String(x._id), x]));
    const reminderMap = new Map(reminderConfigs.map((x: any) => [String(x.userId), x]));

    const enriched = users.map((u: any) => {
      const id = u._id.toString();
      const t = taskMap.get(id);
      const v = vocabMap.get(id);
      const sp = spMap.get(id);
      const w = writingMap.get(id);
      const r = reminderMap.get(id);
      return {
        id,
        name: u.name,
        email: u.email,
        title: u.title || 'Gencoore Member',
        role: u.role || 'user',
        isBlocked: Boolean(u.isBlocked),
        blockedReason: u.blockedReason || '',
        avatar: u.avatar || '',
        streak: u.streak || 0,
        createdAt: u.createdAt,
        stats: {
          tasksTotal: t?.total || 0,
          tasksDone: t?.done || 0,
          vocabTotal: (v?.total || 0) + (sp?.reviewed || 0),
          vocabMastered: (v?.mastered || 0) + (sp?.mastered || 0),
          writingTotal: w?.total || 0,
          avgBand: w?.avgBand ? Number(w.avgBand.toFixed(1)) : 0,
          reminderEnabled: Boolean(r?.autoUpcomingReminder || r?.autoMorningBriefing),
          reminderEmail: r?.targetEmail || u.email,
        },
      };
    });

    res.json({ success: true, users: enriched });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/users - Admin creates a new learner or admin account
adminRouter.post('/users', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, email, password, role = 'user', sendWelcomeEmail = false } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!cleanName || !cleanEmail || !rawPassword) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập đủ Họ tên, Email và Mật khẩu.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Định dạng Email không hợp lệ.' });
    }
    if (rawPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Mật khẩu tối thiểu 6 ký tự.' });
    }

    const exists = await UserModel.findOne({ email: cleanEmail }).lean();
    if (exists) {
      return res.status(409).json({ success: false, message: `Email "${cleanEmail}" đã tồn tại trên hệ thống.` });
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);
    const created = await UserModel.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role: role === 'admin' ? 'admin' : 'user',
    });

    await emailService.ensureDefaultReminderForUser(created._id.toString(), created.email).catch(() => {});

    let mailStatus = '';
    if (sendWelcomeEmail) {
      const mailRes = await emailService.sendAdminDirectEmail({
        to: cleanEmail,
        recipientName: cleanName,
        subject: '[Gencoore] Tài khoản học tập của bạn đã được tạo',
        bodyText: `Quản trị viên đã tạo tài khoản học tập cho bạn trên Gencoore:\n• Email đăng nhập: ${cleanEmail}\n• Mật khẩu ban đầu: ${rawPassword}\n\nBạn nên đổi mật khẩu sau khi đăng nhập lần đầu nhé!`,
      });
      mailStatus = mailRes.isRealEmailSent ? ' (Đã gửi mail thông báo)' : ' (Chưa gắn SMTP nên chỉ tạo tài khoản)';
    }

    res.status(201).json({
      success: true,
      message: `Đã tạo tài khoản ${cleanEmail} thành công${mailStatus}.`,
      user: {
        ...created.toJSON(),
        stats: {
          tasksTotal: 0,
          tasksDone: 0,
          vocabTotal: 0,
          vocabMastered: 0,
          writingTotal: 0,
          avgBand: 0,
          reminderEnabled: true,
          reminderEmail: created.email,
        },
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/admin/users/:id - Edit user's Name, Email (Gmail), Role, Title, or Streak
adminRouter.patch('/users/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, email, role, title, streak, syncReminderEmail = true } = req.body || {};
    const target = await UserModel.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    if (role !== undefined) {
      if (role !== 'user' && role !== 'admin') {
        return res.status(400).json({ success: false, message: 'Vai trò phải là user hoặc admin.' });
      }
      if (req.params.id === req.user?.id && role !== 'admin') {
        return res.status(400).json({ success: false, message: 'Không thể tự hạ quyền Admin của chính mình.' });
      }
      target.role = role;
    }

    if (name !== undefined && String(name).trim()) {
      target.name = String(name).trim();
    }

    if (email !== undefined) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ success: false, message: 'Định dạng Email / Gmail không hợp lệ.' });
      }
      if (cleanEmail !== target.email) {
        const dup = await UserModel.findOne({ email: cleanEmail, _id: { $ne: target._id } }).lean();
        if (dup) {
          return res.status(409).json({ success: false, message: `Email "${cleanEmail}" đang thuộc tài khoản khác.` });
        }
        target.email = cleanEmail;
        if (syncReminderEmail) {
          await ReminderSettingModel.updateOne(
            { userId: target._id },
            { $set: { targetEmail: cleanEmail } }
          ).catch(() => {});
        }
      }
    }

    if (title !== undefined) target.title = String(title).trim();
    if (streak !== undefined && Number.isFinite(Number(streak))) {
      target.streak = Math.max(0, Math.round(Number(streak)));
    }

    await target.save();
    res.json({ success: true, message: 'Đã cập nhật thông tin tài khoản.', user: target.toJSON() });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/admin/users/:id/password - Admin resets user's password (with optional Gmail notification)
adminRouter.patch('/users/:id/password', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { newPassword, notifyByEmail = false } = req.body || {};
    const rawPass = String(newPassword || '');
    if (rawPass.length < 6) {
      return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
    }

    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    user.password = await bcrypt.hash(rawPass, 10);
    user.resetPasswordCode = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    let mailNote = '';
    if (notifyByEmail && user.email) {
      const mailRes = await emailService.sendAdminDirectEmail({
        to: user.email,
        recipientName: user.name,
        subject: '[Gencoore] Quản trị viên đã đặt lại mật khẩu cho bạn',
        bodyText: `Mật khẩu tài khoản ${user.email} vừa được Quản trị viên đặt lại.\nMật khẩu mới của bạn: ${rawPass}\n\nVui lòng đăng nhập và đổi lại mật khẩu cá nhân để đảm bảo an toàn.`,
      });
      mailNote = mailRes.isRealEmailSent ? ' & đã gửi mail thông báo' : ' (chưa bật SMTP gửi mail)';
    }

    res.json({
      success: true,
      message: `Đã đổi mật khẩu cho ${user.email}${mailNote}.`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/admin/users/:id/status - Block or unblock user account
adminRouter.patch('/users/:id/status', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { isBlocked, blockedReason = '' } = req.body || {};
    if (req.params.id === req.user?.id && isBlocked) {
      return res.status(400).json({ success: false, message: 'Không thể tự khóa tài khoản Admin đang đăng nhập.' });
    }
    const updated = await UserModel.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          isBlocked: Boolean(isBlocked),
          blockedReason: Boolean(isBlocked) ? String(blockedReason || '').trim() : '',
        },
      },
      { new: true }
    ).select('-password');

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }
    res.json({
      success: true,
      message: updated.isBlocked
        ? `Đã khóa tài khoản ${updated.email}.`
        : `Đã mở khóa tài khoản ${updated.email}.`,
      user: updated.toJSON(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/users/:id/send-email - Admin sends a direct email to user's Gmail
adminRouter.post('/users/:id/send-email', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { subject, bodyText } = req.body || {};
    if (!String(subject || '').trim() || !String(bodyText || '').trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập Tiêu đề và Nội dung email.' });
    }
    const user = await UserModel.findById(req.params.id).select('name email').lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    const result = await emailService.sendAdminDirectEmail({
      to: user.email,
      recipientName: user.name,
      subject: String(subject).trim(),
      bodyText: String(bodyText).trim(),
    });

    if (!result.sent) {
      return res.status(500).json({ success: false, message: result.error || 'Gửi mail thất bại.' });
    }

    res.json({
      success: true,
      isRealEmailSent: result.isRealEmailSent,
      message: result.isRealEmailSent
        ? `Đã gửi email thật tới ${user.email}!`
        : `Đã lưu nhật ký gửi mail tới ${user.email} (cần cấu hình SMTP trong .env để gửi Gmail thật).`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/admin/users/:id/role - Toggle user role safely
adminRouter.patch('/users/:id/role', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { role } = req.body;
    if (role !== 'user' && role !== 'admin') {
      return res.status(400).json({ success: false, message: 'Vai trò phải là user hoặc admin.' });
    }
    if (req.params.id === req.user?.id && role !== 'admin') {
      return res.status(400).json({ success: false, message: 'Không thể tự hạ quyền Admin của chính mình.' });
    }

    const updated = await UserModel.findByIdAndUpdate(req.params.id, { $set: { role } }, { new: true }).select('-password');
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }
    res.json({ success: true, user: updated.toJSON() });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/admin/users/:id - Delete user and clean owned collections
adminRouter.delete('/users/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.params.id === req.user?.id) {
      return res.status(400).json({ success: false, message: 'Không thể tự xóa tài khoản đang đăng nhập.' });
    }
    const target = await UserModel.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    await Promise.all([
      TaskModel.deleteMany({ userId: target._id }),
      VocabModel.deleteMany({ userId: target._id, isShared: { $ne: true } }),
      UserVocabProgressModel.deleteMany({ userId: target._id }),
      WritingAttemptModel.deleteMany({ userId: target._id }),
      JournalModel.deleteMany({ userId: target._id }),
      ReminderSettingModel.deleteMany({ userId: target._id }),
      UserModel.findByIdAndDelete(target._id),
    ]);

    res.json({ success: true, message: `Đã xóa tài khoản ${target.email} và toàn bộ dữ liệu liên quan.` });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/materials - List all study materials (including drafts)
adminRouter.get('/materials', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const items = await StudyMaterialModel.find().sort({ createdAt: -1 }).limit(150);
    res.json({ success: true, items: items.map((i) => i.toJSON()) });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/materials - Upload study material (PDF/DOCX/MP3/Image) or External Link
adminRouter.post('/materials', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      title,
      description,
      skill = 'general',
      level = 'all',
      fileType,
      externalUrl,
      fileBase64,
      fileName = '',
      mimeType = '',
      tags = [],
      isPublished = true,
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tiêu đề tài liệu.' });
    }

    let finalUrl = String(externalUrl || '').trim();
    let finalFileName = String(fileName || '').trim();
    let finalMime = String(mimeType || '').trim();
    let finalSizeBytes = 0;
    let finalStorageMode: 'cloudinary' | 'local' | 'external' = 'external';
    let finalCloudinaryId = '';
    let resolvedFileType: MaterialFileType = fileType || 'link';

    if (fileBase64 && String(fileBase64).trim()) {
      const rawStr = String(fileBase64).trim();
      const dataUrlMatch = rawStr.match(/^data:([^;]+);base64,(.+)$/);
      const detectedMime = dataUrlMatch ? dataUrlMatch[1] : finalMime || 'application/octet-stream';
      const base64Body = dataUrlMatch ? dataUrlMatch[2] : rawStr;
      const buffer = Buffer.from(base64Body, 'base64');

      if (buffer.length === 0) {
        return res.status(400).json({ success: false, message: 'Tệp tải lên bị rỗng.' });
      }
      if (buffer.length > 18 * 1024 * 1024) {
        return res.status(400).json({ success: false, message: 'Giới hạn dung lượng tệp tối đa 18MB.' });
      }

      finalMime = detectedMime;
      finalSizeBytes = buffer.length;
      resolvedFileType = fileType || inferMaterialFileType(finalFileName, finalMime);

      const extFromName = path.extname(finalFileName).replace(/[^a-zA-Z0-9.]/g, '');
      const cleanBaseName = path
        .basename(finalFileName || 'material', extFromName)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 50);
      const uniqueDiskName = `${Date.now()}_${cleanBaseName}${extFromName || ''}`;

      let uploadedToCloud = false;
      if (isCloudinaryConfigured()) {
        try {
          const uploadPayload = dataUrlMatch ? rawStr : `data:${finalMime};base64,${base64Body}`;
          const cloudRes = await cloudinary.uploader.upload(uploadPayload, {
            folder: 'gencoore_materials',
            resource_type: 'auto',
            use_filename: true,
          });
          finalUrl = cloudRes.secure_url;
          finalCloudinaryId = cloudRes.public_id;
          finalStorageMode = 'cloudinary';
          uploadedToCloud = true;
        } catch (cloudErr) {
          console.warn('[Admin Upload] Cloudinary failed, saving locally:', cloudErr);
        }
      }

      if (!uploadedToCloud) {
        fs.mkdirSync(MATERIALS_DIR, { recursive: true });
        fs.writeFileSync(path.join(MATERIALS_DIR, uniqueDiskName), buffer);
        finalUrl = `/api/materials/file/${uniqueDiskName}`;
        finalStorageMode = 'local';
      }
    } else if (!finalUrl) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn tệp tài liệu để tải lên hoặc dán liên kết tài liệu.',
      });
    }

    const cleanTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
      : String(tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 8);

    const created = await StudyMaterialModel.create({
      title: String(title).trim(),
      description: String(description || '').trim(),
      skill,
      level,
      fileType: resolvedFileType,
      fileName: finalFileName || finalUrl,
      mimeType: finalMime,
      fileSizeBytes: finalSizeBytes,
      fileUrl: finalUrl,
      cloudinaryPublicId: finalCloudinaryId,
      storageMode: finalStorageMode,
      tags: cleanTags,
      isPublished: Boolean(isPublished),
      uploadedBy: req.user?.id,
    });

    res.status(201).json({ success: true, item: created.toJSON() });
  } catch (err: any) {
    console.error('[Admin Materials Upload]', err);
    res.status(500).json({ success: false, message: err.message || 'Lỗi tải tài liệu lên hệ thống.' });
  }
});

// PATCH /api/admin/materials/:id - Update metadata or publish visibility
adminRouter.patch('/materials/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const allowedUpdates: Record<string, any> = {};
    const { title, description, skill, level, isPublished, tags } = req.body || {};
    if (title !== undefined) allowedUpdates.title = String(title).trim();
    if (description !== undefined) allowedUpdates.description = String(description).trim();
    if (skill !== undefined) allowedUpdates.skill = skill;
    if (level !== undefined) allowedUpdates.level = level;
    if (isPublished !== undefined) allowedUpdates.isPublished = Boolean(isPublished);
    if (tags !== undefined) {
      allowedUpdates.tags = Array.isArray(tags)
        ? tags.map(String).map((t) => t.trim()).filter(Boolean)
        : [];
    }

    const updated = await StudyMaterialModel.findByIdAndUpdate(
      req.params.id,
      { $set: allowedUpdates },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài liệu.' });
    }
    res.json({ success: true, item: updated.toJSON() });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/admin/materials/:id - Delete material & local/cloud artifact best-effort
adminRouter.delete('/materials/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const item = await StudyMaterialModel.findByIdAndDelete(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài liệu.' });
    }

    if (item.storageMode === 'local' && item.fileUrl.startsWith('/api/materials/file/')) {
      const diskName = path.basename(item.fileUrl);
      const diskPath = path.join(MATERIALS_DIR, diskName);
      if (fs.existsSync(diskPath)) {
        try {
          fs.unlinkSync(diskPath);
        } catch {}
      }
    } else if (item.storageMode === 'cloudinary' && item.cloudinaryPublicId && isCloudinaryConfigured()) {
      cloudinary.uploader.destroy(item.cloudinaryPublicId).catch(() => {});
    }

    res.json({ success: true, message: 'Đã xóa tài liệu.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/writing-insights - Aggregate IELTS Writing learning performance & common errors
adminRouter.get('/writing-insights', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const recentAttempts = await WritingAttemptModel.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('userId', 'name email')
      .select('userId taskType essayType prompt scores annotations createdAt')
      .lean();

    const categoryMap = new Map<string, number>();
    for (const att of recentAttempts as any[]) {
      for (const ann of att.annotations || []) {
        if (ann.category === 'strength') continue;
        categoryMap.set(ann.category, (categoryMap.get(ann.category) || 0) + 1);
      }
    }

    const commonWeaknesses = Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    res.json({
      success: true,
      commonWeaknesses,
      recentAttempts: (recentAttempts as any[]).map((a) => ({
        id: a._id.toString(),
        userName: a.userId?.name || 'Khách',
        userEmail: a.userId?.email || '',
        taskType: a.taskType,
        essayType: a.essayType,
        promptPreview: String(a.prompt || '').slice(0, 110),
        scores: a.scores,
        createdAt: a.createdAt,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/reminders - View active reminder configs and recent Email logs
adminRouter.get('/reminders', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [settings, logs] = await Promise.all([
      ReminderSettingModel.find().sort({ updatedAt: -1 }).limit(50).lean(),
      EmailLogModel.find().sort({ createdAt: -1 }).limit(30).lean(),
    ]);

    res.json({
      success: true,
      smtpConfigured: emailService.isRealSmtpConfigured(),
      settings: settings.map((s: any) => ({
        id: s._id.toString(),
        targetEmail: s.targetEmail,
        autoMorningBriefing: s.autoMorningBriefing,
        morningBriefingTime: s.morningBriefingTime,
        autoUpcomingReminder: s.autoUpcomingReminder,
        upcomingMinutesBefore: s.upcomingMinutesBefore,
        telegramEnabled: Boolean(s.telegram?.enabled && s.telegram?.chatId),
        hasCustomSmtp: Boolean(s.customSmtp?.enabled && s.customSmtp?.user),
        lastBriefingDate: s.lastBriefingDate || '',
        updatedAt: s.updatedAt,
      })),
      logs: logs.map((l: any) => ({
        id: l._id.toString(),
        recipient: l.recipient,
        subject: l.subject,
        status: l.status,
        createdAt: l.createdAt,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ================= UNIFIED ADMIN VOCABULARY MANAGEMENT (SINGLE `vocabs` COLLECTION) =================

// GET /api/admin/vocab - Unified system vocab summary (Shared Admin topics + per-owner breakdown)
adminRouter.get('/vocab', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [totalWords, sharedWords, guestWords, sharedTopicsAgg, allTopicsAgg, ownerBreakdownRaw] =
      await Promise.all([
        VocabModel.countDocuments(),
        VocabModel.countDocuments({ isShared: true }),
        VocabModel.countDocuments({
          isShared: { $ne: true },
          $or: [{ userId: null }, { userId: { $exists: false } }],
        }),
        VocabModel.aggregate([
          { $match: { isShared: true } },
          {
            $group: {
              _id: { $ifNull: ['$topic', 'Chung'] },
              count: { $sum: 1 },
              level: { $first: '$level' },
              sampleWords: { $push: '$word' },
              latestAt: { $max: '$createdAt' },
            },
          },
          { $sort: { count: -1, latestAt: -1 } },
        ]),
        VocabModel.aggregate([
          {
            $group: {
              _id: { $ifNull: ['$topic', 'Chung'] },
              count: { $sum: 1 },
              sharedCount: { $sum: { $cond: ['$isShared', 1, 0] } },
              mastered: { $sum: { $cond: [{ $gte: ['$srsLevel', 4] }, 1, 0] } },
            },
          },
          { $sort: { count: -1 } },
          { $limit: 50 },
        ]),
        VocabModel.aggregate([
          { $group: { _id: { userId: '$userId', isShared: '$isShared' }, count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 20 },
        ]),
      ]);

    const ownerIds = ownerBreakdownRaw.map((o: any) => o._id?.userId).filter(Boolean);
    const ownerUsers = ownerIds.length
      ? await UserModel.find({ _id: { $in: ownerIds } }).select('name email').lean()
      : [];
    const ownerUserMap = new Map(ownerUsers.map((u: any) => [u._id.toString(), u]));

    const owners = ownerBreakdownRaw.map((o: any) => {
      if (o._id?.isShared) {
        return {
          key: 'shared',
          userId: null,
          isShared: true,
          name: 'Kho Chung Hệ Thống (Mọi học viên)',
          email: 'Admin đăng chung',
          count: Number(o.count || 0),
        };
      }
      if (!o._id?.userId) {
        return {
          key: 'guest',
          userId: null,
          isShared: false,
          name: 'Khách (Guest / Chưa gắn user)',
          email: '',
          count: Number(o.count || 0),
        };
      }
      const u = ownerUserMap.get(String(o._id.userId));
      return {
        key: String(o._id.userId),
        userId: String(o._id.userId),
        isShared: false,
        name: u?.name || 'Tài khoản đã xóa',
        email: u?.email || String(o._id.userId),
        count: Number(o.count || 0),
      };
    });

    res.json({
      success: true,
      summary: {
        totalWords,
        sharedWords,
        personalWords: Math.max(0, totalWords - sharedWords),
        guestWords,
        owners,
        sharedTopics: sharedTopicsAgg.map((t: any) => ({
          topic: String(t._id || 'Chung'),
          count: Number(t.count || 0),
          level: t.level || 'all',
          sampleWords: Array.isArray(t.sampleWords) ? t.sampleWords.slice(0, 6) : [],
          latestAt: t.latestAt,
        })),
        topics: allTopicsAgg.map((t: any) => ({
          topic: String(t._id || 'Chung'),
          count: Number(t.count || 0),
          sharedCount: Number(t.sharedCount || 0),
          mastered: Number(t.mastered || 0),
        })),
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/vocab/upload - Upload vocab directly into unified `vocabs` (shared platform-wide or single student)
adminRouter.post('/vocab/upload', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      topic = 'Tự động',
      level = 'all',
      words = [],
      scope = 'shared', // 'shared' | 'user'
      targetUserId,
    } = req.body || {};

    if (!Array.isArray(words) || words.length === 0) {
      return res.status(400).json({ success: false, message: 'Danh sách từ vựng tải lên đang trống.' });
    }

    const sanitizedWords = words
      .map((w: any) => {
        const cleanWord = String(w.word || '').trim();
        const cleanMeaning = String(w.meaning || '').trim();
        const cleanExample = String(w.example || '').trim();
        const rawWordTopic = String(w.topic || '').trim();
        const requestedTopic =
          rawWordTopic && !['tự động', 'chung', 'auto'].includes(rawWordTopic.toLowerCase())
            ? rawWordTopic
            : topic;
        return {
          word: cleanWord,
          phonetic: String(w.phonetic || '').trim(),
          partOfSpeech: String(w.partOfSpeech || '').trim(),
          meaning: cleanMeaning,
          example: cleanExample,
          exampleTranslation: String(w.exampleTranslation || '').trim(),
          topic: classifyTopicByKeywords(cleanWord, cleanMeaning, cleanExample, requestedTopic),
        };
      })
      .filter((w: any) => w.word && w.meaning);

    if (sanitizedWords.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Không có cặp từ tiếng Anh & nghĩa tiếng Việt hợp lệ.',
      });
    }

    if (scope === 'user' && (!targetUserId || !mongoose.Types.ObjectId.isValid(String(targetUserId)))) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn học viên hợp lệ.' });
    }

    const isSharedMode = scope !== 'user';
    const result = await vocabService.bulkInsertVocab(
      sanitizedWords,
      isSharedMode ? undefined : String(targetUserId),
      {
        isShared: isSharedMode,
        level,
        uploadedBy: req.user?.id,
      }
    );

    const topicCountMap = new Map<string, number>();
    for (const w of result.words) {
      const t = w.topic || 'Chung';
      topicCountMap.set(t, (topicCountMap.get(t) || 0) + 1);
    }

    res.status(201).json({
      success: true,
      insertedCount: result.insertedCount,
      skippedCount: result.skippedCount,
      topicsCreated: Array.from(topicCountMap.entries()).map(([name, count]) => ({ topic: name, count })),
      scope: isSharedMode ? 'shared' : 'user',
    });
  } catch (err: any) {
    console.error('[Admin Vocab Upload]', err);
    res.status(500).json({ success: false, message: err.message || 'Lỗi lưu từ vựng vào hệ thống.' });
  }
});

// POST /api/admin/vocab/assign-guest - Attach unassigned (guest) vocab words to a target user or shared pool
adminRouter.post('/vocab/assign-guest', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const mode = String(req.body?.mode || 'user'); // 'user' | 'shared'
    if (mode === 'shared') {
      const result = await VocabModel.updateMany(
        { isShared: { $ne: true }, $or: [{ userId: null }, { userId: { $exists: false } }] },
        { $set: { isShared: true }, $unset: { userId: '' } }
      );
      return res.json({
        success: true,
        modifiedCount: result.modifiedCount || 0,
        message: `Đã chuyển ${result.modifiedCount || 0} từ Guest thành Kho Từ Chung cho toàn bộ học viên.`,
      });
    }

    const targetUserId = String(req.body?.targetUserId || req.user?.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ success: false, message: 'ID học viên không hợp lệ.' });
    }
    const result = await VocabModel.updateMany(
      { isShared: { $ne: true }, $or: [{ userId: null }, { userId: { $exists: false } }] },
      { $set: { userId: new mongoose.Types.ObjectId(targetUserId) } }
    );
    res.json({
      success: true,
      modifiedCount: result.modifiedCount || 0,
      message: `Đã đồng bộ ${result.modifiedCount || 0} từ vựng vào tài khoản được chọn.`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/admin/vocab/clear - Clear shared topic, all shared, guest, specific user, or all vocab
adminRouter.delete('/vocab/clear', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const scope = String(req.query.scope || 'guest'); // 'shared_topic' | 'shared_all' | 'guest' | 'user' | 'topic' | 'all'
    let query: Record<string, any> = {};

    if (scope === 'shared_topic') {
      const topic = String(req.query.topic || '').trim();
      if (!topic) return res.status(400).json({ success: false, message: 'Thiếu tên chủ đề cần xóa.' });
      query = { isShared: true, topic };
    } else if (scope === 'shared_all') {
      query = { isShared: true };
    } else if (scope === 'guest') {
      query = { isShared: { $ne: true }, $or: [{ userId: null }, { userId: { $exists: false } }] };
    } else if (scope === 'user') {
      const uid = String(req.query.userId || '').trim();
      if (!mongoose.Types.ObjectId.isValid(uid)) {
        return res.status(400).json({ success: false, message: 'ID học viên không hợp lệ.' });
      }
      query = { userId: uid, isShared: { $ne: true } };
    } else if (scope === 'topic') {
      const topic = String(req.query.topic || '').trim();
      if (!topic) return res.status(400).json({ success: false, message: 'Thiếu tên chủ đề cần xóa.' });
      query = { topic };
    } else if (scope !== 'all') {
      return res.status(400).json({ success: false, message: 'Phạm vi xóa không hợp lệ.' });
    }

    const toDeleteIds = await VocabModel.find(query).distinct('_id');
    const result = await VocabModel.deleteMany(query);
    if (toDeleteIds.length > 0) {
      await UserVocabProgressModel.deleteMany({ vocabId: { $in: toDeleteIds } });
    }

    res.json({
      success: true,
      deletedCount: result.deletedCount || 0,
      message: `Đã xóa ${result.deletedCount || 0} từ vựng trong MongoDB.`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

