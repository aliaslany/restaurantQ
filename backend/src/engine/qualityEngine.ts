export type EvaluatorRole = 'CUSTOMER' | 'EXPERT' | 'OWNER' | 'ADMIN';
export type AuditBadgeType = 'EXPERT_AUDITED' | 'COMMUNITY_VERIFIED' | 'PROVISIONAL';
export type QualityGrade = 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D';

export interface DomainScoringConfig {
  expertWeight: number;
  customerWeight: number;
  spiralDecayFactor: number;
  bayesianPriorStrength: number;
  bayesianPriorMean: number;
}

export interface DimensionDefinition {
  id: number;
  code: string;
  nameFa: string;
  nameEn: string;
  defaultWeight: number;
  categoryWeight?: number;
}

export interface EngineAnswerInput {
  questionId: number;
  dimensionId: number;
  questionWeight: number;
  expectationScore: number | null;
  perceptionScore: number | null;
}

export interface EngineSubmissionInput {
  id: number;
  evaluatorRole: EvaluatorRole;
  waveId: number;
  waveNumber: number;
  visitOccasion?: string | null;
  demographicSnapshot?: Record<string, unknown> | null;
  answers: EngineAnswerInput[];
}

export interface ComputedDimensionScore {
  dimensionId: number;
  code: string;
  nameFa: string;
  nameEn: string;
  avgExpectation: number;
  avgPerception: number;
  rawGap: number;
  normalizedScore: number;
  expertGap: number | null;
  customerGap: number | null;
  sampleCount: number;
}

export interface ComputedWaveTrend {
  waveId: number;
  waveNumber: number;
  normalizedScore: number;
  rawGap: number;
  avgPerception: number;
  avgExpectation: number;
  submissionCount: number;
}

