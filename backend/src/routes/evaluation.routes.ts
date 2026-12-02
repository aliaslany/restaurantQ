import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { recalculateVenueSnapshot } from '../services/scoringService.js';

const router = Router();

const submitEvaluationSchema = z.object({
  venueId: z.number().int().positive(),
  phase: z.enum(['EXPECTATION', 'PERCEPTION', 'PAIRED']).default('PAIRED'),
  visitOccasion: z
    .enum(['QUICK_MEAL', 'FAMILY', 'BUSINESS', 'HANGOUT', 'CULTURAL_HALAL'])
    .optional(),
  notesFa: z.string().max(1000).optional(),
  notesEn: z.string().max(1000).optional(),
  demographicSnapshot: z
    .object({
      gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'UNSPECIFIED']).optional(),
      ageGroup: z.enum(['AGE_18_24', 'AGE_25_34', 'AGE_35_44', 'AGE_45_PLUS']).optional(),
      educationLevel: z.enum(['HIGH_SCHOOL', 'BACHELOR', 'MASTER_PHD']).optional(),
      diningFrequency: z.enum(['FIRST_TIME', 'OCCASIONAL', 'REGULAR']).optional(),
      culturalSensitivity: z.number().int().min(1).max(5).optional(),
    })
    .optional(),
  answers: z
    .array(
      z.object({
        questionId: z.number().int().positive(),
        expectationScore: z.number().int().min(1).max(5).nullable().optional(),
        perceptionScore: z.number().int().min(1).max(5).nullable().optional(),
      })
    )
    .min(1),
});

