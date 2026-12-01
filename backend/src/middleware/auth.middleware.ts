import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User.model';

const JWT_SECRET = process.env.JWT_SECRET || 'cbp_atelier_jwt_secret_super_secure_key_2026';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role?: string;
  };
}

export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập để thực hiện thao tác này (Token không hợp lệ hoặc thiếu).',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string; role?: string };
    const statusDoc = await UserModel.findById(decoded.id).select('isBlocked blockedReason').lean();
    if (!statusDoc) {
      return res.status(401).json({
        success: false,
        message: 'Tài khoản không còn tồn tại.',
      });
    }
    if (statusDoc.isBlocked) {
      return res.status(403).json({
        success: false,
        message: statusDoc.blockedReason
          ? `Tài khoản đã bị khóa: ${statusDoc.blockedReason}`
          : 'Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên.',
      });
    }
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    });
  }
};

export const optionalAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string; role?: string };
      req.user = decoded;
    } catch (e) {
      // Ignore invalid optional token
    }
  }

  next();
};

export const requireAdmin = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập bằng tài khoản Quản trị viên.',
    });
  }

  try {
    const dbUser = await UserModel.findById(req.user.id).select('role email').lean();
    if (!dbUser || dbUser.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Truy cập bị từ chối: Yêu cầu quyền Quản trị viên (Admin).',
      });
    }
    req.user.role = 'admin';
    next();
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi xác thực quyền Admin: ' + (err.message || 'Không xác định'),
    });
  }
};
