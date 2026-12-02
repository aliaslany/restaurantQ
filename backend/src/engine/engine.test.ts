import { describe, expect, it } from 'vitest';
import {
  computeNormalizedQualityScore,
  computeVenueQualitySnapshot,
  type DimensionDefinition,
  type DomainScoringConfig,
  type EngineSubmissionInput,
} from './qualityEngine.js';
import {
  distanceToProximityScore,
  generateOwnerImprovementAdvisor,
  haversineDistanceKm,
  rankVenuesByQualityPreferences,
} from './recommendationEngine.js';

const baseConfig: DomainScoringConfig = {
  expertWeight: 0.65,
  customerWeight: 0.35,
  spiralDecayFactor: 0.78,
  bayesianPriorStrength: 5,
  bayesianPriorMean: 68,
};

const sampleDims: DimensionDefinition[] = [
  { id: 1, code: 'TANGIBLES', nameFa: 'ملموسات', nameEn: 'Tangibles', defaultWeight: 1 },
  { id: 2, code: 'RESPONSIVENESS', nameFa: 'پاسخ‌گویی', nameEn: 'Responsiveness', defaultWeight: 1.2 },
  { id: 3, code: 'FOOD_QUALITY', nameFa: 'کیفیت غذا', nameEn: 'Food Quality', defaultWeight: 1.3 },
];

describe('Quality Engine (SERVQUAL Gap-5 + Spiral + Bayesian)', () => {
  it('resolves the Gap=0 paradox between low-low and high-high ratings', () => {
    const lowLow = computeNormalizedQualityScore(1.5, 0);
    const highHigh = computeNormalizedQualityScore(4.8, 0);
    const delighted = computeNormalizedQualityScore(4.8, 1.5);
    expect(highHigh).toBeGreaterThan(lowLow + 45);
    expect(delighted).toBeGreaterThan(highHigh);
  });

  it('weights expert mystery shoppers and newer spiral waves more heavily', () => {
    const submissions: EngineSubmissionInput[] = [
      {
        id: 1,
        evaluatorRole: 'CUSTOMER',
        waveId: 1,
        waveNumber: 1,
        answers: [
          { questionId: 1, dimensionId: 1, questionWeight: 1, expectationScore: 4, perceptionScore: 3 },
          { questionId: 2, dimensionId: 2, questionWeight: 1, expectationScore: 4, perceptionScore: 3 },
        ],
      },
      {
        id: 2,
        evaluatorRole: 'EXPERT',
        waveId: 2,
        waveNumber: 2,
        demographicSnapshot: { gender: 'FEMALE', ageGroup: 'AGE_25_34', visitPurpose: 'FAMILY' },
        answers: [
          { questionId: 1, dimensionId: 1, questionWeight: 1, expectationScore: 3, perceptionScore: 5 },
          { questionId: 2, dimensionId: 2, questionWeight: 1, expectationScore: 4, perceptionScore: 5 },
        ],
      },
    ];

    const result = computeVenueQualitySnapshot(baseConfig, sampleDims, submissions, 2);
    const sameWaveResult = computeVenueQualitySnapshot(
      baseConfig,
      sampleDims,
      submissions.map((s) => ({ ...s, waveNumber: 2 })),
      2
    );
    expect(result.auditBadge).toBe('EXPERT_AUDITED');
    expect(result.expertScore!).toBeGreaterThan(result.customerScore!);
    expect(result.overallGap).toBeGreaterThan(0);
    // Stale wave-1 customer pulls less when wave-2 exists compared to equal-wave
    expect(result.overallPerception).toBeGreaterThan(sameWaveResult.overallPerception);
    expect(result.waveTrends).toHaveLength(2);
    expect(result.waveTrends[1].normalizedScore).toBeGreaterThan(result.waveTrends[0].normalizedScore);
  });

  it('applies empirical Bayes shrinkage to protect against single-review outliers', () => {
    const singlePerfect: EngineSubmissionInput[] = [
      {
        id: 10,
        evaluatorRole: 'CUSTOMER',
        waveId: 1,
        waveNumber: 1,
        answers: [
          { questionId: 1, dimensionId: 1, questionWeight: 1, expectationScore: 1, perceptionScore: 5 },
        ],
      },
    ];

    const wellVerified = Array.from({ length: 8 }, (_, idx): EngineSubmissionInput => ({
      id: 20 + idx,
      evaluatorRole: idx < 2 ? 'EXPERT' : 'CUSTOMER',
      waveId: 1,
      waveNumber: 1,
      answers: [
        { questionId: 1, dimensionId: 1, questionWeight: 1, expectationScore: 4, perceptionScore: 5 },
        { questionId: 2, dimensionId: 2, questionWeight: 1, expectationScore: 4, perceptionScore: 4 },
      ],
    }));

    const singleSnap = computeVenueQualitySnapshot(baseConfig, sampleDims, singlePerfect, 1);
    const verifiedSnap = computeVenueQualitySnapshot(baseConfig, sampleDims, wellVerified, 1);

    expect(singleSnap.rawCompositeScore).toBe(100);
    // Shrinkage pulls single review back toward prior (68)
    expect(singleSnap.overallScore).toBeLessThan(76);
    expect(verifiedSnap.overallScore).toBeGreaterThan(singleSnap.overallScore);
    expect(verifiedSnap.confidenceScore).toBeGreaterThan(singleSnap.confidenceScore);
  });
});

