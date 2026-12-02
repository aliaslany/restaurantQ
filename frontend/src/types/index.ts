export type Language = 'fa' | 'en';
export type UserRole = 'CUSTOMER' | 'EXPERT' | 'OWNER' | 'ADMIN';
export type AuditBadge = 'EXPERT_AUDITED' | 'COMMUNITY_VERIFIED' | 'PROVISIONAL';

export interface DemographicProfile {
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'UNSPECIFIED';
  ageGroup?: 'AGE_18_24' | 'AGE_25_34' | 'AGE_35_44' | 'AGE_45_PLUS';
  educationLevel?: 'HIGH_SCHOOL' | 'BACHELOR' | 'MASTER_PHD';
  diningFrequency?: 'FIRST_TIME' | 'OCCASIONAL' | 'REGULAR';
  preferredOccasion?: 'QUICK_MEAL' | 'FAMILY' | 'BUSINESS' | 'HANGOUT' | 'CULTURAL_HALAL';
  culturalSensitivity?: number;
}

export interface User {
  id: number;
  username: string;
  fullname: string;
  email?: string | null;
  role: UserRole;
  demographicProfile?: DemographicProfile | null;
  ownedVenues?: Array<{
    id: number;
    slug: string;
    nameFa: string;
    nameEn: string;
    isVisible: boolean;
    snapshot: QualitySnapshot | null;
  }>;
}

export interface QualityDimension {
  id: number;
  code: string;
  nameFa: string;
  nameEn: string;
  descriptionFa?: string | null;
  descriptionEn?: string | null;
  modelOrigin: string;
  defaultWeight: number;
  orderIndex: number;
  isVisibleInSearch: boolean;
}

export interface ServiceCategory {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  descriptionFa?: string | null;
  descriptionEn?: string | null;
  iconName?: string | null;
}

export interface SpiralWave {
  id: number;
  waveNumber: number;
  nameFa: string;
  nameEn: string;
  startsAt: string;
  endsAt?: string | null;
  isActive: boolean;
  _count?: { submissions: number };
}

export interface ServiceDomainMeta {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  descriptionFa?: string | null;
  descriptionEn?: string | null;
  expertWeight: number;
  customerWeight: number;
  spiralDecayFactor: number;
  bayesianPriorStrength: number;
  bayesianPriorMean: number;
  categories: ServiceCategory[];
  dimensions: QualityDimension[];
  waves: SpiralWave[];
}

export interface QualitySnapshot {
  overallScore: number;
  rawCompositeScore: number;
  overallPerception: number;
  overallExpectation: number;
  overallGap: number;
  grade: string;
  confidenceScore: number;
  auditBadge: AuditBadge;
  expertSubmissionCount: number;
  customerSubmissionCount: number;
  expertScore?: number | null;
  customerScore?: number | null;
}

export interface DimensionScore {
  dimensionId: number;
  code: string;
  nameFa: string;
  nameEn: string;
  modelOrigin: string;
  avgExpectation: number;
  avgPerception: number;
  rawGap: number;
  normalizedScore: number;
  expertGap?: number | null;
  customerGap?: number | null;
  sampleCount: number;
}

export interface SuggestionMetadata {
  matchScore: number;
  qualityMatchComponent: number;
  proximityScore: number;
  distanceKm: number | null;
  estimatedDriveMinutes: number | null;
  reasonsFa: string[];
  reasonsEn: string[];
  warningsFa: string[];
  warningsEn: string[];
}

export interface VenueSummary {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  descriptionFa?: string | null;
  descriptionEn?: string | null;
  imageUrl?: string | null;
  latitude: number;
  longitude: number;
  cityFa: string;
  cityEn: string;
  districtFa?: string | null;
  districtEn?: string | null;
  addressFa?: string | null;
  addressEn?: string | null;
  phone?: string | null;
  website?: string | null;
  instagram?: string | null;
  openingTime?: string | null;
  closingTime?: string | null;
  hasDelivery: boolean;
  hasTakeaway: boolean;
  hasDineIn: boolean;
  priceTier: number;
  viewCount: number;
  isVerified: boolean;
  isVisible: boolean;
  category: { id: number; slug: string; nameFa: string; nameEn: string };
  snapshot: QualitySnapshot | null;
  dimensionScores: DimensionScore[];
  suggestion?: SuggestionMetadata;
}

export interface WaveTrend {
  waveId: number;
  waveNumber: number;
  waveNameFa: string;
  waveNameEn: string;
  normalizedScore: number;
  rawGap: number;
  avgPerception: number;
  avgExpectation: number;
  submissionCount: number;
}

export interface ImprovementRecommendation {
  dimensionCode: string;
  dimensionNameFa: string;
  dimensionNameEn: string;
  priority: 'HIGH' | 'MEDIUM' | 'STRENGTH';
  rawGap: number;
  normalizedScore: number;
  actionFa: string;
  actionEn: string;
}

export interface VenueDetail extends VenueSummary {
  workingDaysFa?: string | null;
  workingDaysEn?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  owner?: { id: number; fullname: string; username: string } | null;
  menuItems: Array<{
    id: number;
    nameFa: string;
    nameEn: string;
    descriptionFa?: string | null;
    descriptionEn?: string | null;
    priceToman: number;
    isSignature: boolean;
  }>;
  waveTrends: WaveTrend[];
  comments: Array<{
    id: number;
    content: string;
    visitContext?: string | null;
    createdAt: string;
    author: { id: number; fullname: string; role: UserRole };
  }>;
  improvementAdvisor: ImprovementRecommendation[];
}

export interface QuestionItem {
  id: number;
  domainId: number;
  dimensionId: number;
  categoryId?: number | null;
  audience: 'EXPERT' | 'CUSTOMER' | 'BOTH';
  textFa: string;
  textEn: string;
  weight: number;
  dimension: {
    id: number;
    code: string;
    nameFa: string;
    nameEn: string;
    modelOrigin: string;
  };
}
