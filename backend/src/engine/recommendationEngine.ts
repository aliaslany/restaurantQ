import { clamp, roundTo } from './qualityEngine.js';

export interface VenueCandidateForRanking {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  categorySlug: string;
  categoryNameFa: string;
  categoryNameEn: string;
  latitude: number;
  longitude: number;
  priceTier: number;
  hasDelivery: boolean;
  hasTakeaway: boolean;
  hasDineIn: boolean;
  overallScore: number;
  overallGap: number;
  confidenceScore: number;
  auditBadge: string;
  grade: string;
  dimensionScores: Array<{
    code: string;
    nameFa: string;
    nameEn: string;
    normalizedScore: number;
    rawGap: number;
    avgPerception: number;
    avgExpectation: number;
  }>;
}

export interface SuggestionPreferences {
  userLat?: number;
  userLng?: number;
  maxDistanceKm?: number;
  proximityWeight?: number; // 0..5
  valueWeight?: number; // 0..5 (prefers affordable/fair price tiers)
  dimensionWeights?: Record<string, number>; // e.g. { FOOD_QUALITY: 5, CULTURAL_FIT: 4, ... }
  minOverallScore?: number;
  categorySlug?: string;
  priceTiers?: number[];
  requireDelivery?: boolean;
  requireTakeaway?: boolean;
  requireDineIn?: boolean;
  onlyExpertAudited?: boolean;
  searchQuery?: string;
}

export interface RankedVenueResult {
  venueId: number;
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

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return roundTo(R * c, 2);
}

/**
 * Converts distance in km into a 0..100 proximity utility score (Thesis Slide 26: تبدیل مسافت به امتیاز).
 */
export function distanceToProximityScore(distanceKm: number, referenceRadiusKm = 5): number {
  const scale = Math.max(1.0, referenceRadiusKm * 0.65);
  return roundTo(clamp(100 * Math.exp(-distanceKm / scale), 0, 100), 1);
}