describe('Recommendation Engine & Owner Advisor', () => {
  it('computes accurate Haversine distance and proximity decay', () => {
    const dist = haversineDistanceKm(35.7037, 51.4122, 35.7021, 51.4055);
    expect(dist).toBeGreaterThan(0.4);
    expect(dist).toBeLessThan(1.0);
    expect(distanceToProximityScore(0.3, 5)).toBeGreaterThan(distanceToProximityScore(4.0, 5));
  });

  it('ranks venues according to personalized dimension weights and explains matches', () => {
    const ranked = rankVenuesByQualityPreferences(
      [
        {
          id: 1,
          slug: 'cafe-a',
          nameFa: 'کافه الف',
          nameEn: 'Cafe A',
          categorySlug: 'cafe',
          categoryNameFa: 'کافی شاپ',
          categoryNameEn: 'Cafe',
          latitude: 35.703,
          longitude: 51.41,
          priceTier: 2,
          hasDelivery: false,
          hasTakeaway: true,
          hasDineIn: true,
          overallScore: 76,
          overallGap: 0.2,
          confidenceScore: 80,
          auditBadge: 'EXPERT_AUDITED',
          grade: 'B+',
          dimensionScores: [
            {
              code: 'FOOD_QUALITY',
              nameFa: 'کیفیت غذا',
              nameEn: 'Food Quality',
              normalizedScore: 92,
              rawGap: 0.8,
              avgPerception: 4.8,
              avgExpectation: 4.0,
            },
            {
              code: 'RESPONSIVENESS',
              nameFa: 'پاسخ‌گویی',
              nameEn: 'Responsiveness',
              normalizedScore: 55,
              rawGap: -0.9,
              avgPerception: 3.1,
              avgExpectation: 4.0,
            },
          ],
        },
        {
          id: 2,
          slug: 'fast-b',
          nameFa: 'فست فود ب',
          nameEn: 'Fast Food B',
          categorySlug: 'fast-food',
          categoryNameFa: 'فست فود',
          categoryNameEn: 'Fast Food',
          latitude: 35.704,
          longitude: 51.412,
          priceTier: 1,
          hasDelivery: true,
          hasTakeaway: true,
          hasDineIn: true,
          overallScore: 77,
          overallGap: 0.1,
          confidenceScore: 80,
          auditBadge: 'COMMUNITY_VERIFIED',
          grade: 'B+',
          dimensionScores: [
            {
              code: 'FOOD_QUALITY',
              nameFa: 'کیفیت غذا',
              nameEn: 'Food Quality',
              normalizedScore: 65,
              rawGap: -0.2,
              avgPerception: 3.6,
              avgExpectation: 3.8,
            },
            {
              code: 'RESPONSIVENESS',
              nameFa: 'پاسخ‌گویی',
              nameEn: 'Responsiveness',
              normalizedScore: 90,
              rawGap: 0.7,
              avgPerception: 4.7,
              avgExpectation: 4.0,
            },
          ],
        },
      ],
      {
        userLat: 35.7037,
        userLng: 51.4122,
        dimensionWeights: { FOOD_QUALITY: 5, RESPONSIVENESS: 1 },
      }
    );

    expect(ranked[0].venueId).toBe(1);
    expect(ranked[0].reasonsEn.some((r) => r.includes('Food Quality'))).toBe(true);
    expect(ranked[0].warningsEn.some((w) => w.includes('Responsiveness'))).toBe(true);
  });

  it('generates prioritized owner improvement advisor actions', () => {
    const recs = generateOwnerImprovementAdvisor([
      { code: 'TANGIBLES', nameFa: 'ملموسات', nameEn: 'Tangibles', rawGap: 0.4, normalizedScore: 82 },
      { code: 'RESPONSIVENESS', nameFa: 'پاسخ‌گویی', nameEn: 'Responsiveness', rawGap: -0.9, normalizedScore: 54 },
    ]);

    expect(recs[0].dimensionCode).toBe('RESPONSIVENESS');
    expect(recs[0].priority).toBe('HIGH');
    expect(recs[1].priority).toBe('STRENGTH');
  });
});
