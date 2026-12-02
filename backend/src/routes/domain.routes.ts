import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { optionalAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const domains = await prisma.serviceDomain.findMany({
      orderBy: { id: 'asc' },
      include: {
        _count: {
          select: { venues: true, categories: true, dimensions: true, questions: true },
        },
      },
    });
    res.json(domains);
  } catch (err) {
    next(err);
  }
});

router.get('/:slug/meta', async (req, res, next) => {
  try {
    const slug = String(req.params.slug);
    const domain = await prisma.serviceDomain.findUnique({
      where: { slug },
      include: {
        categories: {
          where: { isActive: true },
          orderBy: { id: 'asc' },
          include: { dimensionWeights: true },
        },
        dimensions: {
          orderBy: { orderIndex: 'asc' },
        },
        waves: {
          orderBy: { waveNumber: 'asc' },
        },
      },
    });

    if (!domain) {
      throw new AppError(404, 'Service domain not found');
    }

    res.json(domain);
  } catch (err) {
    next(err);
  }
});

router.get('/:slug/questions', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const slug = String(req.params.slug);
    const domain = await prisma.serviceDomain.findUnique({
      where: { slug },
    });
    if (!domain) {
      throw new AppError(404, 'Service domain not found');
    }

    const venueIdParam = req.query.venueId ? Number(req.query.venueId) : undefined;
    let categoryId: number | undefined;

    if (venueIdParam && Number.isFinite(venueIdParam)) {
      const venue = await prisma.serviceVenue.findUnique({
        where: { id: venueIdParam },
        select: { categoryId: true },
      });
      if (venue) categoryId = venue.categoryId;
    }

    const requestedAudience = req.query.audience === 'EXPERT' ? 'EXPERT' : undefined;
    const isExpertUser =
      requestedAudience === 'EXPERT' ||
      req.user?.role === 'EXPERT' ||
      req.user?.role === 'ADMIN';

    const questions = await prisma.question.findMany({
      where: {
        domainId: domain.id,
        isActive: true,
        AND: [
          {
            OR: [{ categoryId: null }, ...(categoryId ? [{ categoryId }] : [])],
          },
          {
            audience: isExpertUser
              ? { in: ['EXPERT', 'CUSTOMER', 'BOTH'] }
              : { in: ['CUSTOMER', 'BOTH'] },
          },
        ],
      },
      include: {
        dimension: {
          select: { id: true, code: true, nameFa: true, nameEn: true, modelOrigin: true },
        },
      },
      orderBy: [{ dimension: { orderIndex: 'asc' } }, { orderIndex: 'asc' }, { id: 'asc' }],
    });

    res.json(questions);
  } catch (err) {
    next(err);
  }
});

export default router;