export function rankVenuesByQualityPreferences(
  candidates: VenueCandidateForRanking[],
  prefs: SuggestionPreferences
): RankedVenueResult[] {
  const hasLocation =
    typeof prefs.userLat === 'number' &&
    typeof prefs.userLng === 'number' &&
    Number.isFinite(prefs.userLat) &&
    Number.isFinite(prefs.userLng);

  const maxDist = prefs.maxDistanceKm ?? 15;
  const proximityWeight = clamp(prefs.proximityWeight ?? (hasLocation ? 1.5 : 0), 0, 5);
  const valueWeight = clamp(prefs.valueWeight ?? 0.5, 0, 5);
  const dimWeights = prefs.dimensionWeights ?? {};
  const hasCustomDimWeights = Object.values(dimWeights).some((w) => w > 0);
  const normalizedSearch = prefs.searchQuery?.trim().toLowerCase() ?? '';

  const results: RankedVenueResult[] = [];

  for (const venue of candidates) {
    if (prefs.categorySlug && venue.categorySlug !== prefs.categorySlug) continue;
    if (prefs.onlyExpertAudited && venue.auditBadge !== 'EXPERT_AUDITED') continue;
    if (prefs.requireDelivery && !venue.hasDelivery) continue;
    if (prefs.requireTakeaway && !venue.hasTakeaway) continue;
    if (prefs.requireDineIn && !venue.hasDineIn) continue;
    if (prefs.priceTiers && prefs.priceTiers.length > 0 && !prefs.priceTiers.includes(venue.priceTier)) {
      continue;
    }
    if (typeof prefs.minOverallScore === 'number' && venue.overallScore < prefs.minOverallScore) {
      continue;
    }
    if (normalizedSearch) {
      const haystack = `${venue.nameFa} ${venue.nameEn} ${venue.categoryNameFa} ${venue.categoryNameEn}`.toLowerCase();
      if (!haystack.includes(normalizedSearch)) continue;
    }

    let distanceKm: number | null = null;
    let estimatedDriveMinutes: number | null = null;
    let proximityScore = 75;
    if (hasLocation) {
      distanceKm = haversineDistanceKm(
        prefs.userLat!,
        prefs.userLng!,
        venue.latitude,
        venue.longitude
      );
      if (typeof prefs.maxDistanceKm === 'number' && distanceKm > prefs.maxDistanceKm) {
        continue;
      }
      proximityScore = distanceToProximityScore(distanceKm, maxDist);
      // Urban Tehran average ~22 km/h + 3 min parking/dispatch
      estimatedDriveMinutes = Math.max(3, Math.round((distanceKm / 22) * 60 + 3));
    }

    // Quality dimension matching
    let qualitySum = 0;
    let qualityDenom = 0;
    for (const dim of venue.dimensionScores) {
      const w = hasCustomDimWeights ? clamp(dimWeights[dim.code] ?? 0, 0, 5) : 1;
      if (w <= 0) continue;
      // Gentle penalty if expectation gap is meaningfully negative
      const gapAdjustment = dim.rawGap < -0.5 ? Math.max(-8, dim.rawGap * 4) : 0;
      qualitySum += clamp(dim.normalizedScore + gapAdjustment, 0, 100) * w;
      qualityDenom += w;
    }

    const customQualityScore =
      qualityDenom > 0 ? qualitySum / qualityDenom : venue.overallScore;
    // Anchor 35% to Bayesian overall score so sparse custom filters still respect verified trust
    const qualityMatchComponent = roundTo(
      0.65 * customQualityScore + 0.35 * venue.overallScore,
      1
    );

    // Affordability / Value utility: tier 1 -> 100, tier 2 -> 80, tier 3 -> 55, tier 4 -> 35
    const valueScore = [100, 82, 58, 38][clamp(venue.priceTier, 1, 4) - 1];

    const qualityImportance = 4.0;
    const totalWeight =
      qualityImportance + (hasLocation ? proximityWeight : 0) + valueWeight;
    const weightedTotal =
      qualityMatchComponent * qualityImportance +
      (hasLocation ? proximityScore * proximityWeight : 0) +
      valueScore * valueWeight;

    // Slight confidence tie-breaker (+0 to +2.5 pts)
    const confidenceBonus = (venue.confidenceScore / 100) * 2.5;
    const matchScore = roundTo(clamp(weightedTotal / totalWeight + confidenceBonus, 0, 100), 1);

    // Generate bilingual explainability reasons
    const reasonsFa: string[] = [];
    const reasonsEn: string[] = [];
    const warningsFa: string[] = [];
    const warningsEn: string[] = [];

    const sortedDims = [...venue.dimensionScores].sort((a, b) => {
      const wa = hasCustomDimWeights ? (dimWeights[a.code] ?? 1) : 1;
      const wb = hasCustomDimWeights ? (dimWeights[b.code] ?? 1) : 1;
      return b.normalizedScore * wb - a.normalizedScore * wa;
    });

    for (const topDim of sortedDims.slice(0, 2)) {
      if (topDim.normalizedScore >= 68) {
        const gapTextFa =
          topDim.rawGap >= 0
            ? `(\u200E+${topDim.rawGap.toFixed(1)}\u200E فراتر از انتظار)`
            : `(امتیاز ${topDim.normalizedScore.toFixed(0)})`;
        const gapTextEn =
          topDim.rawGap >= 0
            ? `(+${topDim.rawGap.toFixed(1)} above expectation)`
            : `(score ${topDim.normalizedScore.toFixed(0)}/100)`;
        reasonsFa.push(`عملکرد قوی در «${topDim.nameFa}» ${gapTextFa}`);
        reasonsEn.push(`Strong in ${topDim.nameEn} ${gapTextEn}`);
      }
    }

    if (venue.auditBadge === 'EXPERT_AUDITED') {
      reasonsFa.push('دارای ارزیابی حضوری خریدار مرموز (خبرگان)');
      reasonsEn.push('Verified by Expert Mystery Shopper audit');
    }

    if (distanceKm !== null && distanceKm <= 2.0) {
      reasonsFa.push(`دسترسی سریع (${distanceKm.toFixed(1)} کیلومتر)`);
      reasonsEn.push(`Close proximity (${distanceKm.toFixed(1)} km away)`);
    }

    for (const dim of venue.dimensionScores) {
      if (dim.rawGap <= -0.5) {
        warningsFa.push(
          `شکاف منفی در «${dim.nameFa}» (\u200E${dim.rawGap.toFixed(1)}\u200E پایین‌تر از انتظار)`
        );
        warningsEn.push(
          `${dim.nameEn} trails expectations (${dim.rawGap.toFixed(1)} gap)`
        );
      }
    }

    results.push({
      venueId: venue.id,
      matchScore,
      qualityMatchComponent,
      proximityScore,
      distanceKm,
      estimatedDriveMinutes,
      reasonsFa,
      reasonsEn,
      warningsFa: warningsFa.slice(0, 2),
      warningsEn: warningsEn.slice(0, 2),
    });
  }

  return results.sort((a, b) => b.matchScore - a.matchScore);
}

