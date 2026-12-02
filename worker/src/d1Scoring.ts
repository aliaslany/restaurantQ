import {
  computeVenueQualitySnapshot,
  type ComputedVenueQuality,
  type DimensionDefinition,
  type DomainScoringConfig,
  type EngineSubmissionInput,
  type EvaluatorRole,
} from './engine/qualityEngine.js';

export async function recalculateVenueSnapshotD1(
  db: D1Database,
  venueId: number
): Promise<ComputedVenueQuality | null> {
  const venue = await db
    .prepare('SELECT id, domainId, categoryId FROM ServiceVenue WHERE id = ?')
    .bind(venueId)
    .first<{ id: number; domainId: number; categoryId: number }>();

  if (!venue) return null;

  const domain = await db
    .prepare(
      'SELECT expertWeight, customerWeight, spiralDecayFactor, bayesianPriorStrength, bayesianPriorMean FROM ServiceDomain WHERE id = ?'
    )
    .bind(venue.domainId)
    .first<DomainScoringConfig>();
  if (!domain) return null;

  const dimsRes = await db
    .prepare(
      `SELECT d.id, d.code, d.nameFa, d.nameEn, d.defaultWeight, cw.weight AS categoryWeight
       FROM QualityDimension d
       LEFT JOIN CategoryDimensionWeight cw ON cw.dimensionId = d.id AND cw.categoryId = ?
       WHERE d.domainId = ?
       ORDER BY d.orderIndex ASC`
    )
    .bind(venue.categoryId, venue.domainId)
    .all<{
      id: number;
      code: string;
      nameFa: string;
      nameEn: string;
      defaultWeight: number;
      categoryWeight: number | null;
    }>();

  const dimensions: DimensionDefinition[] = (dimsRes.results || []).map((d) => ({
    id: d.id,
    code: d.code,
    nameFa: d.nameFa,
    nameEn: d.nameEn,
    defaultWeight: d.defaultWeight,
    categoryWeight: d.categoryWeight ?? undefined,
  }));

  const latestWave = await db
    .prepare('SELECT waveNumber FROM SpiralWave WHERE domainId = ? ORDER BY waveNumber DESC LIMIT 1')
    .bind(venue.domainId)
    .first<{ waveNumber: number }>();

  const subsRes = await db
    .prepare(
      `SELECT s.id, s.evaluatorRole, s.waveId, w.waveNumber, s.visitOccasion, s.demographicSnapshot
       FROM EvaluationSubmission s
       INNER JOIN SpiralWave w ON w.id = s.waveId
       WHERE s.venueId = ? AND s.status = 'APPROVED'`
    )
    .bind(venueId)
    .all<{
      id: number;
      evaluatorRole: string;
      waveId: number;
      waveNumber: number;
      visitOccasion: string | null;
      demographicSnapshot: string | null;
    }>();

  const ansRes = await db
    .prepare(
      `SELECT a.submissionId, a.questionId, q.dimensionId, q.weight AS questionWeight, a.expectationScore, a.perceptionScore
       FROM EvaluationAnswer a
       INNER JOIN EvaluationSubmission s ON s.id = a.submissionId
       INNER JOIN Question q ON q.id = a.questionId
       WHERE s.venueId = ? AND s.status = 'APPROVED'`
    )
    .bind(venueId)
    .all<{
      submissionId: number;
      questionId: number;
      dimensionId: number;
      questionWeight: number;
      expectationScore: number | null;
      perceptionScore: number | null;
    }>();

  const answersBySub = new Map<number, EngineSubmissionInput['answers']>();
  for (const a of ansRes.results || []) {
    if (!answersBySub.has(a.submissionId)) answersBySub.set(a.submissionId, []);
    answersBySub.get(a.submissionId)!.push({
      questionId: a.questionId,
      dimensionId: a.dimensionId,
      questionWeight: a.questionWeight,
      expectationScore: a.expectationScore,
      perceptionScore: a.perceptionScore,
    });
  }

  const submissions: EngineSubmissionInput[] = (subsRes.results || []).map((s) => {
    let parsedDemo: Record<string, unknown> | null = null;
    if (s.demographicSnapshot) {
      try {
        parsedDemo = JSON.parse(s.demographicSnapshot) as Record<string, unknown>;
      } catch {
        parsedDemo = null;
      }
    }
    return {
      id: s.id,
      evaluatorRole: s.evaluatorRole as EvaluatorRole,
      waveId: s.waveId,
      waveNumber: s.waveNumber,
      visitOccasion: s.visitOccasion,
      demographicSnapshot: parsedDemo,
      answers: answersBySub.get(s.id) || [],
    };
  });

  const computed = computeVenueQualitySnapshot(
    domain,
    dimensions,
    submissions,
    latestWave?.waveNumber ?? 1
  );

  const now = new Date().toISOString();
  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO VenueQualitySnapshot (
          venueId, overallScore, rawCompositeScore, overallPerception, overallExpectation,
          overallGap, grade, confidenceScore, auditBadge, expertSubmissionCount,
          customerSubmissionCount, totalAnswersCount, expertScore, customerScore, calculatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(venueId) DO UPDATE SET
          overallScore = excluded.overallScore,
          rawCompositeScore = excluded.rawCompositeScore,
          overallPerception = excluded.overallPerception,
          overallExpectation = excluded.overallExpectation,
          overallGap = excluded.overallGap,
          grade = excluded.grade,
          confidenceScore = excluded.confidenceScore,
          auditBadge = excluded.auditBadge,
          expertSubmissionCount = excluded.expertSubmissionCount,
          customerSubmissionCount = excluded.customerSubmissionCount,
          totalAnswersCount = excluded.totalAnswersCount,
          expertScore = excluded.expertScore,
          customerScore = excluded.customerScore,
          calculatedAt = excluded.calculatedAt`
      )
      .bind(
        venueId,
        computed.overallScore,
        computed.rawCompositeScore,
        computed.overallPerception,
        computed.overallExpectation,
        computed.overallGap,
        computed.grade,
        computed.confidenceScore,
        computed.auditBadge,
        computed.expertSubmissionCount,
        computed.customerSubmissionCount,
        computed.totalAnswersCount,
        computed.expertScore,
        computed.customerScore,
        now
      ),
    db.prepare('DELETE FROM VenueDimensionScore WHERE venueId = ?').bind(venueId),
    db.prepare('DELETE FROM VenueWaveTrend WHERE venueId = ?').bind(venueId),
  ];

  for (const ds of computed.dimensionScores) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO VenueDimensionScore (
            venueId, dimensionId, avgExpectation, avgPerception, rawGap, normalizedScore, expertGap, customerGap, sampleCount
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          venueId,
          ds.dimensionId,
          ds.avgExpectation,
          ds.avgPerception,
          ds.rawGap,
          ds.normalizedScore,
          ds.expertGap,
          ds.customerGap,
          ds.sampleCount
        )
    );
  }

  for (const wt of computed.waveTrends) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO VenueWaveTrend (
            venueId, waveId, normalizedScore, rawGap, avgPerception, avgExpectation, submissionCount
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          venueId,
          wt.waveId,
          wt.normalizedScore,
          wt.rawGap,
          wt.avgPerception,
          wt.avgExpectation,
          wt.submissionCount
        )
    );
  }

  await db.batch(stmts);
  return computed;
}

export async function recalculateDomainSnapshotsD1(
  db: D1Database,
  domainId?: number
): Promise<number> {
  const rows = domainId
    ? await db.prepare('SELECT id FROM ServiceVenue WHERE domainId = ?').bind(domainId).all<{ id: number }>()
    : await db.prepare('SELECT id FROM ServiceVenue').all<{ id: number }>();

  const venues = rows.results || [];
  for (const v of venues) {
    await recalculateVenueSnapshotD1(db, v.id);
  }
  return venues.length;
}
