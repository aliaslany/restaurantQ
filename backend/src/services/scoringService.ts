import { prisma } from '../db/prisma.js';
import {
  computeVenueQualitySnapshot,
  type ComputedVenueQuality,
  type DimensionDefinition,
  type DomainScoringConfig,
  type EngineSubmissionInput,
} from '../engine/qualityEngine.js';

export async function recalculateVenueSnapshot(
  venueId: number
): Promise<ComputedVenueQuality | null> {
  const venue = await prisma.serviceVenue.findUnique({
    where: { id: venueId },
    include: {
      domain: {
        include: {
          dimensions: { orderBy: { orderIndex: 'asc' } },
          waves: { orderBy: { waveNumber: 'desc' }, take: 1 },
        },
      },
      category: {
        include: { dimensionWeights: true },
      },
      submissions: {
        where: { status: 'APPROVED' },
        include: {
          wave: true,
          answers: {
            include: { question: true },
          },
        },
      },
    },
  });

  if (!venue) return null;

  const config: DomainScoringConfig = {
    expertWeight: venue.domain.expertWeight,
    customerWeight: venue.domain.customerWeight,
    spiralDecayFactor: venue.domain.spiralDecayFactor,
    bayesianPriorStrength: venue.domain.bayesianPriorStrength,
    bayesianPriorMean: venue.domain.bayesianPriorMean,
  };

  const catWeightMap = new Map<number, number>();
  for (const cw of venue.category.dimensionWeights) {
    catWeightMap.set(cw.dimensionId, cw.weight);
  }

  const dimensions: DimensionDefinition[] = venue.domain.dimensions.map((d) => ({
    id: d.id,
    code: d.code,
    nameFa: d.nameFa,
    nameEn: d.nameEn,
    defaultWeight: d.defaultWeight,
    categoryWeight: catWeightMap.get(d.id),
  }));

  const latestWaveNumber = venue.domain.waves[0]?.waveNumber ?? 1;

  const submissions: EngineSubmissionInput[] = venue.submissions.map((sub) => ({
    id: sub.id,
    evaluatorRole: sub.evaluatorRole,
    waveId: sub.waveId,
    waveNumber: sub.wave.waveNumber,
    visitOccasion: sub.visitOccasion,
    demographicSnapshot:
      sub.demographicSnapshot && typeof sub.demographicSnapshot === 'object'
        ? (sub.demographicSnapshot as Record<string, unknown>)
        : null,
    answers: sub.answers.map((a) => ({
      questionId: a.questionId,
      dimensionId: a.question.dimensionId,
      questionWeight: a.question.weight,
      expectationScore: a.expectationScore,
      perceptionScore: a.perceptionScore,
    })),
  }));

  const computed = computeVenueQualitySnapshot(
    config,
    dimensions,
    submissions,
    latestWaveNumber
  );

  await prisma.$transaction(async (tx) => {
    await tx.venueQualitySnapshot.upsert({
      where: { venueId: venue.id },
      create: {
        venueId: venue.id,
        overallScore: computed.overallScore,
        rawCompositeScore: computed.rawCompositeScore,
        overallPerception: computed.overallPerception,
        overallExpectation: computed.overallExpectation,
        overallGap: computed.overallGap,
        grade: computed.grade,
        confidenceScore: computed.confidenceScore,
        auditBadge: computed.auditBadge,
        expertSubmissionCount: computed.expertSubmissionCount,
        customerSubmissionCount: computed.customerSubmissionCount,
        totalAnswersCount: computed.totalAnswersCount,
        expertScore: computed.expertScore,
        customerScore: computed.customerScore,
        calculatedAt: new Date(),
      },
      update: {
        overallScore: computed.overallScore,
        rawCompositeScore: computed.rawCompositeScore,
        overallPerception: computed.overallPerception,
        overallExpectation: computed.overallExpectation,
        overallGap: computed.overallGap,
        grade: computed.grade,
        confidenceScore: computed.confidenceScore,
        auditBadge: computed.auditBadge,
        expertSubmissionCount: computed.expertSubmissionCount,
        customerSubmissionCount: computed.customerSubmissionCount,
        totalAnswersCount: computed.totalAnswersCount,
        expertScore: computed.expertScore,
        customerScore: computed.customerScore,
        calculatedAt: new Date(),
      },
    });

    await tx.venueDimensionScore.deleteMany({ where: { venueId: venue.id } });
    if (computed.dimensionScores.length > 0) {
      await tx.venueDimensionScore.createMany({
        data: computed.dimensionScores.map((ds) => ({
          venueId: venue.id,
          dimensionId: ds.dimensionId,
          avgExpectation: ds.avgExpectation,
          avgPerception: ds.avgPerception,
          rawGap: ds.rawGap,
          normalizedScore: ds.normalizedScore,
          expertGap: ds.expertGap,
          customerGap: ds.customerGap,
          sampleCount: ds.sampleCount,
        })),
      });
    }

    await tx.venueWaveTrend.deleteMany({ where: { venueId: venue.id } });
    if (computed.waveTrends.length > 0) {
      await tx.venueWaveTrend.createMany({
        data: computed.waveTrends.map((wt) => ({
          venueId: venue.id,
          waveId: wt.waveId,
          normalizedScore: wt.normalizedScore,
          rawGap: wt.rawGap,
          avgPerception: wt.avgPerception,
          avgExpectation: wt.avgExpectation,
          submissionCount: wt.submissionCount,
        })),
      });
    }
  });

  return computed;
}

export async function recalculateDomainSnapshots(domainId?: number): Promise<number> {
  const venues = await prisma.serviceVenue.findMany({
    where: domainId ? { domainId } : undefined,
    select: { id: true },
  });

  for (const venue of venues) {
    await recalculateVenueSnapshot(venue.id);
  }
  return venues.length;
}
