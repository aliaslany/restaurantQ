import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import {
  requireAuth,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

const loginSchema = z.object({
  username: z.string().trim().min(2),
  password: z.string().min(3),
});

const registerSchema = z.object({
  username: z.string().trim().min(3).max(40),
  fullname: z.string().trim().min(2).max(80),
  email: z.string().email().optional().or(z.literal('')),
  password: z.string().min(6).max(100),
  accountType: z.enum(['CUSTOMER', 'OWNER']).optional().default('CUSTOMER'),
  demographicProfile: z
    .object({
      gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'UNSPECIFIED']).optional(),
      ageGroup: z.enum(['AGE_18_24', 'AGE_25_34', 'AGE_35_44', 'AGE_45_PLUS']).optional(),
      educationLevel: z.enum(['HIGH_SCHOOL', 'BACHELOR', 'MASTER_PHD']).optional(),
      diningFrequency: z.enum(['FIRST_TIME', 'OCCASIONAL', 'REGULAR']).optional(),
      preferredOccasion: z
        .enum(['QUICK_MEAL', 'FAMILY', 'BUSINESS', 'HANGOUT', 'CULTURAL_HALAL'])
        .optional(),
      culturalSensitivity: z.number().int().min(1).max(5).optional(),
    })
    .optional(),
});

const updateProfileSchema = z.object({
  fullname: z.string().trim().min(2).max(80).optional(),
  demographicProfile: z
    .object({
      gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'UNSPECIFIED']).optional(),
      ageGroup: z.enum(['AGE_18_24', 'AGE_25_34', 'AGE_35_44', 'AGE_45_PLUS']).optional(),
      educationLevel: z.enum(['HIGH_SCHOOL', 'BACHELOR', 'MASTER_PHD']).optional(),
      diningFrequency: z.enum(['FIRST_TIME', 'OCCASIONAL', 'REGULAR']).optional(),
      preferredOccasion: z
        .enum(['QUICK_MEAL', 'FAMILY', 'BUSINESS', 'HANGOUT', 'CULTURAL_HALAL'])
        .optional(),
      culturalSensitivity: z.number().int().min(1).max(5).optional(),
    })
    .optional(),
});

router.post('/login', async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { username: body.username },
      include: { demographicProfile: true },
    });

    if (!user) {
      throw new AppError(401, 'Invalid username or password');
    }

    const validPassword = await bcrypt.compare(body.password, user.passwordHash);
    if (!validPassword) {
      throw new AppError(401, 'Invalid username or password');
    }

    const token = signAuthToken({
      id: user.id,
      username: user.username,
      fullname: user.fullname,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        fullname: user.fullname,
        email: user.email,
        role: user.role,
        demographicProfile: user.demographicProfile,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({
      where: { username: body.username },
    });
    if (existing) {
      throw new AppError(409, 'Username already exists');
    }

    const cleanEmail = body.email && body.email.length > 0 ? body.email : null;
    if (cleanEmail) {
      const emailOwner = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (emailOwner) {
        throw new AppError(409, 'Email is already registered');
      }
    }

    const passwordHash = await bcrypt.hash(body.password, 10);
    const created = await prisma.user.create({
      data: {
        username: body.username,
        fullname: body.fullname,
        email: cleanEmail,
        passwordHash,
        role: body.accountType,
        demographicProfile: body.demographicProfile
          ? { create: body.demographicProfile }
          : { create: {} },
      },
      include: { demographicProfile: true },
    });

    const token = signAuthToken({
      id: created.id,
      username: created.username,
      fullname: created.fullname,
      role: created.role,
    });

    res.status(201).json({
      token,
      user: {
        id: created.id,
        username: created.username,
        fullname: created.fullname,
        email: created.email,
        role: created.role,
        demographicProfile: created.demographicProfile,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        username: true,
        fullname: true,
        email: true,
        role: true,
        createdAt: true,
        demographicProfile: true,
        ownedVenues: {
          select: {
            id: true,
            slug: true,
            nameFa: true,
            nameEn: true,
            isVisible: true,
            snapshot: true,
          },
        },
      },
    });

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const body = updateProfileSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        fullname: body.fullname,
        demographicProfile: body.demographicProfile
          ? {
              upsert: {
                create: body.demographicProfile,
                update: body.demographicProfile,
              },
            }
          : undefined,
      },
      select: {
        id: true,
        username: true,
        fullname: true,
        email: true,
        role: true,
        demographicProfile: true,
      },
    });

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
