import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function hashPbkdf2(password: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
  return `pbkdf2$${salt.toString('hex')}$${derived.toString('hex')}`;
}

function sqlVal(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (v instanceof Date) return `'${v.toISOString()}'`;
  const str = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return `'${str.replace(/'/g, "''")}'`;
}

function insertStmt(table: string, cols: string[], rows: Array<Record<string, unknown>>): string[] {
  const stmts: string[] = [];
  for (const r of rows) {
    const values = cols.map((c) => sqlVal(r[c]));
    stmts.push(`INSERT OR REPLACE INTO ${table} (${cols.join(', ')}) VALUES (${values.join(', ')});`);
  }
  return stmts;
}

async function main() {
  const [
    domains,
    categories,
    dimensions,
    catWeights,
    questions,
    waves,
    users,
    demographics,
    venues,
    menuItems,
    submissions,
    answers,
    snapshots,
    dimScores,
    waveTrends,
    comments,
  ] = await Promise.all([
    prisma.serviceDomain.findMany({ orderBy: { id: 'asc' } }),
    prisma.serviceCategory.findMany({ orderBy: { id: 'asc' } }),
    prisma.qualityDimension.findMany({ orderBy: { id: 'asc' } }),
    prisma.categoryDimensionWeight.findMany({ orderBy: { id: 'asc' } }),
    prisma.question.findMany({ orderBy: { id: 'asc' } }),
    prisma.spiralWave.findMany({ orderBy: { id: 'asc' } }),
    prisma.user.findMany({ orderBy: { id: 'asc' } }),
    prisma.demographicProfile.findMany({ orderBy: { id: 'asc' } }),
    prisma.serviceVenue.findMany({ orderBy: { id: 'asc' } }),
    prisma.menuItem.findMany({ orderBy: { id: 'asc' } }),
    prisma.evaluationSubmission.findMany({ orderBy: { id: 'asc' } }),
    prisma.evaluationAnswer.findMany({ orderBy: { id: 'asc' } }),
    prisma.venueQualitySnapshot.findMany({ orderBy: { id: 'asc' } }),
    prisma.venueDimensionScore.findMany({ orderBy: { id: 'asc' } }),
    prisma.venueWaveTrend.findMany({ orderBy: { id: 'asc' } }),
    prisma.reviewComment.findMany({ orderBy: { id: 'asc' } }),
  ]);

  const rolePass: Record<string, string> = {
    ADMIN: hashPbkdf2('Admin123!'),
    EXPERT: hashPbkdf2('Expert123!'),
    OWNER: hashPbkdf2('Owner123!'),
    CUSTOMER: hashPbkdf2('Customer123!'),
  };

  const lines: string[] = [
    '-- Seed generated directly from PostgreSQL FoodCheck v2 Master Thesis dataset',
  ];

  lines.push(
    ...insertStmt(
      'ServiceDomain',
      [
        'id',
        'slug',
        'nameFa',
        'nameEn',
        'descriptionFa',
        'descriptionEn',
        'isActive',
        'expertWeight',
        'customerWeight',
        'spiralDecayFactor',
        'bayesianPriorStrength',
        'bayesianPriorMean',
      ],
      domains
    )
  );

  lines.push(
    ...insertStmt(
      'ServiceCategory',
      ['id', 'domainId', 'slug', 'nameFa', 'nameEn', 'descriptionFa', 'descriptionEn', 'iconName', 'isActive'],
      categories
    )
  );

  lines.push(
    ...insertStmt(
      'QualityDimension',
      ['id', 'domainId', 'code', 'nameFa', 'nameEn', 'descriptionFa', 'descriptionEn', 'modelOrigin', 'defaultWeight', 'orderIndex', 'isVisibleInSearch'],
      dimensions
    )
  );

  lines.push(
    ...insertStmt('CategoryDimensionWeight', ['id', 'categoryId', 'dimensionId', 'weight'], catWeights)
  );

  lines.push(
    ...insertStmt(
      'Question',
      ['id', 'domainId', 'dimensionId', 'categoryId', 'audience', 'textFa', 'textEn', 'weight', 'orderIndex', 'isActive'],
      questions
    )
  );

  lines.push(
    ...insertStmt('SpiralWave', ['id', 'domainId', 'waveNumber', 'nameFa', 'nameEn', 'startsAt', 'endsAt', 'isActive'], waves)
  );

  lines.push(
    ...insertStmt(
      'User',
      ['id', 'username', 'email', 'passwordHash', 'fullname', 'role'],
      users.map((u) => ({
        ...u,
        passwordHash: rolePass[u.role] || rolePass.CUSTOMER,
      }))
    )
  );

  lines.push(
    ...insertStmt(
      'DemographicProfile',
      ['id', 'userId', 'gender', 'ageGroup', 'educationLevel', 'diningFrequency', 'preferredOccasion', 'culturalSensitivity'],
      demographics
    )
  );

  lines.push(
    ...insertStmt(
      'ServiceVenue',
      [
        'id', 'domainId', 'categoryId', 'ownerId', 'slug', 'nameFa', 'nameEn',
        'descriptionFa', 'descriptionEn', 'imagePath', 'latitude', 'longitude',
        'cityFa', 'cityEn', 'districtFa', 'districtEn', 'addressFa', 'addressEn',
        'phone', 'openingTime', 'closingTime', 'workingDaysFa', 'workingDaysEn',
        'hasDelivery', 'hasTakeaway', 'hasDineIn', 'priceTier', 'viewCount',
        'isVerified', 'isVisible',
      ],
      venues
    )
  );

  lines.push(
    ...insertStmt('MenuItem', ['id', 'venueId', 'nameFa', 'nameEn', 'priceToman', 'isSignature'], menuItems)
  );

  lines.push(
    ...insertStmt(
      'EvaluationSubmission',
      [
        'id', 'venueId', 'userId', 'waveId', 'evaluatorRole', 'phase', 'status',
        'demographicSnapshot', 'visitOccasion', 'notesFa', 'notesEn', 'reviewedById', 'reviewedAt',
      ],
      submissions
    )
  );

  lines.push(
    ...insertStmt(
      'EvaluationAnswer',
      ['id', 'submissionId', 'questionId', 'expectationScore', 'perceptionScore'],
      answers
    )
  );

  lines.push(
    ...insertStmt(
      'VenueQualitySnapshot',
      [
        'id', 'venueId', 'overallScore', 'rawCompositeScore', 'overallPerception',
        'overallExpectation', 'overallGap', 'grade', 'confidenceScore', 'auditBadge',
        'expertSubmissionCount', 'customerSubmissionCount', 'totalAnswersCount',
        'expertScore', 'customerScore', 'calculatedAt',
      ],
      snapshots
    )
  );

  lines.push(
    ...insertStmt(
      'VenueDimensionScore',
      [
        'id', 'venueId', 'dimensionId', 'avgExpectation', 'avgPerception',
        'rawGap', 'normalizedScore', 'expertGap', 'customerGap', 'sampleCount',
      ],
      dimScores
    )
  );

  lines.push(
    ...insertStmt(
      'VenueWaveTrend',
      ['id', 'venueId', 'waveId', 'normalizedScore', 'rawGap', 'avgPerception', 'avgExpectation', 'submissionCount'],
      waveTrends
    )
  );

  lines.push(
    ...insertStmt('ReviewComment', ['id', 'venueId', 'authorId', 'content', 'visitContext', 'status'], comments)
  );

  const outPath = path.resolve(process.cwd(), '../worker/migrations/0002_seed.sql');
  fs.writeFileSync(outPath, lines.join('\n') + '\n');
  console.log(`Generated ${lines.length - 1} SQL seed statements -> ${outPath}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
