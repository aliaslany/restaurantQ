import path from 'path';
import fs from 'fs';
import { Router } from 'express';
import { fileTypeFromBuffer } from 'file-type';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import {
  optionalAuth,
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  generateOwnerImprovementAdvisor,
  rankVenuesByQualityPreferences,
  type VenueCandidateForRanking,
} from '../engine/recommendationEngine.js';
import { recalculateVenueSnapshot } from '../services/scoringService.js';

const router = Router();

const suggestSchema = z.object({
  domainSlug: z.string().optional().default('foodcheck'),
  userLat: z.number().optional(),
  userLng: z.number().optional(),
  maxDistanceKm: z.number().positive().max(100).optional(),
  proximityWeight: z.number().min(0).max(5).optional(),
  valueWeight: z.number().min(0).max(5).optional(),
  dimensionWeights: z.record(z.number().min(0).max(5)).optional(),
  minOverallScore: z.number().min(0).max(100).optional(),
  categorySlug: z.string().optional(),
  priceTiers: z.array(z.number().int().min(1).max(4)).optional(),
  requireDelivery: z.boolean().optional(),
  requireTakeaway: z.boolean().optional(),
  requireDineIn: z.boolean().optional(),
  onlyExpertAudited: z.boolean().optional(),
  searchQuery: z.string().optional(),
});

const createVenueSchema = z.object({
  domainSlug: z.string().optional().default('foodcheck'),
  categoryId: z.coerce.number().int().positive(),
  nameFa: z.string().trim().min(2),
  nameEn: z.string().trim().min(2),
  descriptionFa: z.string().optional(),
  descriptionEn: z.string().optional(),
  latitude: z.coerce.number(),
  longitude: z.coerce.number(),
  cityFa: z.string().optional().default('تهران'),
  cityEn: z.string().optional().default('Tehran'),
  districtFa: z.string().optional(),
  districtEn: z.string().optional(),
  addressFa: z.string().optional(),
  addressEn: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  instagram: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string().optional(),
  openingTime: z.string().optional(),
  closingTime: z.string().optional(),
  workingDaysFa: z.string().optional(),
  workingDaysEn: z.string().optional(),
  hasDelivery: z.coerce.boolean().optional().default(false),
  hasTakeaway: z.coerce.boolean().optional().default(true),
  hasDineIn: z.coerce.boolean().optional().default(true),
  priceTier: z.coerce.number().int().min(1).max(4).optional().default(2),
});

function formatVenueSummary(v: {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  descriptionFa: string | null;
  descriptionEn: string | null;
  imagePath: string | null;
  latitude: number;
  longitude: number;
  cityFa: string;
  cityEn: string;
  districtFa: string | null;
  districtEn: string | null;
  addressFa: string | null;
  addressEn: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
  openingTime: string | null;
  closingTime: string | null;
  hasDelivery: boolean;
  hasTakeaway: boolean;
  hasDineIn: boolean;
  priceTier: number;
  viewCount: number;
  isVerified: boolean;
  isVisible: boolean;
  category: { id: number; slug: string; nameFa: string; nameEn: string };
  snapshot: {
    overallScore: number;
    rawCompositeScore: number;
    overallPerception: number;
    overallExpectation: number;
    overallGap: number;
    grade: string;
    confidenceScore: number;
    auditBadge: string;
    expertSubmissionCount: number;
    customerSubmissionCount: number;
    expertScore: number | null;
    customerScore: number | null;
  } | null;
  dimensionScores: Array<{
    avgExpectation: number;
    avgPerception: number;
    rawGap: number;
    normalizedScore: number;
    expertGap: number | null;
    customerGap: number | null;
    sampleCount: number;
    dimension: {
      id: number;
      code: string;
      nameFa: string;
      nameEn: string;
      modelOrigin: string;
    };
  }>;
}) {
  return {
    id: v.id,
    slug: v.slug,
    nameFa: v.nameFa,
    nameEn: v.nameEn,
    descriptionFa: v.descriptionFa,
    descriptionEn: v.descriptionEn,
    imageUrl: v.imagePath ? `/images/${v.imagePath}` : null,
    latitude: v.latitude,
    longitude: v.longitude,
    cityFa: v.cityFa,
    cityEn: v.cityEn,
    districtFa: v.districtFa,
    districtEn: v.districtEn,
    addressFa: v.addressFa,
    addressEn: v.addressEn,
    phone: v.phone,
    website: v.website,
    instagram: v.instagram,
    openingTime: v.openingTime,
    closingTime: v.closingTime,
    hasDelivery: v.hasDelivery,
    hasTakeaway: v.hasTakeaway,
    hasDineIn: v.hasDineIn,
    priceTier: v.priceTier,
    viewCount: v.viewCount,
    isVerified: v.isVerified,
    isVisible: v.isVisible,
    category: v.category,
    snapshot: v.snapshot,
    dimensionScores: v.dimensionScores.map((ds) => ({
      dimensionId: ds.dimension.id,
      code: ds.dimension.code,
      nameFa: ds.dimension.nameFa,
      nameEn: ds.dimension.nameEn,
      modelOrigin: ds.dimension.modelOrigin,
      avgExpectation: ds.avgExpectation,
      avgPerception: ds.avgPerception,
      rawGap: ds.rawGap,
      normalizedScore: ds.normalizedScore,
      expertGap: ds.expertGap,
      customerGap: ds.customerGap,
      sampleCount: ds.sampleCount,
    })),
  };
}