router.get('/my', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const submissions = await prisma.evaluationSubmission.findMany({
      where: { userId: req.user!.id },
      include: {
        venue: { select: { id: true, slug: true, nameFa: true, nameEn: true } },
        wave: { select: { id: true, waveNumber: true, nameFa: true, nameEn: true } },
        _count: { select: { answers: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(submissions);
  } catch (err) {
    next(err);
  }
});

router.get('/check/:venueId', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const venueId = Number(req.params.venueId);
    const venue = await prisma.serviceVenue.findUnique({
      where: { id: venueId },
      select: { id: true, domainId: true },
    });
    if (!venue) {
      throw new AppError(404, 'Venue not found');
    }

    const activeWave = await prisma.spiralWave.findFirst({
      where: { domainId: venue.domainId, isActive: true },
      orderBy: { waveNumber: 'desc' },
    });

    if (!activeWave) {
      res.json({ hasExpectation: false, hasPerception: false, submission: null });
      return;
    }

    const existing = await prisma.evaluationSubmission.findFirst({
      where: {
        venueId,
        userId: req.user!.id,
        waveId: activeWave.id,
      },
      include: { answers: true },
    });

    if (!existing) {
      res.json({ hasExpectation: false, hasPerception: false, submission: null });
      return;
    }

    const hasExpectation = existing.answers.some((a) => a.expectationScore !== null);
    const hasPerception = existing.answers.some((a) => a.perceptionScore !== null);

    res.json({
      hasExpectation,
      hasPerception,
      submission: existing,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const body = submitEvaluationSchema.parse(req.body);
    const user = req.user!;

    const venue = await prisma.serviceVenue.findUnique({
      where: { id: body.venueId },
      select: { id: true, domainId: true },
    });
    if (!venue) {
      throw new AppError(404, 'Venue not found');
    }

    const activeWave = await prisma.spiralWave.findFirst({
      where: { domainId: venue.domainId, isActive: true },
      orderBy: { waveNumber: 'desc' },
    });
    if (!activeWave) {
      throw new AppError(400, 'No active Spiral Evaluation Wave is open for this domain');
    }

    const profile = await prisma.demographicProfile.findUnique({
      where: { userId: user.id },
    });

    const mergedDemo: Record<string, unknown> = {
      gender: body.demographicSnapshot?.gender ?? profile?.gender ?? 'UNSPECIFIED',
      ageGroup: body.demographicSnapshot?.ageGroup ?? profile?.ageGroup ?? 'AGE_25_34',
      educationLevel:
        body.demographicSnapshot?.educationLevel ?? profile?.educationLevel ?? 'BACHELOR',
      diningFrequency:
        body.demographicSnapshot?.diningFrequency ?? profile?.diningFrequency ?? 'OCCASIONAL',
      culturalSensitivity:
        body.demographicSnapshot?.culturalSensitivity ?? profile?.culturalSensitivity ?? 3,
      visitPurpose: body.visitOccasion ?? profile?.preferredOccasion ?? 'HANGOUT',
    };

    const evaluatorRole =
      user.role === 'EXPERT' || user.role === 'ADMIN' ? 'EXPERT' : 'CUSTOMER';
    const initialStatus = user.role === 'ADMIN' ? 'APPROVED' : 'PENDING';

    // Check if user already has a submission in the current SpiralWave (for 2-step E then P workflow)
    const existing = await prisma.evaluationSubmission.findFirst({
      where: {
        venueId: venue.id,
        userId: user.id,
        waveId: activeWave.id,
      },
      include: { answers: true },
    });

    let submissionId: number;

    if (existing && body.phase !== 'PAIRED') {
      submissionId = existing.id;
      await prisma.$transaction(async (tx) => {
        for (const ans of body.answers) {
          const prev = existing.answers.find((a) => a.questionId === ans.questionId);
          await tx.evaluationAnswer.upsert({
            where: {
              submissionId_questionId: {
                submissionId: existing.id,
                questionId: ans.questionId,
              },
            },
            create: {
              submissionId: existing.id,
              questionId: ans.questionId,
              expectationScore: ans.expectationScore ?? null,
              perceptionScore: ans.perceptionScore ?? null,
            },
            update: {
              expectationScore:
                ans.expectationScore !== undefined ? ans.expectationScore : prev?.expectationScore,
              perceptionScore:
                ans.perceptionScore !== undefined ? ans.perceptionScore : prev?.perceptionScore,
            },
          });
        }

        await tx.evaluationSubmission.update({
          where: { id: existing.id },
          data: {
            phase: 'PAIRED',
            status: initialStatus,
            demographicSnapshot: mergedDemo as Prisma.InputJsonValue,
            visitOccasion: body.visitOccasion ?? existing.visitOccasion,
            notesFa: body.notesFa ?? existing.notesFa,
            notesEn: body.notesEn ?? existing.notesEn,
          },
        });
      });
    } else {
      const created = await prisma.evaluationSubmission.create({
        data: {
          venueId: venue.id,
          userId: user.id,
          waveId: activeWave.id,
          evaluatorRole,
          phase: body.phase,
          status: initialStatus,
          demographicSnapshot: mergedDemo as Prisma.InputJsonValue,
          visitOccasion: body.visitOccasion ?? profile?.preferredOccasion ?? 'HANGOUT',
          notesFa: body.notesFa,
          notesEn: body.notesEn,
          reviewedById: initialStatus === 'APPROVED' ? user.id : null,
          reviewedAt: initialStatus === 'APPROVED' ? new Date() : null,
          answers: {
            create: body.answers.map((a) => ({
              questionId: a.questionId,
              expectationScore: a.expectationScore ?? null,
              perceptionScore: a.perceptionScore ?? null,
            })),
          },
        },
      });
      submissionId = created.id;
    }

    if (initialStatus === 'APPROVED') {
      await recalculateVenueSnapshot(venue.id);
    }

    const result = await prisma.evaluationSubmission.findUnique({
      where: { id: submissionId },
      include: {
        wave: true,
        _count: { select: { answers: true } },
      },
    });

    res.status(201).json({
      submission: result,
      autoApproved: initialStatus === 'APPROVED',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
