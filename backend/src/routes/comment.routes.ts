import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

const createCommentSchema = z.object({
  venueId: z.number().int().positive(),
  content: z.string().trim().min(4).max(1200),
  visitContext: z.string().max(120).optional(),
});

router.get('/venue/:venueId', async (req, res, next) => {
  try {
    const venueId = Number(req.params.venueId);
    const comments = await prisma.reviewComment.findMany({
      where: { venueId, status: 'APPROVED' },
      include: {
        author: { select: { id: true, fullname: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(comments);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const body = createCommentSchema.parse(req.body);
    const venue = await prisma.serviceVenue.findUnique({ where: { id: body.venueId } });
    if (!venue) {
      throw new AppError(404, 'Venue not found');
    }

    const status = req.user!.role === 'ADMIN' ? 'APPROVED' : 'PENDING';
    const created = await prisma.reviewComment.create({
      data: {
        venueId: body.venueId,
        authorId: req.user!.id,
        content: body.content,
        visitContext: body.visitContext,
        status,
      },
      include: {
        author: { select: { id: true, fullname: true, role: true } },
      },
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
