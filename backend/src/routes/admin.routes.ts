import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import {
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  recalculateDomainSnapshots,
  recalculateVenueSnapshot,
} from '../services/scoringService.js';

const router = Router();

router.use(requireAuth, requireRoles('ADMIN'));

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      domains,
      submissions,
      comments,
      categories,
      questions,
      waves,
      venuesCount,
      usersCount,
    ] = await Promise.all([
      prisma.serviceDomain.findMany({
        include: { dimensions: { orderBy: { orderIndex: 'asc' } } },
        orderBy: { id: 'asc' },
      }),
      prisma.evaluationSubmission.findMany({
        include: {
          venue: { select: { id: true, nameFa: true, nameEn: true } },
          user: { select: { id: true, fullname: true, username: true, role: true } },
          wave: { select: { id: true, waveNumber: true, nameFa: true, nameEn: true } },
          answers: {
            include: {
              question: {
                select: {
                  id: true,
                  textFa: true,
                  textEn: true,
                  dimension: { select: { code: true, nameFa: true, nameEn: true } },
                },
              },
            },
          },
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 50,
      }),
      prisma.reviewComment.findMany({
        include: {
          venue: { select: { id: true, nameFa: true, nameEn: true } },
          author: { select: { id: true, fullname: true, role: true } },
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 50,
      }),
      prisma.serviceCategory.findMany({
        orderBy: { id: 'asc' },
        include: { _count: { select: { venues: true } } },
      }),
      prisma.question.findMany({
        include: {
          dimension: { select: { id: true, code: true, nameFa: true, nameEn: true } },
          category: { select: { id: true, nameFa: true, nameEn: true } },
        },
        orderBy: [{ dimensionId: 'asc' }, { orderIndex: 'asc' }],
      }),
      prisma.spiralWave.findMany({
        orderBy: { waveNumber: 'desc' },
        include: { _count: { select: { submissions: true } } },
      }),
      prisma.serviceVenue.count(),
      prisma.user.count(),
    ]);

    res.json({
      stats: {
        venuesCount,
        usersCount,
        pendingSubmissionsCount: submissions.filter((s) => s.status === 'PENDING').length,
        pendingCommentsCount: comments.filter((c) => c.status === 'PENDING').length,
      },
      domains,
      submissions,
      comments,
      categories,
      questions,
      waves,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/evaluations/:id/status', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status } = z
      .object({ status: z.enum(['APPROVED', 'REJECTED', 'PENDING']) })
      .parse(req.body);

    const updated = await prisma.evaluationSubmission.update({
      where: { id },
      data: {
        status,
        reviewedById: req.user!.id,
        reviewedAt: new Date(),
      },
    });

    await recalculateVenueSnapshot(updated.venueId);
    res.json({ submission: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/comments/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status } = z
      .object({ status: z.enum(['APPROVED', 'REJECTED', 'PENDING']) })
      .parse(req.body);

    const updated = await prisma.reviewComment.update({
      where: { id },
      data: { status },
    });
    res.json({ comment: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/recalculate', async (req, res, next) => {
  try {
    const domainId = req.body?.domainId ? Number(req.body.domainId) : undefined;
    const processedVenues = await recalculateDomainSnapshots(domainId);
    res.json({ processedVenues });
  } catch (err) {
    next(err);
  }
});

router.patch('/calibration', async (req, res, next) => {
  try {
    const body = z
      .object({
        domainId: z.number().int().positive(),
        expertWeight: z.number().min(0.1).max(0.95),
        customerWeight: z.number().min(0.05).max(0.9),
        spiralDecayFactor: z.number().min(0.3).max(1.0),
        bayesianPriorStrength: z.number().min(0).max(30),
        bayesianPriorMean: z.number().min(30).max(90),
        dimensionWeights: z
          .array(
            z.object({
              dimensionId: z.number().int().positive(),
              defaultWeight: z.number().min(0.1).max(5.0),
            })
          )
          .optional(),
      })
      .parse(req.body);

    await prisma.$transaction(async (tx) => {
      await tx.serviceDomain.update({
        where: { id: body.domainId },
        data: {
          expertWeight: body.expertWeight,
          customerWeight: body.customerWeight,
          spiralDecayFactor: body.spiralDecayFactor,
          bayesianPriorStrength: body.bayesianPriorStrength,
          bayesianPriorMean: body.bayesianPriorMean,
        },
      });

      if (body.dimensionWeights) {
        for (const dw of body.dimensionWeights) {
          await tx.qualityDimension.update({
            where: { id: dw.dimensionId },
            data: { defaultWeight: dw.defaultWeight },
          });
        }
      }
    });

    const processedVenues = await recalculateDomainSnapshots(body.domainId);
    res.json({ updated: true, processedVenues });
  } catch (err) {
    next(err);
  }
});

router.post('/waves', async (req, res, next) => {
  try {
    const body = z
      .object({
        domainId: z.number().int().positive(),
        nameFa: z.string().trim().min(2),
        nameEn: z.string().trim().min(2),
      })
      .parse(req.body);

    const lastWave = await prisma.spiralWave.findFirst({
      where: { domainId: body.domainId },
      orderBy: { waveNumber: 'desc' },
    });

    const nextNumber = (lastWave?.waveNumber ?? 0) + 1;

    await prisma.spiralWave.updateMany({
      where: { domainId: body.domainId, isActive: true },
      data: { isActive: false, endsAt: new Date() },
    });

    const created = await prisma.spiralWave.create({
      data: {
        domainId: body.domainId,
        waveNumber: nextNumber,
        nameFa: body.nameFa,
        nameEn: body.nameEn,
        startsAt: new Date(),
        isActive: true,
      },
    });

    await recalculateDomainSnapshots(body.domainId);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const body = z
      .object({
        domainId: z.number().int().positive(),
        slug: z.string().trim().min(2),
        nameFa: z.string().trim().min(2),
        nameEn: z.string().trim().min(2),
        descriptionFa: z.string().optional(),
        descriptionEn: z.string().optional(),
      })
      .parse(req.body);

    const created = await prisma.serviceCategory.create({ data: body });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.post('/questions', async (req, res, next) => {
  try {
    const body = z
      .object({
        domainId: z.number().int().positive(),
        dimensionId: z.number().int().positive(),
        categoryId: z.number().int().positive().nullable().optional(),
        audience: z.enum(['EXPERT', 'CUSTOMER', 'BOTH']).default('BOTH'),
        textFa: z.string().trim().min(5),
        textEn: z.string().trim().min(5),
        weight: z.number().min(0.2).max(5).default(1),
      })
      .parse(req.body);

    const created = await prisma.question.create({ data: body });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/questions/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const body = z
      .object({
        isActive: z.boolean().optional(),
        weight: z.number().min(0.2).max(5).optional(),
      })
      .parse(req.body);
    const updated = await prisma.question.update({ where: { id }, data: body });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post('/domains', async (req, res, next) => {
  try {
    const body = z
      .object({
        slug: z.string().trim().min(2).max(40),
        nameFa: z.string().trim().min(2),
        nameEn: z.string().trim().min(2),
        descriptionFa: z.string().optional(),
        descriptionEn: z.string().optional(),
      })
      .parse(req.body);

    const exists = await prisma.serviceDomain.findUnique({ where: { slug: body.slug } });
    if (exists) {
      throw new AppError(409, 'Domain slug already exists');
    }

    const created = await prisma.serviceDomain.create({
      data: {
        ...body,
        dimensions: {
          create: [
            { code: 'TANGIBLES', nameFa: 'ملموسات', nameEn: 'Tangibles', modelOrigin: 'SERVQUAL', orderIndex: 1 },
            { code: 'RELIABILITY', nameFa: 'قابلیت اطمینان', nameEn: 'Reliability', modelOrigin: 'SERVQUAL', orderIndex: 2 },
            { code: 'RESPONSIVENESS', nameFa: 'پاسخ‌گویی', nameEn: 'Responsiveness', modelOrigin: 'SERVQUAL', orderIndex: 3 },
            { code: 'ASSURANCE', nameFa: 'تضمین و اطمینان', nameEn: 'Assurance', modelOrigin: 'SERVQUAL', orderIndex: 4 },
            { code: 'EMPATHY', nameFa: 'همدلی', nameEn: 'Empathy', modelOrigin: 'SERVQUAL', orderIndex: 5 },
            { code: 'CULTURAL_FIT', nameFa: 'تناسب فرهنگی', nameEn: 'Cultural Fit', modelOrigin: 'CULTURAL', orderIndex: 6 },
          ],
        },
        waves: {
          create: {
            waveNumber: 1,
            nameFa: 'موج اول — ارزیابی پایه',
            nameEn: 'Wave 1 — Baseline',
            startsAt: new Date(),
            isActive: true,
          },
        },
      },
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