export interface ComputedVenueQuality {
  overallScore: number;
  rawCompositeScore: number;
  overallPerception: number;
  overallExpectation: number;
  overallGap: number;
  grade: QualityGrade;
  confidenceScore: number;
  auditBadge: AuditBadgeType;
  expertSubmissionCount: number;
  customerSubmissionCount: number;
  totalAnswersCount: number;
  expertScore: number | null;
  customerScore: number | null;
  dimensionScores: ComputedDimensionScore[];
  waveTrends: ComputedWaveTrend[];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Converts Perceived Score (1..5) and Gap-5 (P - E in -4..+4) into a 0..100 index.
 * Combines 65% absolute perceived quality with 35% expectation-fulfillment (Gap-5),
 * resolving the classic SERVQUAL paradox where low-expectation / low-perception
 * ties with high-expectation / high-perception at Gap = 0.
 */
export function computeNormalizedQualityScore(avgPerception: number, rawGap: number): number {
  const perceptionPct = ((clamp(avgPerception, 1, 5) - 1) / 4) * 100;
  const gapPct = ((clamp(rawGap, -4, 4) + 4) / 8) * 100;
  return roundTo(clamp(0.65 * perceptionPct + 0.35 * gapPct, 0, 100), 1);
}

export function scoreToGrade(score: number): QualityGrade {
  if (score >= 86) return 'A+';
  if (score >= 78) return 'A';
  if (score >= 70) return 'B+';
  if (score >= 62) return 'B';
  if (score >= 52) return 'C';
  return 'D';
}

interface WeightedAccumulator {
  expWeightedSum: number;
  expWeightTotal: number;
  percWeightedSum: number;
  percWeightTotal: number;
  gapWeightedSum: number;
  gapWeightTotal: number;
  recencySum: number;
  count: number;
}

function createAccumulator(): WeightedAccumulator {
  return {
    expWeightedSum: 0,
    expWeightTotal: 0,
    percWeightedSum: 0,
    percWeightTotal: 0,
    gapWeightedSum: 0,
    gapWeightTotal: 0,
    recencySum: 0,
    count: 0,
  };
}

function addAnswerToAccumulator(
  acc: WeightedAccumulator,
  answer: EngineAnswerInput,
  weight: number,
  recency = 1.0
): void {
  const hasExp = typeof answer.expectationScore === 'number';
  const hasPerc = typeof answer.perceptionScore === 'number';
  if (!hasExp && !hasPerc) return;

  if (hasExp) {
    acc.expWeightedSum += (answer.expectationScore as number) * weight;
    acc.expWeightTotal += weight;
  }
  if (hasPerc) {
    acc.percWeightedSum += (answer.perceptionScore as number) * weight;
    acc.percWeightTotal += weight;
  }
  if (hasExp && hasPerc) {
    const gap = (answer.perceptionScore as number) - (answer.expectationScore as number);
    acc.gapWeightedSum += gap * weight;
    acc.gapWeightTotal += weight;
  }
  acc.recencySum += recency;
  acc.count += 1;
}

function summarizeAccumulator(acc: WeightedAccumulator): {
  avgE: number | null;
  avgP: number | null;
  avgG: number | null;
  avgRecency: number;
} {
  const avgE = acc.expWeightTotal > 0 ? acc.expWeightedSum / acc.expWeightTotal : null;
  const avgP = acc.percWeightTotal > 0 ? acc.percWeightedSum / acc.percWeightTotal : null;
  let avgG: number | null = null;
  if (acc.gapWeightTotal > 0) {
    avgG = acc.gapWeightedSum / acc.gapWeightTotal;
  } else if (avgE !== null && avgP !== null) {
    avgG = avgP - avgE;
  }
  const avgRecency = acc.count > 0 ? acc.recencySum / acc.count : 1.0;
  return { avgE, avgP, avgG, avgRecency };
}

function getDemographicCalibrationMultiplier(
  demographicSnapshot?: Record<string, unknown> | null
): number {
  if (!demographicSnapshot) return 1.0;
  let multiplier = 1.0;
  // Evaluators with detailed socio-demographic context provide slightly higher signal clarity
  const populatedKeys = Object.values(demographicSnapshot).filter(
    (v) => v !== null && v !== undefined && v !== '' && v !== 'UNSPECIFIED'
  ).length;
  if (populatedKeys >= 3) {
    multiplier += 0.1;
  }
  return multiplier;
}

/**
 * Pure scientific scoring calculation implementing:
 * - SERVQUAL / DINESERV / FAMM / Cultural Gap-5 (P - E)
 * - Spiral periodic wave decay (newer evaluation waves weigh more)
 * - Expert Mystery Shopper vs Customer authority weighting
 * - Socio-demographic calibration bonus
 * - Empirical Bayesian confidence shrinkage for fair ranking
 */
export function computeVenueQualitySnapshot(
  config: DomainScoringConfig,
  dimensions: DimensionDefinition[],
  submissions: EngineSubmissionInput[],
  latestWaveNumber?: number
): ComputedVenueQuality {
  if (dimensions.length === 0) {
    return {
      overallScore: roundTo(config.bayesianPriorMean, 1),
      rawCompositeScore: roundTo(config.bayesianPriorMean, 1),
      overallPerception: 3.0,
      overallExpectation: 3.0,
      overallGap: 0,
      grade: scoreToGrade(config.bayesianPriorMean),
      confidenceScore: 0,
      auditBadge: 'PROVISIONAL',
      expertSubmissionCount: 0,
      customerSubmissionCount: 0,
      totalAnswersCount: 0,
      expertScore: null,
      customerScore: null,
      dimensionScores: [],
      waveTrends: [],
    };
  }

  const maxWave =
    latestWaveNumber ??
    submissions.reduce((acc, s) => Math.max(acc, s.waveNumber), 1);

  const expertSubs = submissions.filter(
    (s) => s.evaluatorRole === 'EXPERT' || s.evaluatorRole === 'ADMIN'
  );
  const customerSubs = submissions.filter(
    (s) => s.evaluatorRole !== 'EXPERT' && s.evaluatorRole !== 'ADMIN'
  );

  // Accumulators per dimension for Expert and Customer pools
  const expertDimMap = new Map<number, WeightedAccumulator>();
  const customerDimMap = new Map<number, WeightedAccumulator>();
  const waveMap = new Map<
    number,
    { waveId: number; waveNumber: number; submissionIds: Set<number>; acc: WeightedAccumulator }
  >();

  for (const dim of dimensions) {
    expertDimMap.set(dim.id, createAccumulator());
    customerDimMap.set(dim.id, createAccumulator());
  }

  let totalAnswersCount = 0;

  for (const sub of submissions) {
    const isExpert = sub.evaluatorRole === 'EXPERT' || sub.evaluatorRole === 'ADMIN';
    const waveDelta = Math.max(0, maxWave - sub.waveNumber);
    const spiralWeight = Math.pow(clamp(config.spiralDecayFactor, 0.2, 1.0), waveDelta);
    const demoMultiplier = getDemographicCalibrationMultiplier(sub.demographicSnapshot);

    if (!waveMap.has(sub.waveId)) {
      waveMap.set(sub.waveId, {
        waveId: sub.waveId,
        waveNumber: sub.waveNumber,
        submissionIds: new Set<number>(),
        acc: createAccumulator(),
      });
    }
    const waveEntry = waveMap.get(sub.waveId)!;
    waveEntry.submissionIds.add(sub.id);

    for (const ans of sub.answers) {
      const targetMap = isExpert ? expertDimMap : customerDimMap;
      const dimAcc = targetMap.get(ans.dimensionId);
      if (!dimAcc) continue;

      const weight = Math.max(0.1, ans.questionWeight) * spiralWeight * demoMultiplier;
      addAnswerToAccumulator(dimAcc, ans, weight, spiralWeight);

      const waveRoleWeight = (isExpert ? 1.5 : 1.0) * Math.max(0.1, ans.questionWeight);
      addAnswerToAccumulator(waveEntry.acc, ans, waveRoleWeight, spiralWeight);

      if (ans.expectationScore !== null || ans.perceptionScore !== null) {
        totalAnswersCount += 1;
      }
    }
  }

  const totalRoleWeight = Math.max(0.01, config.expertWeight + config.customerWeight);
  const normExpertW = config.expertWeight / totalRoleWeight;
  const normCustomerW = config.customerWeight / totalRoleWeight;

  const dimensionScores: ComputedDimensionScore[] = [];
  let weightedScoreSum = 0;
  let weightedScoreDenom = 0;
  let weightedPerceptionSum = 0;
  let weightedExpectationSum = 0;
  let weightedGapSum = 0;

  let expertDimWeightedSum = 0;
  let expertDimWeightDenom = 0;
  let customerDimWeightedSum = 0;
  let customerDimWeightDenom = 0;

  for (const dim of dimensions) {
    const expSummary = summarizeAccumulator(expertDimMap.get(dim.id)!);
    const custSummary = summarizeAccumulator(customerDimMap.get(dim.id)!);

    const hasExpert = expSummary.avgP !== null || expSummary.avgE !== null;
    const hasCustomer = custSummary.avgP !== null || custSummary.avgE !== null;

    const expertDimCount = expertDimMap.get(dim.id)!.count;
    const customerDimCount = customerDimMap.get(dim.id)!.count;
    const sampleCount = expertDimCount + customerDimCount;

    if (!hasExpert && !hasCustomer) {
      continue;
    }

    const fallbackE = expSummary.avgE ?? custSummary.avgE ?? 3.5;
    const fallbackP = expSummary.avgP ?? custSummary.avgP ?? 3.5;

    let combinedE: number;
    let combinedP: number;
    if (hasExpert && hasCustomer) {
      const expE = expSummary.avgE ?? fallbackE;
      const custE = custSummary.avgE ?? fallbackE;
      const expP = expSummary.avgP ?? fallbackP;
      const custP = custSummary.avgP ?? fallbackP;
      const recencyExpW = normExpertW * expSummary.avgRecency;
      const recencyCustW = normCustomerW * custSummary.avgRecency;
      const recencySum = Math.max(0.001, recencyExpW + recencyCustW);
      combinedE = (recencyExpW * expE + recencyCustW * custE) / recencySum;
      combinedP = (recencyExpW * expP + recencyCustW * custP) / recencySum;
    } else if (hasExpert) {
      combinedE = expSummary.avgE ?? 3.5;
      combinedP = expSummary.avgP ?? combinedE;
    } else {
      combinedE = custSummary.avgE ?? 3.5;
      combinedP = custSummary.avgP ?? combinedE;
    }

    const rawGap = combinedP - combinedE;
    const normalizedScore = computeNormalizedQualityScore(combinedP, rawGap);
    const dimWeight = Math.max(0.1, dim.categoryWeight ?? dim.defaultWeight);

    dimensionScores.push({
      dimensionId: dim.id,
      code: dim.code,
      nameFa: dim.nameFa,
      nameEn: dim.nameEn,
      avgExpectation: roundTo(combinedE, 2),
      avgPerception: roundTo(combinedP, 2),
      rawGap: roundTo(rawGap, 2),
      normalizedScore,
      expertGap: expSummary.avgG !== null ? roundTo(expSummary.avgG, 2) : null,
      customerGap: custSummary.avgG !== null ? roundTo(custSummary.avgG, 2) : null,
      sampleCount,
    });

    weightedScoreSum += normalizedScore * dimWeight;
    weightedPerceptionSum += combinedP * dimWeight;
    weightedExpectationSum += combinedE * dimWeight;
    weightedGapSum += rawGap * dimWeight;
    weightedScoreDenom += dimWeight;

    if (hasExpert && expSummary.avgP !== null) {
      const eGap = expSummary.avgG ?? (expSummary.avgP - (expSummary.avgE ?? expSummary.avgP));
      expertDimWeightedSum += computeNormalizedQualityScore(expSummary.avgP, eGap) * dimWeight;
      expertDimWeightDenom += dimWeight;
    }
    if (hasCustomer && custSummary.avgP !== null) {
      const cGap = custSummary.avgG ?? (custSummary.avgP - (custSummary.avgE ?? custSummary.avgP));
      customerDimWeightedSum += computeNormalizedQualityScore(custSummary.avgP, cGap) * dimWeight;
      customerDimWeightDenom += dimWeight;
    }
  }

  const rawCompositeScore =
    weightedScoreDenom > 0
      ? roundTo(weightedScoreSum / weightedScoreDenom, 1)
      : roundTo(config.bayesianPriorMean, 1);

  const overallPerception =
    weightedScoreDenom > 0 ? roundTo(weightedPerceptionSum / weightedScoreDenom, 2) : 3.0;
  const overallExpectation =
    weightedScoreDenom > 0 ? roundTo(weightedExpectationSum / weightedScoreDenom, 2) : 3.0;
  const overallGap =
    weightedScoreDenom > 0 ? roundTo(weightedGapSum / weightedScoreDenom, 2) : 0;

  // Empirical Bayes Shrinkage: prevents 1-review outliers from dominating verified venues
  const effectiveSampleSize = expertSubs.length * 3.0 + customerSubs.length * 1.0;
  const overallScore =
    effectiveSampleSize > 0
      ? roundTo(
          (effectiveSampleSize * rawCompositeScore +
            config.bayesianPriorStrength * config.bayesianPriorMean) /
            (effectiveSampleSize + config.bayesianPriorStrength),
          1
        )
      : roundTo(config.bayesianPriorMean, 1);

  // Confidence saturates smoothly at ~18 effective evaluation units (e.g., 3 expert audits + 9 customers)
  const confidenceScore = roundTo(Math.min(100, (effectiveSampleSize / 18) * 100), 0);

  let auditBadge: AuditBadgeType = 'PROVISIONAL';
  if (expertSubs.length >= 1) {
    auditBadge = 'EXPERT_AUDITED';
  } else if (customerSubs.length >= 3) {
    auditBadge = 'COMMUNITY_VERIFIED';
  }

  const waveTrends: ComputedWaveTrend[] = Array.from(waveMap.values())
    .sort((a, b) => a.waveNumber - b.waveNumber)
    .map((entry) => {
      const sum = summarizeAccumulator(entry.acc);
      const avgP = sum.avgP ?? 3.0;
      const avgE = sum.avgE ?? avgP;
      const rawGap = sum.avgG ?? avgP - avgE;
      return {
        waveId: entry.waveId,
        waveNumber: entry.waveNumber,
        normalizedScore: computeNormalizedQualityScore(avgP, rawGap),
        rawGap: roundTo(rawGap, 2),
        avgPerception: roundTo(avgP, 2),
        avgExpectation: roundTo(avgE, 2),
        submissionCount: entry.submissionIds.size,
      };
    });

  return {
    overallScore,
    rawCompositeScore,
    overallPerception,
    overallExpectation,
    overallGap,
    grade: scoreToGrade(overallScore),
    confidenceScore,
    auditBadge,
    expertSubmissionCount: expertSubs.length,
    customerSubmissionCount: customerSubs.length,
    totalAnswersCount,
    expertScore:
      expertDimWeightDenom > 0 ? roundTo(expertDimWeightedSum / expertDimWeightDenom, 1) : null,
    customerScore:
      customerDimWeightDenom > 0 ? roundTo(customerDimWeightedSum / customerDimWeightDenom, 1) : null,
    dimensionScores,
    waveTrends,
  };
}