const DIMENSION_ACTION_GUIDANCE: Record<
  string,
  { highFa: string; highEn: string; medFa: string; medEn: string }
> = {
  RESPONSIVENESS: {
    highFa:
      'کاهش زمان انتظار ثبت و تحویل سفارش، تعریف SLA پاسخگویی زیر ۱۰ دقیقه و استقرار میزبان فعال در ساعات اوج.',
    highEn:
      'Reduce order wait times, enforce sub-10-minute service SLAs, and add dedicated peak-hour floor hosts.',
    medFa:
      'بهبود سرعت رسیدگی به درخواست‌های ویژه مشتریان و اطلاع‌رسانی شفاف زمان آماده‌سازی.',
    medEn:
      'Improve responsiveness to special customer requests and communicate prep times proactively.',
  },
  EMPATHY: {
    highFa:
      'آموزش برخورد شخصی‌سازی‌شده پرسنل، پیگیری فعال رضایت سر میز و تسهیل نیازهای خاص غذایی مشتریان.',
    highEn:
      'Train staff on personalized hospitality, proactive table check-ins, and flexible dietary accommodations.',
    medFa:
      'تقویت تعامل صمیمانه با مهمانان و فراهم کردن امکانات رفاهی تکمیلی برای اقامت راحت‌تر.',
    medEn:
      'Strengthen warm guest engagement and enhance comfort amenities for longer dining stays.',
  },
  TANGIBLES: {
    highFa:
      'بازنگری نظافت مستمر سالن و سرویس بهداشتی، ارتقای روشنایی، چیدمان میزها و خوانایی منوی چاپی/دیجیتال.',
    highEn:
      'Upgrade restroom and dining room cleanliness schedules, seating ergonomics, lighting, and menu clarity.',
    medFa:
      'هماهنگ‌سازی ظاهر و لباس فرم پرسنل با هویت بصری و سطح قیمتی مجموعه.',
    medEn:
      'Align staff grooming, uniforms, and interior decor details with the venue price tier.',
  },
  RELIABILITY: {
    highFa:
      'استانداردسازی چک‌لیست تطابق سفارش با فاکتور و اجرای پروتکل جبران فوری خطا بدون معطلی مشتری.',
    highEn:
      'Standardize order-accuracy checklists and empower staff with an instant service-recovery protocol.',
    medFa:
      'ثبات کیفیت سرویس در روزهای شلوغ آخر هفته و هماهنگی دقیق‌تر بین آشپزخانه و سالن.',
    medEn:
      'Maintain consistent execution during weekend peaks via tighter kitchen-to-floor coordination.',
  },
  ASSURANCE: {
    highFa:
      'ارتقای دانش تخصصی پرسنل درباره ترکیبات منو، آلرژن‌ها و فرآیند پخت و ایجاد حس امنیت و اعتماد.',
    highEn:
      'Train staff thoroughly on menu ingredients, preparation methods, and allergens to build guest confidence.',
    medFa:
      'نمایش شفاف گواهی‌های بهداشتی و استانداردهای ایمنی غذایی در فضا و منو.',
    medEn:
      'Highlight hygiene practices and staff professionalism to elevate perceived trust.',
  },
  FOOD_QUALITY: {
    highFa:
      'کنترل دقیق دمای سرو غذا، پایش تازگی مواد اولیه و بهبود آراستگی و اشتهابرانگیزی بشقاب‌ها.',
    highEn:
      'Audit serving temperatures strictly, tighten fresh-ingredient sourcing, and refine plating consistency.',
    medFa:
      'توسعه گزینه‌های رژیمی/سالم و پایش مداوم ثبات طعم در شیفت‌های مختلف آشپزخانه.',
    medEn:
      'Expand dietary-friendly options and standardize recipe execution across kitchen shifts.',
  },
  CULTURAL_FIT: {
    highFa:
      'تقویت فضای خانوادگی آرام، مدیریت محترمانه بی‌نظمی و پایبندی شفاف به ضوابط فرهنگی و غذای حلال.',
    highEn:
      'Enhance family-friendly acoustic comfort, respectful floor management, and transparent cultural/halal standards.',
    medFa:
      'بهبود تناسب پوشش و ادب تعامل کارکنان با انتظارات فرهنگی مراجعان محلی و خانواده‌ها.',
    medEn:
      'Better align ambiance, music volume, and hospitality etiquette with local family expectations.',
  },
};

