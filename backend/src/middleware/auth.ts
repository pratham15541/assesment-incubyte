import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export interface AuthUser {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

interface AccessTokenPayload {
  sub: string;
  email: string;
  role: 'USER' | 'ADMIN';
  type: 'access';
}

/**
 * Verifies the Bearer JWT access token and attaches req.user.
 */
export function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication token is required'));
  }

  const token = authHeader.slice(7).trim();
  try {
    const payload = jwt.verify(token, env.jwtAccessSecret) as AccessTokenPayload;
    if (payload.type !== 'access') {
      return next(new AppError(401, 'Invalid token type'));
    }
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
    next();
  } catch {
    return next(new AppError(401, 'Invalid or expired access token'));
  }
}

/**
 * Restricts route access to ADMIN users. Must be used after authenticate.
 */
export function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return next(new AppError(401, 'Authentication required'));
  }
  if (req.user.role !== 'ADMIN') {
    return next(new AppError(403, 'Admin access required'));
  }
  next();
}
