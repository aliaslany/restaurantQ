CREATE TABLE IF NOT EXISTS ServiceDomain (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  nameFa TEXT NOT NULL,
  nameEn TEXT NOT NULL,
  descriptionFa TEXT,
  descriptionEn TEXT,
  isActive INTEGER NOT NULL DEFAULT 1,
  expertWeight REAL NOT NULL DEFAULT 0.65,
  customerWeight REAL NOT NULL DEFAULT 0.35,
  spiralDecayFactor REAL NOT NULL DEFAULT 0.78,
  bayesianPriorStrength REAL NOT NULL DEFAULT 5.0,
  bayesianPriorMean REAL NOT NULL DEFAULT 68.0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ServiceCategory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domainId INTEGER NOT NULL REFERENCES ServiceDomain(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  nameFa TEXT NOT NULL,
  nameEn TEXT NOT NULL,
  descriptionFa TEXT,
  descriptionEn TEXT,
  iconName TEXT,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS QualityDimension (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domainId INTEGER NOT NULL REFERENCES ServiceDomain(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  nameFa TEXT NOT NULL,
  nameEn TEXT NOT NULL,
  descriptionFa TEXT,
  descriptionEn TEXT,
  modelOrigin TEXT NOT NULL DEFAULT 'SERVQUAL',
  defaultWeight REAL NOT NULL DEFAULT 1.0,
  orderIndex INTEGER NOT NULL DEFAULT 0,
  isVisibleInSearch INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(domainId, code)
);

CREATE TABLE IF NOT EXISTS CategoryDimensionWeight (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  categoryId INTEGER NOT NULL REFERENCES ServiceCategory(id) ON DELETE CASCADE,
  dimensionId INTEGER NOT NULL REFERENCES QualityDimension(id) ON DELETE CASCADE,
  weight REAL NOT NULL DEFAULT 1.0,
  UNIQUE(categoryId, dimensionId)
);

CREATE TABLE IF NOT EXISTS Question (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domainId INTEGER NOT NULL REFERENCES ServiceDomain(id) ON DELETE CASCADE,
  dimensionId INTEGER NOT NULL REFERENCES QualityDimension(id) ON DELETE CASCADE,
  categoryId INTEGER REFERENCES ServiceCategory(id) ON DELETE SET NULL,
  audience TEXT NOT NULL DEFAULT 'BOTH',
  textFa TEXT NOT NULL,
  textEn TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 1.0,
  orderIndex INTEGER NOT NULL DEFAULT 0,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS SpiralWave (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domainId INTEGER NOT NULL REFERENCES ServiceDomain(id) ON DELETE CASCADE,
  waveNumber INTEGER NOT NULL,
  nameFa TEXT NOT NULL,
  nameEn TEXT NOT NULL,
  startsAt TEXT NOT NULL,
  endsAt TEXT,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(domainId, waveNumber)
);

CREATE TABLE IF NOT EXISTS User (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  passwordHash TEXT NOT NULL,
  fullname TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'CUSTOMER',
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS DemographicProfile (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL UNIQUE REFERENCES User(id) ON DELETE CASCADE,
  gender TEXT NOT NULL DEFAULT 'UNSPECIFIED',
  ageGroup TEXT NOT NULL DEFAULT 'AGE_25_34',
  educationLevel TEXT NOT NULL DEFAULT 'BACHELOR',
  diningFrequency TEXT NOT NULL DEFAULT 'OCCASIONAL',
  preferredOccasion TEXT NOT NULL DEFAULT 'HANGOUT',
  culturalSensitivity INTEGER NOT NULL DEFAULT 3,
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ServiceVenue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domainId INTEGER NOT NULL REFERENCES ServiceDomain(id) ON DELETE CASCADE,
  categoryId INTEGER NOT NULL REFERENCES ServiceCategory(id),
  ownerId INTEGER REFERENCES User(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  nameFa TEXT NOT NULL,
  nameEn TEXT NOT NULL,
  descriptionFa TEXT,
  descriptionEn TEXT,
  imagePath TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  cityFa TEXT NOT NULL DEFAULT 'تهران',
  cityEn TEXT NOT NULL DEFAULT 'Tehran',
  districtFa TEXT,
  districtEn TEXT,
  addressFa TEXT,
  addressEn TEXT,
  phone TEXT,
  website TEXT,
  instagram TEXT,
  whatsapp TEXT,
  email TEXT,
  openingTime TEXT,
  closingTime TEXT,
  workingDaysFa TEXT,
  workingDaysEn TEXT,
  hasDelivery INTEGER NOT NULL DEFAULT 0,
  hasTakeaway INTEGER NOT NULL DEFAULT 1,
  hasDineIn INTEGER NOT NULL DEFAULT 1,
  priceTier INTEGER NOT NULL DEFAULT 2,
  viewCount INTEGER NOT NULL DEFAULT 0,
  isVerified INTEGER NOT NULL DEFAULT 1,
  isVisible INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS MenuItem (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venueId INTEGER NOT NULL REFERENCES ServiceVenue(id) ON DELETE CASCADE,
  nameFa TEXT NOT NULL,
  nameEn TEXT NOT NULL,
  descriptionFa TEXT,
  descriptionEn TEXT,
  priceToman INTEGER NOT NULL,
  isSignature INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS EvaluationSubmission (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venueId INTEGER NOT NULL REFERENCES ServiceVenue(id) ON DELETE CASCADE,
  userId INTEGER NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  waveId INTEGER NOT NULL REFERENCES SpiralWave(id) ON DELETE CASCADE,
  evaluatorRole TEXT NOT NULL DEFAULT 'CUSTOMER',
  phase TEXT NOT NULL DEFAULT 'PAIRED',
  status TEXT NOT NULL DEFAULT 'PENDING',
  demographicSnapshot TEXT,
  visitOccasion TEXT,
  notesFa TEXT,
  notesEn TEXT,
  reviewedById INTEGER REFERENCES User(id) ON DELETE SET NULL,
  reviewedAt TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS EvaluationAnswer (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submissionId INTEGER NOT NULL REFERENCES EvaluationSubmission(id) ON DELETE CASCADE,
  questionId INTEGER NOT NULL REFERENCES Question(id) ON DELETE CASCADE,
  expectationScore INTEGER,
  perceptionScore INTEGER,
  UNIQUE(submissionId, questionId)
);

CREATE TABLE IF NOT EXISTS VenueQualitySnapshot (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venueId INTEGER NOT NULL UNIQUE REFERENCES ServiceVenue(id) ON DELETE CASCADE,
  overallScore REAL NOT NULL,
  rawCompositeScore REAL NOT NULL,
  overallPerception REAL NOT NULL,
  overallExpectation REAL NOT NULL,
  overallGap REAL NOT NULL,
  grade TEXT NOT NULL,
  confidenceScore REAL NOT NULL,
  auditBadge TEXT NOT NULL DEFAULT 'PROVISIONAL',
  expertSubmissionCount INTEGER NOT NULL DEFAULT 0,
  customerSubmissionCount INTEGER NOT NULL DEFAULT 0,
  totalAnswersCount INTEGER NOT NULL DEFAULT 0,
  expertScore REAL,
  customerScore REAL,
  calculatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS VenueDimensionScore (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venueId INTEGER NOT NULL REFERENCES ServiceVenue(id) ON DELETE CASCADE,
  dimensionId INTEGER NOT NULL REFERENCES QualityDimension(id) ON DELETE CASCADE,
  avgExpectation REAL NOT NULL,
  avgPerception REAL NOT NULL,
  rawGap REAL NOT NULL,
  normalizedScore REAL NOT NULL,
  expertGap REAL,
  customerGap REAL,
  sampleCount INTEGER NOT NULL DEFAULT 0,
  UNIQUE(venueId, dimensionId)
);

CREATE TABLE IF NOT EXISTS VenueWaveTrend (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venueId INTEGER NOT NULL REFERENCES ServiceVenue(id) ON DELETE CASCADE,
  waveId INTEGER NOT NULL REFERENCES SpiralWave(id) ON DELETE CASCADE,
  normalizedScore REAL NOT NULL,
  rawGap REAL NOT NULL,
  avgPerception REAL NOT NULL,
  avgExpectation REAL NOT NULL,
  submissionCount INTEGER NOT NULL DEFAULT 0,
  UNIQUE(venueId, waveId)
);

CREATE TABLE IF NOT EXISTS ReviewComment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venueId INTEGER NOT NULL REFERENCES ServiceVenue(id) ON DELETE CASCADE,
  authorId INTEGER NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  visitContext TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_venue_domain_visible ON ServiceVenue(domainId, isVisible);
CREATE INDEX IF NOT EXISTS idx_sub_venue_status ON EvaluationSubmission(venueId, status);
CREATE INDEX IF NOT EXISTS idx_ans_sub ON EvaluationAnswer(submissionId);
CREATE INDEX IF NOT EXISTS idx_comment_venue_status ON ReviewComment(venueId, status);