export function generateOwnerImprovementAdvisor(
  dimensions: Array<{
    code: string;
    nameFa: string;
    nameEn: string;
    rawGap: number;
    normalizedScore: number;
  }>
): ImprovementRecommendation[] {
  const recs: ImprovementRecommendation[] = dimensions.map((dim) => {
    const guidance = DIMENSION_ACTION_GUIDANCE[dim.code] ?? {
      highFa: 'بازبینی فرآیندهای عملیاتی این بعد و برگزاری ارزیابی مرموز مجدد در موج بعدی.',
      highEn: 'Audit operational workflows for this dimension and schedule a follow-up mystery audit.',
      medFa: 'بهینه‌سازی مستمر نقاط تماس این بعد بر اساس بازخورد مشتریان.',
      medEn: 'Continuously refine guest touchpoints in this dimension using customer feedback.',
    };

    if (dim.rawGap <= -0.5 || dim.normalizedScore < 60) {
      return {
        dimensionCode: dim.code,
        dimensionNameFa: dim.nameFa,
        dimensionNameEn: dim.nameEn,
        priority: 'HIGH',
        rawGap: dim.rawGap,
        normalizedScore: dim.normalizedScore,
        actionFa: guidance.highFa,
        actionEn: guidance.highEn,
      };
    }

    if (dim.rawGap < 0 || dim.normalizedScore < 75) {
      return {
        dimensionCode: dim.code,
        dimensionNameFa: dim.nameFa,
        dimensionNameEn: dim.nameEn,
        priority: 'MEDIUM',
        rawGap: dim.rawGap,
        normalizedScore: dim.normalizedScore,
        actionFa: guidance.medFa,
        actionEn: guidance.medEn,
      };
    }

    return {
      dimensionCode: dim.code,
      dimensionNameFa: dim.nameFa,
      dimensionNameEn: dim.nameEn,
      priority: 'STRENGTH',
      rawGap: dim.rawGap,
      normalizedScore: dim.normalizedScore,
      actionFa: `مزیت رقابتی تثبیت‌شده؛ حفظ استاندارد فعلی در موج‌های حلزونی آینده و استفاده در معرفی برند.`,
      actionEn: `Confirmed competitive strength; maintain standards across upcoming spiral waves and showcase your grade.`,
    };
  });

  const order = { HIGH: 0, MEDIUM: 1, STRENGTH: 2 };
  return recs.sort((a, b) => {
    if (order[a.priority] !== order[b.priority]) return order[a.priority] - order[b.priority];
    return a.rawGap - b.rawGap;
  });
}