router.get('/', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const domainSlug = typeof req.query.domain === 'string' ? req.query.domain : 'foodcheck';
    const includeHidden = req.user?.role === 'ADMIN' && req.query.includeHidden === 'true';

    const venues = await prisma.serviceVenue.findMany({
      where: {
        domain: { slug: domainSlug },
        ...(includeHidden ? {} : { isVisible: true }),
      },
      include: {
        category: { select: { id: true, slug: true, nameFa: true, nameEn: true } },
        snapshot: true,
        dimensionScores: {
          include: {
            dimension: {
              select: { id: true, code: true, nameFa: true, nameEn: true, modelOrigin: true, orderIndex: true },
            },
          },
          orderBy: { dimension: { orderIndex: 'asc' } },
        },
      },
      orderBy: [{ snapshot: { overallScore: 'desc' } }, { id: 'asc' }],
    });

    res.json(venues.map(formatVenueSummary));
  } catch (err) {
    next(err);
  }
});

router.post('/suggest', async (req, res, next) => {
  try {
    const prefs = suggestSchema.parse(req.body ?? {});
    const venues = await prisma.serviceVenue.findMany({
      where: {
        domain: { slug: prefs.domainSlug },
        isVisible: true,
      },
      include: {
        category: { select: { id: true, slug: true, nameFa: true, nameEn: true } },
        snapshot: true,
        dimensionScores: {
          include: {
            dimension: {
              select: { id: true, code: true, nameFa: true, nameEn: true, modelOrigin: true, orderIndex: true },
            },
          },
          orderBy: { dimension: { orderIndex: 'asc' } },
        },
      },
    });

    const candidates: VenueCandidateForRanking[] = venues.map((v) => ({
      id: v.id,
      slug: v.slug,
      nameFa: v.nameFa,
      nameEn: v.nameEn,
      categorySlug: v.category.slug,
      categoryNameFa: v.category.nameFa,
      categoryNameEn: v.category.nameEn,
      latitude: v.latitude,
      longitude: v.longitude,
      priceTier: v.priceTier,
      hasDelivery: v.hasDelivery,
      hasTakeaway: v.hasTakeaway,
      hasDineIn: v.hasDineIn,
      overallScore: v.snapshot?.overallScore ?? 65,
      overallGap: v.snapshot?.overallGap ?? 0,
      confidenceScore: v.snapshot?.confidenceScore ?? 0,
      auditBadge: v.snapshot?.auditBadge ?? 'PROVISIONAL',
      grade: v.snapshot?.grade ?? 'B',
      dimensionScores: v.dimensionScores.map((ds) => ({
        code: ds.dimension.code,
        nameFa: ds.dimension.nameFa,
        nameEn: ds.dimension.nameEn,
        normalizedScore: ds.normalizedScore,
        rawGap: ds.rawGap,
        avgPerception: ds.avgPerception,
        avgExpectation: ds.avgExpectation,
      })),
    }));

    const ranked = rankVenuesByQualityPreferences(candidates, prefs);
    const venueMap = new Map(venues.map((v) => [v.id, formatVenueSummary(v)]));

    const items = ranked.map((r) => ({
      ...venueMap.get(r.venueId)!,
      suggestion: {
        matchScore: r.matchScore,
        qualityMatchComponent: r.qualityMatchComponent,
        proximityScore: r.proximityScore,
        distanceKm: r.distanceKm,
        estimatedDriveMinutes: r.estimatedDriveMinutes,
        reasonsFa: r.reasonsFa,
        reasonsEn: r.reasonsEn,
        warningsFa: r.warningsFa,
        warningsEn: r.warningsEn,
      },
    }));

    res.json({
      count: items.length,
      preferencesApplied: prefs,
      items,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/compare', async (req, res, next) => {
  try {
    const rawIds = typeof req.query.ids === 'string' ? req.query.ids : '';
    const ids = rawIds
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 4);

    if (ids.length === 0) {
      res.json([]);
      return;
    }

    const venues = await prisma.serviceVenue.findMany({
      where: { id: { in: ids }, isVisible: true },
      include: {
        category: { select: { id: true, slug: true, nameFa: true, nameEn: true } },
        snapshot: true,
        dimensionScores: {
          include: {
            dimension: {
              select: { id: true, code: true, nameFa: true, nameEn: true, modelOrigin: true, orderIndex: true },
            },
          },
          orderBy: { dimension: { orderIndex: 'asc' } },
        },
        waveTrends: {
          include: { wave: true },
          orderBy: { wave: { waveNumber: 'asc' } },
        },
      },
    });

    res.json(
      venues.map((v) => ({
        ...formatVenueSummary(v),
        waveTrends: v.waveTrends.map((wt) => ({
          waveId: wt.waveId,
          waveNumber: wt.wave.waveNumber,
          waveNameFa: wt.wave.nameFa,
          waveNameEn: wt.wave.nameEn,
          normalizedScore: wt.normalizedScore,
          rawGap: wt.rawGap,
          avgPerception: wt.avgPerception,
          avgExpectation: wt.avgExpectation,
          submissionCount: wt.submissionCount,
        })),
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.get('/:idOrSlug', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const rawParam = String(req.params.idOrSlug);
    const numericId = Number(rawParam);
    const whereClause =
      Number.isInteger(numericId) && numericId > 0
        ? { id: numericId }
        : { slug: rawParam };

    const venue = await prisma.serviceVenue.findUnique({
      where: whereClause,
      include: {
        category: { select: { id: true, slug: true, nameFa: true, nameEn: true } },
        owner: { select: { id: true, fullname: true, username: true } },
        menuItems: { orderBy: [{ isSignature: 'desc' }, { id: 'asc' }] },
        snapshot: true,
        dimensionScores: {
          include: {
            dimension: {
              select: { id: true, code: true, nameFa: true, nameEn: true, modelOrigin: true, orderIndex: true },
            },
          },
          orderBy: { dimension: { orderIndex: 'asc' } },
        },
        waveTrends: {
          include: { wave: true },
          orderBy: { wave: { waveNumber: 'asc' } },
        },
        comments: {
          where: { status: 'APPROVED' },
          include: { author: { select: { id: true, fullname: true, role: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!venue) {
      throw new AppError(404, 'Venue not found');
    }

    if (!venue.isVisible && req.user?.role !== 'ADMIN' && req.user?.id !== venue.ownerId) {
      throw new AppError(404, 'Venue not found');
    }

    await prisma.serviceVenue.update({
      where: { id: venue.id },
      data: { viewCount: { increment: 1 } },
    });

    const summary = formatVenueSummary({
      ...venue,
      viewCount: venue.viewCount + 1,
    });

    const advisor = generateOwnerImprovementAdvisor(
      summary.dimensionScores.map((d) => ({
        code: d.code,
        nameFa: d.nameFa,
        nameEn: d.nameEn,
        rawGap: d.rawGap,
        normalizedScore: d.normalizedScore,
      }))
    );

    res.json({
      ...summary,
      workingDaysFa: venue.workingDaysFa,
      workingDaysEn: venue.workingDaysEn,
      whatsapp: venue.whatsapp,
      email: venue.email,
      owner: venue.owner,
      menuItems: venue.menuItems,
      waveTrends: venue.waveTrends.map((wt) => ({
        waveId: wt.waveId,
        waveNumber: wt.wave.waveNumber,
        waveNameFa: wt.wave.nameFa,
        waveNameEn: wt.wave.nameEn,
        normalizedScore: wt.normalizedScore,
        rawGap: wt.rawGap,
        avgPerception: wt.avgPerception,
        avgExpectation: wt.avgExpectation,
        submissionCount: wt.submissionCount,
      })),
      comments: venue.comments,
      improvementAdvisor: advisor,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRoles('OWNER', 'ADMIN'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const body = createVenueSchema.parse(req.body);
      const domain = await prisma.serviceDomain.findUnique({
        where: { slug: body.domainSlug },
      });
      if (!domain) {
        throw new AppError(404, 'Service domain not found');
      }

      let imagePath: string | null = null;
      const uploaded = req.files?.image;
      if (uploaded && !Array.isArray(uploaded)) {
        const buffer = Buffer.from(uploaded.data);
        const type = await fileTypeFromBuffer(buffer);
        if (!type || !['jpg', 'jpeg', 'png', 'webp'].includes(type.ext)) {
          throw new AppError(400, 'Unsupported image file format');
        }
        if (uploaded.size > 5 * 1024 * 1024) {
          throw new AppError(400, 'Image size must be under 5MB');
        }
        const fileName = `venue-${Date.now()}.${type.ext}`;
        const destDir = path.resolve(process.cwd(), 'public', 'images');
        fs.mkdirSync(destDir, { recursive: true });
        fs.writeFileSync(path.join(destDir, fileName), buffer);
        imagePath = fileName;
      }

      const baseSlug = body.nameEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const slug = `${baseSlug || 'venue'}-${Date.now().toString().slice(-5)}`;

      const created = await prisma.serviceVenue.create({
        data: {
          domainId: domain.id,
          categoryId: body.categoryId,
          ownerId: req.user!.id,
          slug,
          nameFa: body.nameFa,
          nameEn: body.nameEn,
          descriptionFa: body.descriptionFa,
          descriptionEn: body.descriptionEn,
          imagePath,
          latitude: body.latitude,
          longitude: body.longitude,
          cityFa: body.cityFa,
          cityEn: body.cityEn,
          districtFa: body.districtFa,
          districtEn: body.districtEn,
          addressFa: body.addressFa,
          addressEn: body.addressEn,
          phone: body.phone,
          website: body.website,
          instagram: body.instagram,
          whatsapp: body.whatsapp,
          email: body.email,
          openingTime: body.openingTime,
          closingTime: body.closingTime,
          workingDaysFa: body.workingDaysFa,
          workingDaysEn: body.workingDaysEn,
          hasDelivery: body.hasDelivery,
          hasTakeaway: body.hasTakeaway,
          hasDineIn: body.hasDineIn,
          priceTier: body.priceTier,
          isVisible: req.user!.role === 'ADMIN',
          isVerified: req.user!.role === 'ADMIN',
        },
      });

      await recalculateVenueSnapshot(created.id);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  requireAuth,
  requireRoles('OWNER', 'ADMIN'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = Number(req.params.id);
      const existing = await prisma.serviceVenue.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, 'Venue not found');
      }
      if (req.user!.role !== 'ADMIN' && existing.ownerId !== req.user!.id) {
        throw new AppError(403, 'You can only update your own venue');
      }

      const patchSchema = z.object({
        nameFa: z.string().min(2).optional(),
        nameEn: z.string().min(2).optional(),
        descriptionFa: z.string().optional(),
        descriptionEn: z.string().optional(),
        phone: z.string().optional(),
        openingTime: z.string().optional(),
        closingTime: z.string().optional(),
        hasDelivery: z.boolean().optional(),
        hasTakeaway: z.boolean().optional(),
        hasDineIn: z.boolean().optional(),
        priceTier: z.number().int().min(1).max(4).optional(),
        isVisible: z.boolean().optional(),
        isVerified: z.boolean().optional(),
      });

      const body = patchSchema.parse(req.body);
      if (req.user!.role !== 'ADMIN') {
        delete body.isVisible;
        delete body.isVerified;
      }

      const updated = await prisma.serviceVenue.update({
        where: { id },
        data: body,
      });

      res.json(updated);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
