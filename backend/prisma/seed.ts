import bcrypt from 'bcryptjs';
import { PrismaClient, QuestionAudience, ModelOrigin, VisitOccasion } from '@prisma/client';
import { recalculateDomainSnapshots } from '../src/services/scoringService.js';

const prisma = new PrismaClient();

function deterministicScore(seed: number, min = 1, max = 5): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  const frac = x - Math.floor(x);
  return Math.min(max, Math.max(min, Math.round(min + frac * (max - min))));
}

async function main() {
  console.log('Resetting and seeding FoodCheck v2 (Master Thesis Database)...');

  await prisma.reviewComment.deleteMany();
  await prisma.evaluationAnswer.deleteMany();
  await prisma.evaluationSubmission.deleteMany();
  await prisma.venueWaveTrend.deleteMany();
  await prisma.venueDimensionScore.deleteMany();
  await prisma.venueQualitySnapshot.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.serviceVenue.deleteMany();
  await prisma.question.deleteMany();
  await prisma.categoryDimensionWeight.deleteMany();
  await prisma.spiralWave.deleteMany();
  await prisma.qualityDimension.deleteMany();
  await prisma.serviceCategory.deleteMany();
  await prisma.serviceDomain.deleteMany();
  await prisma.demographicProfile.deleteMany();
  await prisma.user.deleteMany();

  // 1. Seed Users across all platform personas
  const [adminPass, expertPass, ownerPass, customerPass] = await Promise.all([
    bcrypt.hash('Admin123!', 10),
    bcrypt.hash('Expert123!', 10),
    bcrypt.hash('Owner123!', 10),
    bcrypt.hash('Customer123!', 10),
  ]);

  const adminUser = await prisma.user.create({
    data: {
      username: 'admin',
      fullname: 'علی اصلانی کتولی (سرپرست کیفیت)',
      email: 'admin@foodcheck.ir',
      passwordHash: adminPass,
      role: 'ADMIN',
      demographicProfile: {
        create: {
          gender: 'MALE',
          ageGroup: 'AGE_25_34',
          educationLevel: 'MASTER_PHD',
          diningFrequency: 'REGULAR',
          preferredOccasion: 'BUSINESS',
          culturalSensitivity: 4,
        },
      },
    },
  });

  const expert1 = await prisma.user.create({
    data: {
      username: 'expert',
      fullname: 'دکتر سارا محمدی (خریدار مرموز ارشد)',
      email: 'expert@foodcheck.ir',
      passwordHash: expertPass,
      role: 'EXPERT',
      demographicProfile: {
        create: {
          gender: 'FEMALE',
          ageGroup: 'AGE_35_44',
          educationLevel: 'MASTER_PHD',
          diningFrequency: 'REGULAR',
          preferredOccasion: 'FAMILY',
          culturalSensitivity: 4,
        },
      },
    },
  });

  const expert2 = await prisma.user.create({
    data: {
      username: 'auditor2',
      fullname: 'مهندس رضا کریمی (ممیز میدانی)',
      email: 'auditor2@foodcheck.ir',
      passwordHash: expertPass,
      role: 'EXPERT',
      demographicProfile: {
        create: {
          gender: 'MALE',
          ageGroup: 'AGE_25_34',
          educationLevel: 'MASTER_PHD',
          diningFrequency: 'REGULAR',
          preferredOccasion: 'QUICK_MEAL',
          culturalSensitivity: 3,
        },
      },
    },
  });

  const ownerUser = await prisma.user.create({
    data: {
      username: 'owner',
      fullname: 'امیرحسین راد (مدیر مجموعه غذایی)',
      email: 'owner@foodcheck.ir',
      passwordHash: ownerPass,
      role: 'OWNER',
      demographicProfile: {
        create: {
          gender: 'MALE',
          ageGroup: 'AGE_35_44',
          educationLevel: 'BACHELOR',
          diningFrequency: 'REGULAR',
          preferredOccasion: 'BUSINESS',
          culturalSensitivity: 4,
        },
      },
    },
  });

  const customer1 = await prisma.user.create({
    data: {
      username: 'customer',
      fullname: 'محسن رضایی (دانشجوی پلی‌تکنیک)',
      email: 'customer@foodcheck.ir',
      passwordHash: customerPass,
      role: 'CUSTOMER',
      demographicProfile: {
        create: {
          gender: 'MALE',
          ageGroup: 'AGE_18_24',
          educationLevel: 'BACHELOR',
          diningFrequency: 'REGULAR',
          preferredOccasion: 'HANGOUT',
          culturalSensitivity: 3,
        },
      },
    },
  });

  const customer2 = await prisma.user.create({
    data: {
      username: 'maryam',
      fullname: 'مریم حسینی',
      email: 'maryam@foodcheck.ir',
      passwordHash: customerPass,
      role: 'CUSTOMER',
      demographicProfile: {
        create: {
          gender: 'FEMALE',
          ageGroup: 'AGE_25_34',
          educationLevel: 'MASTER_PHD',
          diningFrequency: 'OCCASIONAL',
          preferredOccasion: 'FAMILY',
          culturalSensitivity: 5,
        },
      },
    },
  });

  const customer3 = await prisma.user.create({
    data: {
      username: 'omid',
      fullname: 'امید تهرانی',
      email: 'omid@foodcheck.ir',
      passwordHash: customerPass,
      role: 'CUSTOMER',
      demographicProfile: {
        create: {
          gender: 'MALE',
          ageGroup: 'AGE_25_34',
          educationLevel: 'BACHELOR',
          diningFrequency: 'REGULAR',
          preferredOccasion: 'QUICK_MEAL',
          culturalSensitivity: 2,
        },
      },
    },
  });

  // 2. Service Domain: FoodCheck (Primary) + Extensible Architecture
  const foodcheck = await prisma.serviceDomain.create({
    data: {
      slug: 'foodcheck',
      nameFa: 'فودچک — ارزیابی کیفیت خدمات رستوران‌ها و کافه‌ها',
      nameEn: 'FoodCheck — Restaurant & Cafe Service Quality Platform',
      descriptionFa:
        'پلتفرم جامع ارزیابی، رتبه‌بندی و پیشنهاد هوشمند رستوران‌ها مبتنی بر مدل‌های SERVQUAL، DINESERV، FAMM، بعد فرهنگی و مدل حلزونی.',
      descriptionEn:
        'Scientific service quality assessment and personalized recommendation platform grounded in SERVQUAL, DINESERV, FAMM, Cultural Fit, and Spiral iterative evaluation.',
      expertWeight: 0.65,
      customerWeight: 0.35,
      spiralDecayFactor: 0.78,
      bayesianPriorStrength: 5.0,
      bayesianPriorMean: 68.0,
    },
  });

  // 3. Spiral Evaluation Waves (Model Halzooni)
  const wave1 = await prisma.spiralWave.create({
    data: {
      domainId: foodcheck.id,
      waveNumber: 1,
      nameFa: 'موج اول — ارزیابی پایه میدان امیرکبیر',
      nameEn: 'Wave 1 — Amirkabir Baseline Audit',
      startsAt: new Date('2024-11-01T00:00:00Z'),
      endsAt: new Date('2025-01-31T23:59:59Z'),
      isActive: false,
    },
  });

  const wave2 = await prisma.spiralWave.create({
    data: {
      domainId: foodcheck.id,
      waveNumber: 2,
      nameFa: 'موج دوم — پایش دوره‌ای بهبود کیفیت',
      nameEn: 'Wave 2 — Periodic Follow-up Audit',
      startsAt: new Date('2025-02-01T00:00:00Z'),
      endsAt: new Date('2025-06-30T23:59:59Z'),
      isActive: false,
    },
  });

  const wave3 = await prisma.spiralWave.create({
    data: {
      domainId: foodcheck.id,
      waveNumber: 3,
      nameFa: 'موج سوم — ارزیابی فعال جاری',
      nameEn: 'Wave 3 — Active Current Cycle',
      startsAt: new Date('2025-07-01T00:00:00Z'),
      isActive: true,
    },
  });

  // 4. Quality Dimensions (5 SERVQUAL/DINESERV + FAMM Food Quality + Cultural Fit)
  const dimensionSpecs: Array<{
    code: string;
    nameFa: string;
    nameEn: string;
    descriptionFa: string;
    descriptionEn: string;
    modelOrigin: ModelOrigin;
    defaultWeight: number;
    orderIndex: number;
  }> = [
    {
      code: 'TANGIBLES',
      nameFa: 'ملموسات و فضای فیزیکی',
      nameEn: 'Tangibles & Ambience',
      descriptionFa:
        'جذابیت نمای بیرونی، دکور متناسب با قیمت، نظافت سالن و سرویس بهداشتی، آراستگی پرسنل و خوانایی منو.',
      descriptionEn:
        'Physical appearance, decor alignment with price tier, dining/restroom cleanliness, staff grooming, and menu clarity.',
      modelOrigin: 'DINESERV',
      defaultWeight: 1.0,
      orderIndex: 1,
    },
    {
      code: 'RELIABILITY',
      nameFa: 'قابلیت اطمینان',
      nameEn: 'Reliability',
      descriptionFa:
        'تحویل دقیق سفارش طبق وعده، زمان انتظار معقول، ثبات کیفیت و جبران سریع خطاهای احتمالی.',
      descriptionEn:
        'Accurate order fulfillment, reasonable wait times, consistent service execution, and prompt error recovery.',
      modelOrigin: 'DINESERV',
      defaultWeight: 1.15,
      orderIndex: 2,
    },
    {
      code: 'RESPONSIVENESS',
      nameFa: 'پاسخ‌گویی و چابکی',
      nameEn: 'Responsiveness',
      descriptionFa:
        'سرعت و چابکی ارائه خدمات، آمادگی کارکنان برای کمک و تلاش ویژه برای درخواست‌های خاص.',
      descriptionEn:
        'Promptness of service, willingness to assist guests rapidly, and adaptability to special requests.',
      modelOrigin: 'SERVQUAL',
      defaultWeight: 1.1,
      orderIndex: 3,
    },
    {
      code: 'ASSURANCE',
      nameFa: 'تضمین و اعتماد',
      nameEn: 'Assurance & Trust',
      descriptionFa:
        'دانش و مهارت پرسنل در معرفی منو، احساس امنیت و اطمینان خاطر مشتری و حمایت مدیریت از کارکنان.',
      descriptionEn:
        'Staff competence and product knowledge, customer safety/confidence, and visible managerial support.',
      modelOrigin: 'SERVQUAL',
      defaultWeight: 1.05,
      orderIndex: 4,
    },
    {
      code: 'EMPATHY',
      nameFa: 'همدلی و شخصی‌سازی',
      nameEn: 'Empathy & Personalization',
      descriptionFa:
        'درک نیازهای فردی مشتری، احساس خاص بودن، رفتار دلسوزانه و امکانات رفاهی تکمیلی (وای‌فای، موسیقی و ...).',
      descriptionEn:
        'Individualized care, anticipating guest preferences, warm hospitality, and thoughtful comfort amenities.',
      modelOrigin: 'SERVQUAL',
      defaultWeight: 1.0,
      orderIndex: 5,
    },
    {
      code: 'FOOD_QUALITY',
      nameFa: 'کیفیت غذا (FAMM)',
      nameEn: 'Food & Culinary Quality (FAMM)',
      descriptionFa:
        'طعم و عطر غذا، تازگی مواد اولیه، دمای مناسب سرو، ظاهر اشتهابرانگیز، بهداشت غذایی و تنوع رژیمی.',
      descriptionEn:
        'Flavor appeal, ingredient freshness, proper serving temperature, plating presentation, hygiene, and dietary options.',
      modelOrigin: 'FAMM',
      defaultWeight: 1.35,
      orderIndex: 6,
    },
    {
      code: 'CULTURAL_FIT',
      nameFa: 'تناسب فرهنگی و اجتماعی',
      nameEn: 'Cultural & Social Fit',
      descriptionFa:
        'رعایت اصول فرهنگی و آرامش محیط، فضای خانوادگی مناسب، برخورد محترمانه با بی‌نظمی و استانداردهای حلال.',
      descriptionEn:
        'Respect for local cultural values, calm family-friendly atmosphere, orderly crowd management, and halal compliance.',
      modelOrigin: 'CULTURAL',
      defaultWeight: 1.05,
      orderIndex: 7,
    },
  ];

  const dimensionsByCode = new Map<string, number>();
  for (const spec of dimensionSpecs) {
    const dim = await prisma.qualityDimension.create({
      data: { domainId: foodcheck.id, ...spec },
    });
    dimensionsByCode.set(dim.code, dim.id);
  }

  // 5. Real Categories from Thesis Dataset + Category-Specific Dimension Weights
  const categorySpecs = [
    {
      slug: 'fast-food',
      nameFa: 'فست فود',
      nameEn: 'Fast Food',
      descriptionFa: 'پیتزا، برگر، ساندویچ و غذاهای سریع',
      descriptionEn: 'Burgers, pizza, sandwiches, and quick-service eateries',
      iconName: 'Flame',
      weights: { RESPONSIVENESS: 1.4, RELIABILITY: 1.3, FOOD_QUALITY: 1.25, TANGIBLES: 0.9 },
    },
    {
      slug: 'cafe',
      nameFa: 'کافی شاپ',
      nameEn: 'Coffee Shop & Cafe',
      descriptionFa: 'کافه، نوشیدنی‌های گرم و سرد، دسر و فضای کار/گفتگو',
      descriptionEn: 'Specialty coffee, desserts, cozy lounges & study-friendly cafes',
      iconName: 'Coffee',
      weights: { TANGIBLES: 1.35, EMPATHY: 1.3, ASSURANCE: 1.1, FOOD_QUALITY: 1.15 },
    },
    {
      slug: 'traditional',
      nameFa: 'غذای سنتی',
      nameEn: 'Traditional Persian & Dizi',
      descriptionFa: 'دیزی‌سرا، چلوکباب اصیل و غذاهای بومی ایرانی',
      descriptionEn: 'Authentic Dizi houses, traditional Persian stews & heritage cuisine',
      iconName: 'UtensilsCrossed',
      weights: { CULTURAL_FIT: 1.4, FOOD_QUALITY: 1.45, EMPATHY: 1.1 },
    },
    {
      slug: 'ashkadeh',
      nameFa: 'آشکده و حلیم',
      nameEn: 'Ash & Halim Kitchen',
      descriptionFa: 'انواع آش، حلیم و غذاهای سنتی صبحانه و عصرانه',
      descriptionEn: 'Traditional Iranian Ash, Halim, and hearty bowls',
      iconName: 'Soup',
      weights: { FOOD_QUALITY: 1.4, RELIABILITY: 1.25, CULTURAL_FIT: 1.2 },
    },
    {
      slug: 'kebab',
      nameFa: 'کبابی و جگرکی',
      nameEn: 'Kebab & Grill',
      descriptionFa: 'انواع کباب‌های ایرانی و گریل ذغالی',
      descriptionEn: 'Charcoal-grilled kebabs and Persian grill specialties',
      iconName: 'ChefHat',
      weights: { FOOD_QUALITY: 1.5, ASSURANCE: 1.2, CULTURAL_FIT: 1.15 },
    },
    {
      slug: 'vegetarian',
      nameFa: 'گیاهی و سالم',
      nameEn: 'Healthy & Vegetarian',
      descriptionFa: 'غذاهای رژیمی، گیاهی و سلامت‌محور',
      descriptionEn: 'Plant-forward, dietary-friendly and nutritious meals',
      iconName: 'Leaf',
      weights: { FOOD_QUALITY: 1.45, ASSURANCE: 1.3, EMPATHY: 1.2 },
    },
    {
      slug: 'restaurant',
      nameFa: 'رستوران و سلف',
      nameEn: 'Full-Service & Campus Dining',
      descriptionFa: 'رستوران‌های جامع غذاهای ایرانی، فرنگی و سلف‌های دانشگاهی',
      descriptionEn: 'Full-service dining rooms, Iranian/fusion restaurants & campus halls',
      iconName: 'Store',
      weights: { RELIABILITY: 1.25, FOOD_QUALITY: 1.3, TANGIBLES: 1.1, RESPONSIVENESS: 1.15 },
    },
    {
      slug: 'other',
      nameFa: 'بین‌المللی و دریایی',
      nameEn: 'International & Specialty',
      descriptionFa: 'غذاهای دریایی، آسیایی و بین‌المللی',
      descriptionEn: 'Seafood, Asian, and international culinary concepts',
      iconName: 'Globe',
      weights: { FOOD_QUALITY: 1.35, TANGIBLES: 1.2, ASSURANCE: 1.2 },
    },
  ];

  const categoriesBySlug = new Map<string, number>();
  for (const cat of categorySpecs) {
    const createdCat = await prisma.serviceCategory.create({
      data: {
        domainId: foodcheck.id,
        slug: cat.slug,
        nameFa: cat.nameFa,
        nameEn: cat.nameEn,
        descriptionFa: cat.descriptionFa,
        descriptionEn: cat.descriptionEn,
        iconName: cat.iconName,
      },
    });
    categoriesBySlug.set(cat.slug, createdCat.id);

    for (const [dimCode, weight] of Object.entries(cat.weights)) {
      const dimId = dimensionsByCode.get(dimCode);
      if (dimId) {
        await prisma.categoryDimensionWeight.create({
          data: { categoryId: createdCat.id, dimensionId: dimId, weight },
        });
      }
    }
  }

  // 6. All 38 Real DINESERV + FAMM + Cultural Questions from Thesis + Bilingual EN Translations
  const questionBank: Array<{
    code: string;
    audience: QuestionAudience;
    textFa: string;
    textEn: string;
    categorySlug?: string;
  }> = [
    // TANGIBLES (10 questions)
    {
      code: 'TANGIBLES',
      audience: 'EXPERT',
      textFa: 'محوطه، پارکینگ و نمای بیرونی رستوران چقدر جذاب و آراسته است؟',
      textEn: 'How attractive and well-maintained are the exterior facade and parking area?',
    },
    {
      code: 'TANGIBLES',
      audience: 'EXPERT',
      textFa: 'بخش ناهارخوری و فضای نشستن دارای ظاهری جذاب و متناسب است؟',
      textEn: 'Are the dining and family seating areas visually appealing?',
    },
    {
      code: 'TANGIBLES',
      audience: 'EXPERT',
      textFa: 'کارکنان رستوران از لحاظ ظاهری تمیز، مرتب و دارای لباس مناسب هستند؟',
      textEn: 'Are staff members clean, neat, and dressed in appropriate attire?',
    },
    {
      code: 'TANGIBLES',
      audience: 'CUSTOMER',
      textFa: 'دکور رستوران مناسب و درخور تصویر و محدوده قیمتی آن است؟',
      textEn: 'Does the decor match the brand image and price range of the venue?',
    },
    {
      code: 'TANGIBLES',
      audience: 'CUSTOMER',
      textFa: 'منوی غذاهای رستوران واضح و دارای جزئیات لازم (قیمت و ترکیبات) است؟',
      textEn: 'Is the menu easy to read with clear item descriptions and pricing?',
    },
    {
      code: 'TANGIBLES',
      audience: 'CUSTOMER',
      textFa: 'منوی رستوران ظاهری جذاب و متناسب با هویت و محصولات رستوران دارد؟',
      textEn: 'Is the menu visually appealing and reflective of the venue concept?',
    },
    {
      code: 'TANGIBLES',
      audience: 'CUSTOMER',
      textFa: 'رستوران دارای بخش ناهارخوری راحت و بدون مزاحمت صوتی/فضایی است؟',
      textEn: 'Is the dining space comfortable and free from crowding or disturbance?',
    },
    {
      code: 'TANGIBLES',
      audience: 'EXPERT',
      textFa: 'رستوران دارای سرویس بهداشتی تمیز و مرتب است؟',
      textEn: 'Are the restrooms thoroughly clean and well stocked?',
    },
    {
      code: 'TANGIBLES',
      audience: 'EXPERT',
      textFa: 'فضای غذاخوری، کف و سطوح میزها کاملاً تمیز و مرتب است؟',
      textEn: 'Are the dining floor and tabletops spotless and sanitized?',
    },
    {
      code: 'TANGIBLES',
      audience: 'EXPERT',
      textFa: 'میز و صندلی‌های رستوران راحت، استاندارد و مرتب چیدمان شده‌اند؟',
      textEn: 'Are tables and chairs comfortable, sturdy, and neatly arranged?',
    },

    // RELIABILITY (5 questions)
    {
      code: 'RELIABILITY',
      audience: 'EXPERT',
      textFa: 'زمان انتظار پذیرایی و آماده‌سازی سفارش معقول و مطابق وعده است؟',
      textEn: 'Is the wait time for service and food preparation reasonable and punctual?',
    },
    {
      code: 'RELIABILITY',
      audience: 'CUSTOMER',
      textFa: 'کارمندان در صورت بروز اشتباه، به سرعت و به‌شکل مناسبی آن را جبران می‌کنند؟',
      textEn: 'When a mistake occurs, do staff correct and compensate for it promptly?',
    },
    {
      code: 'RELIABILITY',
      audience: 'CUSTOMER',
      textFa: 'سیستم و رویه خدمات رستوران در ساعات شلوغ نیز قابل اتکا و باثبات است؟',
      textEn: 'Is the service workflow dependable and consistent even during peak hours?',
    },
    {
      code: 'RELIABILITY',
      audience: 'CUSTOMER',
      textFa: 'در سفارش‌های گروهی یا رزرو مهمان، کارکنان جزئیات را دقیق چک می‌کنند؟',
      textEn: 'Do staff accurately verify details for group orders and reservations?',
    },
    {
      code: 'RELIABILITY',
      audience: 'CUSTOMER',
      textFa: 'غذای سرو شده دقیقاً همانطور که سفارش داده بودید آماده و تحویل می‌شود؟',
      textEn: 'Is the served food prepared exactly as ordered?',
    },

    // RESPONSIVENESS (2 core + 1 category-specific)
    {
      code: 'RESPONSIVENESS',
      audience: 'BOTH',
      textFa: 'خدمات رستوران سریع و چابک ارائه می‌شوند؟',
      textEn: 'Are services delivered promptly and efficiently?',
    },
    {
      code: 'RESPONSIVENESS',
      audience: 'BOTH',
      textFa: 'برای خواسته‌های ویژه و تغییرات سفارشی شما، رستوران تلاش و همکاری نشان می‌دهد؟',
      textEn: 'Do staff make extra effort to accommodate special requests?',
    },
    {
      code: 'RESPONSIVENESS',
      audience: 'BOTH',
      categorySlug: 'fast-food',
      textFa: 'سرعت تحویل سفارش بیرون‌بر یا ارسال پیک با زمان اعلام‌شده همخوانی دارد؟',
      textEn: 'Does takeaway/delivery turnaround match the promised prep window?',
    },

    // ASSURANCE (6 questions)
    {
      code: 'ASSURANCE',
      audience: 'EXPERT',
      textFa: 'پاسخ‌گویی کارکنان دقیق است و می‌توانند با قطعیت به سوالات پاسخ دهند؟',
      textEn: 'Can staff answer menu and service questions accurately and confidently?',
    },
    {
      code: 'ASSURANCE',
      audience: 'EXPERT',
      textFa: 'فضای رستوران باعث می‌شود در تعامل با کارکنان احساس راحتی و اطمینان داشته باشید؟',
      textEn: 'Does the venue foster comfort and confidence when interacting with staff?',
    },
    {
      code: 'ASSURANCE',
      audience: 'CUSTOMER',
      textFa: 'پرسنل قادر و مایل به ارائه اطلاعات درباره ترکیبات، مواد اولیه و روش تهیه هستند؟',
      textEn: 'Are staff knowledgeable and willing to explain ingredients and cooking methods?',
    },
    {
      code: 'ASSURANCE',
      audience: 'CUSTOMER',
      textFa: 'محیط رستوران به شما احساس امنیت و آرامش خاطر می‌دهد؟',
      textEn: 'Do you feel safe, secure, and well cared for inside the venue?',
    },
    {
      code: 'ASSURANCE',
      audience: 'CUSTOMER',
      textFa: 'پرسنل رستوران آموزش‌دیده، مسلط و باتجربه به نظر می‌رسند؟',
      textEn: 'Do the staff appear well-trained, composed, and professional?',
    },
    {
      code: 'ASSURANCE',
      audience: 'EXPERT',
      textFa: 'مدیریت رستوران از کارکنان حمایت می‌کند تا وظایف خود را به‌خوبی انجام دهند؟',
      textEn: 'Does management visibly support employees to perform their roles well?',
    },

    // EMPATHY (6 core + 1 cafe-specific)
    {
      code: 'EMPATHY',
      audience: 'EXPERT',
      textFa: 'کارمندان به‌جای رویه خشک، نسبت به نیازها و خواسته‌های خاص شما حساس هستند؟',
      textEn: 'Are staff attentive to your individual needs rather than rigid routines?',
    },
    {
      code: 'EMPATHY',
      audience: 'EXPERT',
      textFa: 'تجربه حضور در این رستوران به شما احساس ارزشمندی و خاص بودن می‌دهد؟',
      textEn: 'Does the dining experience make you feel genuinely valued as a guest?',
    },
    {
      code: 'EMPATHY',
      audience: 'EXPERT',
      textFa: 'رستوران نیازها و خواسته‌های معمول مشتریان را پیش‌بینی و فراهم می‌کند؟',
      textEn: 'Does the venue anticipate guest needs proactively?',
    },
    {
      code: 'EMPATHY',
      audience: 'EXPERT',
      textFa: 'امکانات تکمیلی مطلوب (مانند اینترنت بی‌سیم، موسیقی مناسب یا فضای مطالعه) ارائه می‌شود؟',
      textEn: 'Are thoughtful extra amenities (Wi-Fi, ambient music, workspace) available?',
    },
    {
      code: 'EMPATHY',
      audience: 'EXPERT',
      textFa: 'کارمندان در تمام مراحل پذیرایی دلسوز، صمیمی و اطمینان‌بخش هستند؟',
      textEn: 'Are staff consistently warm, empathetic, and reassuring?',
    },
    {
      code: 'EMPATHY',
      audience: 'EXPERT',
      textFa: 'توجه به علایق و رضایت واقعی مشتریان در فضای رستوران به‌خوبی احساس می‌شود؟',
      textEn: 'Do you feel the venue genuinely puts customers’ best interests at heart?',
    },
    {
      code: 'EMPATHY',
      audience: 'BOTH',
      categorySlug: 'cafe',
      textFa: 'راحتی میز، دسترسی به پریز برق و آرامش فضا برای نشستن طولانی یا کار دانشجویی مناسب است؟',
      textEn: 'Are seating comfort, power outlets, and acoustic calm suitable for work or study?',
    },

    // FOOD_QUALITY / FAMM (6 questions)
    {
      code: 'FOOD_QUALITY',
      audience: 'CUSTOMER',
      textFa: 'ظاهر و چیدمان غذا اشتهابرانگیز و جذاب است؟',
      textEn: 'Is the food plating appetizing and visually appealing?',
    },
    {
      code: 'FOOD_QUALITY',
      audience: 'CUSTOMER',
      textFa: 'غذاهای سرو شده طعم لذت‌بخش و خوشایندی دارند؟',
      textEn: 'Do the served dishes deliver rich, enjoyable flavor?',
    },
    {
      code: 'FOOD_QUALITY',
      audience: 'CUSTOMER',
      textFa: 'کیفیت و تازگی مواد اولیه در غذاها به‌وضوح قابل تشخیص است؟',
      textEn: 'Is ingredient freshness clearly noticeable in the dishes?',
    },
    {
      code: 'FOOD_QUALITY',
      audience: 'CUSTOMER',
      textFa: 'غذاهای گرم به‌اندازه کافی داغ و غذاهای سرد به‌اندازه کافی خنک سرو می‌شوند؟',
      textEn: 'Are hot dishes served piping hot and cold items appropriately chilled?',
    },
    {
      code: 'FOOD_QUALITY',
      audience: 'EXPERT',
      textFa: 'بهداشت در فرآیند تهیه و سرو غذا رعایت شده و احساس امنیت غذایی وجود دارد؟',
      textEn: 'Are food safety and preparation hygiene standards clearly upheld?',
    },
    {
      code: 'FOOD_QUALITY',
      audience: 'EXPERT',
      textFa: 'غذاها با توجه به خواسته‌های تغذیه‌ای خاص (رژیمی/گیاهی) قابل سفارش هستند؟',
      textEn: 'Can orders be tailored to special dietary or nutritional preferences?',
    },

    // CULTURAL_FIT (3 questions — Author's thesis contribution)
    {
      code: 'CULTURAL_FIT',
      audience: 'EXPERT',
      textFa: 'رعایت اصول فرهنگی، ادب اجتماعی و حفظ آرامش محیط کاملاً در نظر گرفته شده است؟',
      textEn: 'Are cultural etiquette and a calm, respectful dining atmosphere maintained?',
    },
    {
      code: 'CULTURAL_FIT',
      audience: 'EXPERT',
      textFa: 'مدیریت در برابر بی‌نظمی یا ایجاد مزاحمت، برخورد محترمانه و مؤثری انجام می‌دهد؟',
      textEn: 'Does staff handle disturbances respectfully and effectively?',
    },
    {
      code: 'CULTURAL_FIT',
      audience: 'CUSTOMER',
      textFa: 'رستوران به اصول حلال، ظاهر معقول پرسنل و ایجاد فضای امن خانوادگی توجه کافی دارد؟',
      textEn: 'Does the venue uphold halal standards, modest grooming, and a welcoming family environment?',
    },
  ];

  const createdQuestions: Array<{
    id: number;
    dimensionId: number;
    code: string;
    audience: QuestionAudience;
    categorySlug?: string;
  }> = [];
  for (let i = 0; i < questionBank.length; i++) {
    const q = questionBank[i];
    const dimensionId = dimensionsByCode.get(q.code)!;
    const categoryId = q.categorySlug ? categoriesBySlug.get(q.categorySlug) ?? null : null;
    const created = await prisma.question.create({
      data: {
        domainId: foodcheck.id,
        dimensionId,
        categoryId,
        audience: q.audience,
        textFa: q.textFa,
        textEn: q.textEn,
        weight: 1.0,
        orderIndex: i + 1,
      },
    });
    createdQuestions.push({
      id: created.id,
      dimensionId,
      code: q.code,
      audience: q.audience,
      categorySlug: q.categorySlug,
    });
  }

  // 7. All 21 Real Tehran Venues from Thesis + Rich Profiles + Menu Items
  // Quality profiles calibrate realistic Gap-5 behaviors reflecting thesis findings
  // (e.g., Responsiveness & Empathy often lag slightly while standout spots shine)
  interface VenueSeedSpec {
    slug: string;
    nameFa: string;
    nameEn: string;
    categorySlug: string;
    imagePath: string;
    lat: number;
    lng: number;
    districtFa: string;
    districtEn: string;
    addressFa: string;
    addressEn: string;
    phone?: string;
    openingTime: string;
    closingTime: string;
    hasDelivery: boolean;
    hasTakeaway: boolean;
    hasDineIn: boolean;
    priceTier: number;
    ownerId?: number;
    bias: Record<string, { exp: number; perc: number }>;
    waveImprove?: number;
    menu: Array<{ nameFa: string; nameEn: string; priceToman: number; isSignature?: boolean }>;
    commentFa: string;
  }

  const venueSpecs: VenueSeedSpec[] = [
    {
      slug: 'v-cafe',
      nameFa: 'وی کافه (V-Cafe)',
      nameEn: 'V-Cafe',
      categorySlug: 'cafe',
      imagePath: 'V-cafe-Img4-1024x666.jpg',
      lat: 35.70226405,
      lng: 51.4027913,
      districtFa: 'انقلاب - ولیعصر',
      districtEn: 'Enghelab - Valiasr',
      addressFa: 'خیابان انقلاب، محدوده چهارراه ولیعصر',
      addressEn: 'Enghelab St, near Valiasr Crossroad',
      phone: '021-66401234',
      openingTime: '08:30',
      closingTime: '23:00',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      ownerId: ownerUser.id,
      waveImprove: 0.45,
      bias: {
        TANGIBLES: { exp: 4.1, perc: 4.7 },
        RELIABILITY: { exp: 4.0, perc: 4.4 },
        RESPONSIVENESS: { exp: 4.0, perc: 4.2 },
        ASSURANCE: { exp: 4.1, perc: 4.6 },
        EMPATHY: { exp: 4.0, perc: 4.7 },
        FOOD_QUALITY: { exp: 4.2, perc: 4.6 },
        CULTURAL_FIT: { exp: 4.1, perc: 4.5 },
      },
      menu: [
        { nameFa: 'لاته کارامل دست‌ساز', nameEn: 'Artisan Caramel Latte', priceToman: 165000, isSignature: true },
        { nameFa: 'چیزکیک سن سباستین', nameEn: 'San Sebastian Cheesecake', priceToman: 210000, isSignature: true },
        { nameFa: 'پنینی مرغ پستو', nameEn: 'Chicken Pesto Panini', priceToman: 295000 },
      ],
      commentFa: 'نورپردازی عالی، رفتار حرفه‌ای باریستاها و فضای بسیار آرام برای مطالعه و قرار کاری.',
    },
    {
      slug: 'lamiz-coffee-valiasr',
      nameFa: 'کافه لمیز (چهارراه ولیعصر)',
      nameEn: 'Lamiz Coffee (Valiasr)',
      categorySlug: 'cafe',
      imagePath: 'lamiz-4rah.jpg',
      lat: 35.702148,
      lng: 51.40548985,
      districtFa: 'چهارراه ولیعصر',
      districtEn: 'Valiasr Square',
      addressFa: 'چهارراه ولیعصر، ضلع شمال غربی',
      addressEn: 'Valiasr Crossroad, NW Corner',
      phone: '021-66468811',
      openingTime: '07:30',
      closingTime: '23:30',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      waveImprove: 0.25,
      bias: {
        TANGIBLES: { exp: 4.2, perc: 4.5 },
        RELIABILITY: { exp: 4.3, perc: 4.6 },
        RESPONSIVENESS: { exp: 4.2, perc: 4.1 },
        ASSURANCE: { exp: 4.2, perc: 4.5 },
        EMPATHY: { exp: 4.0, perc: 3.9 },
        FOOD_QUALITY: { exp: 4.3, perc: 4.7 },
        CULTURAL_FIT: { exp: 4.1, perc: 4.3 },
      },
      menu: [
        { nameFa: 'فلت وایت تخصصی', nameEn: 'Specialty Flat White', priceToman: 145000, isSignature: true },
        { nameFa: 'کروسان کره بادام', nameEn: 'Almond Butter Croissant', priceToman: 155000 },
      ],
      commentFa: 'ثبات کیفیت قهوه فوق‌العاده است؛ در ساعات شلوغ بعدازظهر گاهی صف ثبت سفارش کمی طولانی می‌شود.',
    },
    {
      slug: 'dizi-sara-iranian',
      nameFa: 'دیزی‌سرای ایرانیان',
      nameEn: 'Iranian Dizi House',
      categorySlug: 'traditional',
      imagePath: 'diziSaraIranian.JPG',
      lat: 35.70843058,
      lng: 51.40725043,
      districtFa: 'ولیعصر - کریمخان',
      districtEn: 'Valiasr - Karimkhan',
      addressFa: 'خیابان ولیعصر، بالاتر از میدان ولیعصر',
      addressEn: 'Valiasr St, North of Valiasr Sq',
      phone: '021-88904412',
      openingTime: '11:30',
      closingTime: '22:30',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      waveImprove: 0.35,
      bias: {
        TANGIBLES: { exp: 3.9, perc: 4.3 },
        RELIABILITY: { exp: 4.0, perc: 4.4 },
        RESPONSIVENESS: { exp: 4.0, perc: 4.1 },
        ASSURANCE: { exp: 4.0, perc: 4.4 },
        EMPATHY: { exp: 4.1, perc: 4.5 },
        FOOD_QUALITY: { exp: 4.2, perc: 4.8 },
        CULTURAL_FIT: { exp: 4.2, perc: 4.8 },
      },
      menu: [
        { nameFa: 'دیزی سنگی مخصوص با مخلفات کامل', nameEn: 'Signature Stone-Pot Dizi', priceToman: 340000, isSignature: true },
        { nameFa: 'دوغ محلی پارچی', nameEn: 'Traditional Local Doogh', priceToman: 75000 },
      ],
      commentFa: 'طعم اصیل دیزی و فضای صمیمی خانوادگی با رعایت کامل ضوابط فرهنگی و سرویس گرم.',
    },
    {
      slug: 'nikoo-sefat',
      nameFa: 'آشکده نیکوصفت',
      nameEn: 'Nikoo Sefat Ashkadeh',
      categorySlug: 'ashkadeh',
      imagePath: 'nikooSefat.jpg',
      lat: 35.70068097,
      lng: 51.3885224,
      districtFa: 'میدان انقلاب',
      districtEn: 'Enghelab Square',
      addressFa: 'ضلع جنوب غربی میدان انقلاب، خیابان کارگر',
      addressEn: 'Enghelab Sq, Kargar St',
      phone: '021-66927710',
      openingTime: '06:30',
      closingTime: '22:00',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 1,
      waveImprove: 0.2,
      bias: {
        TANGIBLES: { exp: 3.7, perc: 3.8 },
        RELIABILITY: { exp: 4.1, perc: 4.5 },
        RESPONSIVENESS: { exp: 4.2, perc: 4.6 },
        ASSURANCE: { exp: 4.0, perc: 4.4 },
        EMPATHY: { exp: 3.8, perc: 3.9 },
        FOOD_QUALITY: { exp: 4.2, perc: 4.7 },
        CULTURAL_FIT: { exp: 4.2, perc: 4.6 },
      },
      menu: [
        { nameFa: 'آش رشته پرملات مخصوص', nameEn: 'Signature Ash Reshteh', priceToman: 135000, isSignature: true },
        { nameFa: 'حلیم گندم ممتاز', nameEn: 'Classic Wheat Halim', priceToman: 145000, isSignature: true },
      ],
      commentFa: 'سرعت تحویل بالا، مواد اولیه تازه و قیمت بسیار منصفانه در قلب انقلاب.',
    },
    {
      slug: 'laleh-garden',
      nameFa: 'رستوران باغ لاله',
      nameEn: 'Laleh Garden Restaurant',
      categorySlug: 'restaurant',
      imagePath: 'lalehGarden.jpg',
      lat: 35.76218355,
      lng: 51.33043771,
      districtFa: 'شمال غرب تهران',
      districtEn: 'Northwest Tehran',
      addressFa: 'بزرگراه اشرفی اصفهانی، مجموعه باغ لاله',
      addressEn: 'Ashrafi Esfahani Expy, Laleh Complex',
      phone: '021-44205500',
      openingTime: '12:00',
      closingTime: '23:30',
      hasDelivery: false,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 4,
      waveImprove: 0.3,
      bias: {
        TANGIBLES: { exp: 4.5, perc: 4.8 },
        RELIABILITY: { exp: 4.3, perc: 4.5 },
        RESPONSIVENESS: { exp: 4.3, perc: 4.2 },
        ASSURANCE: { exp: 4.4, perc: 4.6 },
        EMPATHY: { exp: 4.3, perc: 4.6 },
        FOOD_QUALITY: { exp: 4.4, perc: 4.7 },
        CULTURAL_FIT: { exp: 4.3, perc: 4.6 },
      },
      menu: [
        { nameFa: 'شیشلیک شاندیز ممتاز', nameEn: 'Shandiz Lamb Shashlik', priceToman: 780000, isSignature: true },
        { nameFa: 'باقالی‌پلو با ماهیچه گوسفندی', nameEn: 'Baghali Polo & Lamb Shank', priceToman: 690000 },
      ],
      commentFa: 'محوطه‌سازی و دکور لوکس، مناسب مهمانی‌های خانوادگی و رسمی.',
    },
    {
      slug: 'andorra-cafe',
      nameFa: 'کافه آندورا',
      nameEn: 'Andorra Cafe',
      categorySlug: 'cafe',
      imagePath: 'andorra.jpg',
      lat: 35.70321407,
      lng: 51.42019619,
      districtFa: 'کالج - انقلاب',
      districtEn: 'College Bridge',
      addressFa: 'خیابان انقلاب، نزدیک پل کالج',
      addressEn: 'Enghelab St, near College Bridge',
      phone: '021-66712230',
      openingTime: '09:00',
      closingTime: '23:00',
      hasDelivery: false,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      waveImprove: 0.35,
      bias: {
        TANGIBLES: { exp: 4.0, perc: 4.5 },
        RELIABILITY: { exp: 4.0, perc: 4.2 },
        RESPONSIVENESS: { exp: 4.1, perc: 4.3 },
        ASSURANCE: { exp: 4.0, perc: 4.3 },
        EMPATHY: { exp: 4.0, perc: 4.5 },
        FOOD_QUALITY: { exp: 4.0, perc: 4.3 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.4 },
      },
      menu: [
        { nameFa: 'موکا فندق', nameEn: 'Hazelnut Mocha', priceToman: 158000, isSignature: true },
        { nameFa: 'بشقاب صبحانه انگلیسی', nameEn: 'Full Breakfast Plate', priceToman: 320000 },
      ],
      commentFa: 'محیطی دنج و برخورد محترمانه پرسنل؛ محبوب دانشجویان امیرکبیر و هنر.',
    },
    {
      slug: 'baraca-cafe',
      nameFa: 'کافه باراکا',
      nameEn: 'Baraca Cafe',
      categorySlug: 'cafe',
      imagePath: 'baraca.jpg',
      lat: 35.70096258,
      lng: 51.40899883,
      districtFa: 'ولیعصر - فلسطین',
      districtEn: 'Valiasr - Felestin',
      addressFa: 'خیابان انقلاب، ضلع غربی دانشگاه امیرکبیر',
      addressEn: 'Enghelab St, West of AUT',
      openingTime: '08:30',
      closingTime: '22:30',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      bias: {
        TANGIBLES: { exp: 4.0, perc: 4.2 },
        RELIABILITY: { exp: 4.0, perc: 4.1 },
        RESPONSIVENESS: { exp: 4.1, perc: 3.9 },
        ASSURANCE: { exp: 4.0, perc: 4.2 },
        EMPATHY: { exp: 4.0, perc: 4.3 },
        FOOD_QUALITY: { exp: 4.1, perc: 4.3 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.2 },
      },
      menu: [
        { nameFa: 'آیس آمریکانو', nameEn: 'Iced Americano', priceToman: 120000, isSignature: true },
        { nameFa: 'کیک شکلاتی بلژیکی', nameEn: 'Belgian Chocolate Cake', priceToman: 175000 },
      ],
      commentFa: 'دسترسی بسیار نزدیک به دانشگاه و نوشیدنی‌های باکیفیت.',
    },
    {
      slug: 'iranjan-cafe',
      nameFa: 'کافه ایران جان',
      nameEn: 'Iran Jan Cafe',
      categorySlug: 'cafe',
      imagePath: 'iranjan.JPG',
      lat: 35.70224378,
      lng: 51.40865694,
      districtFa: 'حوالی امیرکبیر',
      districtEn: 'Amirkabir District',
      addressFa: 'خیابان رشت، تقاطع کوچه رازی',
      addressEn: 'Rasht St, Amirkabir Neighborhood',
      openingTime: '09:00',
      closingTime: '23:00',
      hasDelivery: false,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      bias: {
        TANGIBLES: { exp: 4.1, perc: 4.4 },
        RELIABILITY: { exp: 4.0, perc: 4.2 },
        RESPONSIVENESS: { exp: 4.0, perc: 4.1 },
        ASSURANCE: { exp: 4.0, perc: 4.4 },
        EMPATHY: { exp: 4.1, perc: 4.6 },
        FOOD_QUALITY: { exp: 4.0, perc: 4.2 },
        CULTURAL_FIT: { exp: 4.2, perc: 4.7 },
      },
      menu: [
        { nameFa: 'دمنوش زعفران و بهارنارنج', nameEn: 'Saffron & Orange Blossom Infusion', priceToman: 140000, isSignature: true },
        { nameFa: 'باقلوا بستنی سنتی', nameEn: 'Traditional Baklava & Ice Cream', priceToman: 185000 },
      ],
      commentFa: 'هویت ایرانی دلنشین، موسیقی آرام و همدلی بالا با مشتریان.',
    },
    {
      slug: 'villa-cafe-restaurant',
      nameFa: 'کافه رستوران ویلا',
      nameEn: 'Villa Cafe & Restaurant',
      categorySlug: 'cafe',
      imagePath: 'villa.png',
      lat: 35.70388004,
      lng: 51.41639715,
      districtFa: 'خیابان ویلا (نجات‌الهی)',
      districtEn: 'Villa (Nejatollahi) St',
      addressFa: 'خیابان نجات‌الهی، کوچه فلاح‌پور',
      addressEn: 'Nejatollahi St, Fallahpour Alley',
      openingTime: '10:00',
      closingTime: '23:30',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 3,
      bias: {
        TANGIBLES: { exp: 4.3, perc: 4.5 },
        RELIABILITY: { exp: 4.1, perc: 4.2 },
        RESPONSIVENESS: { exp: 4.2, perc: 3.8 },
        ASSURANCE: { exp: 4.2, perc: 4.4 },
        EMPATHY: { exp: 4.1, perc: 4.2 },
        FOOD_QUALITY: { exp: 4.2, perc: 4.5 },
        CULTURAL_FIT: { exp: 4.1, perc: 4.3 },
      },
      menu: [
        { nameFa: 'پاستا آلفردو گریل', nameEn: 'Grilled Chicken Alfredo Pasta', priceToman: 390000, isSignature: true },
        { nameFa: 'لموناد نعنا طبیعی', nameEn: 'Fresh Mint Lemonade', priceToman: 135000 },
      ],
      commentFa: 'حیاط زیبا و کیفیت غذای خوب؛ زمان انتظار در آخر هفته‌ها قابل بهبود است.',
    },
    {
      slug: 'paradizo-cafe',
      nameFa: 'کافه پارادیزو',
      nameEn: 'Paradizo Cafe',
      categorySlug: 'cafe',
      imagePath: 'paradizo.jpg',
      lat: 35.72337694,
      lng: 51.42930988,
      districtFa: 'سهروردی - بهار',
      districtEn: 'Sohrevardi - Bahar',
      addressFa: 'محدوده خیابان مطهری و سهروردی',
      addressEn: 'Motahari & Sohrevardi District',
      openingTime: '09:30',
      closingTime: '23:30',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 3,
      bias: {
        TANGIBLES: { exp: 4.2, perc: 4.4 },
        RELIABILITY: { exp: 4.1, perc: 4.1 },
        RESPONSIVENESS: { exp: 4.1, perc: 4.0 },
        ASSURANCE: { exp: 4.1, perc: 4.3 },
        EMPATHY: { exp: 4.0, perc: 4.2 },
        FOOD_QUALITY: { exp: 4.1, perc: 4.4 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.1 },
      },
      menu: [
        { nameFa: 'برگر سرآشپز پارادیزو', nameEn: 'Paradizo Chef Burger', priceToman: 380000, isSignature: true },
      ],
      commentFa: 'دکور مدرن و منوی متنوع برگر و قهوه.',
    },
    {
      slug: 'cafe-trade',
      nameFa: 'کافه ترید',
      nameEn: 'Cafe Trade',
      categorySlug: 'cafe',
      imagePath: 'cafeTrade.jpg',
      lat: 35.70162351,
      lng: 51.4026209,
      districtFa: 'انقلاب',
      districtEn: 'Enghelab',
      addressFa: 'خیابان انقلاب، نزدیک چهارراه ولیعصر',
      addressEn: 'Enghelab St, near Valiasr',
      openingTime: '09:00',
      closingTime: '22:30',
      hasDelivery: false,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      bias: {
        TANGIBLES: { exp: 3.9, perc: 4.0 },
        RELIABILITY: { exp: 4.0, perc: 3.9 },
        RESPONSIVENESS: { exp: 4.1, perc: 3.5 },
        ASSURANCE: { exp: 3.9, perc: 4.0 },
        EMPATHY: { exp: 4.0, perc: 3.7 },
        FOOD_QUALITY: { exp: 4.0, perc: 4.1 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.0 },
      },
      menu: [
        { nameFa: 'اسپرسو دوبل تخصصی', nameEn: 'Double Specialty Espresso', priceToman: 110000, isSignature: true },
      ],
      commentFa: 'قهوه قابل قبول اما پاسخگویی پرسنل هنگام شلوغی نیازمند توجه بیشتر است.',
    },
    {
      slug: 'shila-fast-food',
      nameFa: 'فست فود شیلا (شعبه ولیعصر)',
      nameEn: 'Shila Fast Food (Valiasr)',
      categorySlug: 'fast-food',
      imagePath: 'shila.jpeg',
      lat: 35.701047,
      lng: 51.405158,
      districtFa: 'چهارراه ولیعصر',
      districtEn: 'Valiasr Crossroad',
      addressFa: 'خیابان ولیعصر، پایین‌تر از چهارراه ولیعصر',
      addressEn: 'Valiasr St, South of Enghelab',
      phone: '021-66481010',
      openingTime: '11:00',
      closingTime: '23:59',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      waveImprove: 0.4,
      bias: {
        TANGIBLES: { exp: 4.0, perc: 4.3 },
        RELIABILITY: { exp: 4.1, perc: 4.4 },
        RESPONSIVENESS: { exp: 4.2, perc: 4.3 },
        ASSURANCE: { exp: 4.0, perc: 4.2 },
        EMPATHY: { exp: 3.9, perc: 3.8 },
        FOOD_QUALITY: { exp: 4.1, perc: 4.3 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.2 },
      },
      menu: [
        { nameFa: 'هات‌داگ ویژه شیلا', nameEn: 'Shila Special Hot Dog', priceToman: 245000, isSignature: true },
        { nameFa: 'پیتزا پپرونی کلاسیک', nameEn: 'Classic Pepperoni Pizza', priceToman: 315000 },
      ],
      commentFa: 'سرعت تحویل بالا و استاندارد زنجیره‌ای با ثبات در سفارش بیرون‌بر.',
    },
    {
      slug: 'davood-pizza',
      nameFa: 'پیتزا داوود',
      nameEn: 'Davood Pizza',
      categorySlug: 'fast-food',
      imagePath: 'Davood-Pizza.jpg',
      lat: 35.69668495,
      lng: 51.41128055,
      districtFa: 'کوچه لولاگر - نوفل لوشاتو',
      districtEn: 'Lolagar Alley - Neauphle',
      addressFa: 'خیابان حافظ، کوچه لولاگر',
      addressEn: 'Hafez St, Historic Lolagar Alley',
      phone: '021-66703190',
      openingTime: '12:00',
      closingTime: '23:00',
      hasDelivery: false,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      bias: {
        TANGIBLES: { exp: 3.8, perc: 3.6 },
        RELIABILITY: { exp: 4.0, perc: 3.9 },
        RESPONSIVENESS: { exp: 4.1, perc: 3.3 },
        ASSURANCE: { exp: 3.9, perc: 4.1 },
        EMPATHY: { exp: 4.0, perc: 4.2 },
        FOOD_QUALITY: { exp: 4.1, perc: 4.4 },
        CULTURAL_FIT: { exp: 4.1, perc: 4.3 },
      },
      menu: [
        { nameFa: 'پیتزا نوستالژیک مخلوط داوود', nameEn: 'Historic Mixed House Pizza', priceToman: 290000, isSignature: true },
      ],
      commentFa: 'نخستین پیتزافروشی تهران با حال‌وهوای نوستالژیک؛ به دلیل شلوغی، زمان انتظار بالاست.',
    },
    {
      slug: 'jenis-fast-food',
      nameFa: 'فست فود جنیس',
      nameEn: 'Jenis Fast Food',
      categorySlug: 'fast-food',
      imagePath: 'jenis.png',
      lat: 35.70153579,
      lng: 51.40796937,
      districtFa: 'چهارراه ولیعصر',
      districtEn: 'Valiasr Crossroad',
      addressFa: 'خیابان ولیعصر، ضلع مقابل پارک دانشجو',
      addressEn: 'Valiasr St, across Daneshjoo Park',
      openingTime: '11:30',
      closingTime: '23:30',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      bias: {
        TANGIBLES: { exp: 3.8, perc: 3.9 },
        RELIABILITY: { exp: 4.0, perc: 3.8 },
        RESPONSIVENESS: { exp: 4.0, perc: 3.7 },
        ASSURANCE: { exp: 3.9, perc: 3.9 },
        EMPATHY: { exp: 3.8, perc: 3.5 },
        FOOD_QUALITY: { exp: 4.0, perc: 4.1 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.0 },
      },
      menu: [
        { nameFa: 'چیزبرگر دوبل', nameEn: 'Double Cheeseburger', priceToman: 275000, isSignature: true },
      ],
      commentFa: 'دسترسی راحت نزدیک تئاتر شهر و کیفیت متوسط رو به بالا.',
    },
    {
      slug: 'mister-keyvan',
      nameFa: 'فست فود مستر کیوان',
      nameEn: 'Mr. Keyvan Fast Food',
      categorySlug: 'fast-food',
      imagePath: '1735137820495.jpg',
      lat: 35.70271638,
      lng: 51.40845048,
      districtFa: 'روبه روی امیرکبیر',
      districtEn: 'Near Amirkabir University',
      addressFa: 'خیابان رشت، محدوده دانشگاه امیرکبیر',
      addressEn: 'Rasht St, Amirkabir Campus',
      openingTime: '11:00',
      closingTime: '23:00',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 1,
      waveImprove: 0.35,
      bias: {
        TANGIBLES: { exp: 3.8, perc: 3.9 },
        RELIABILITY: { exp: 3.9, perc: 4.2 },
        RESPONSIVENESS: { exp: 4.0, perc: 4.3 },
        ASSURANCE: { exp: 3.9, perc: 4.0 },
        EMPATHY: { exp: 3.9, perc: 4.1 },
        FOOD_QUALITY: { exp: 4.0, perc: 4.3 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.2 },
      },
      menu: [
        { nameFa: 'پیتزا ویژه دانشجویی', nameEn: 'Campus Special Pizza', priceToman: 230000, isSignature: true },
      ],
      commentFa: 'قیمت دانشجویی مناسب و تحویل سریع در موج دوم و سوم ارزیابی.',
    },
    {
      slug: 'lanima-kashani',
      nameFa: 'لنیما',
      nameEn: 'Lanima Fast Food',
      categorySlug: 'fast-food',
      imagePath: '1734964551714.jpg',
      lat: 35.702023,
      lng: 51.4238728,
      districtFa: 'فردوسی - انقلاب',
      districtEn: 'Ferdowsi - Enghelab',
      addressFa: 'خیابان انقلاب، نزدیک میدان فردوسی',
      addressEn: 'Enghelab St, near Ferdowsi Sq',
      phone: '09901759179',
      openingTime: '12:00',
      closingTime: '23:30',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      ownerId: ownerUser.id,
      bias: {
        TANGIBLES: { exp: 4.0, perc: 4.2 },
        RELIABILITY: { exp: 4.0, perc: 4.0 },
        RESPONSIVENESS: { exp: 4.1, perc: 3.9 },
        ASSURANCE: { exp: 4.0, perc: 4.1 },
        EMPATHY: { exp: 4.0, perc: 4.0 },
        FOOD_QUALITY: { exp: 4.1, perc: 4.4 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.2 },
      },
      menu: [
        { nameFa: 'ساندویچ رُست‌بیف لنیما', nameEn: 'Lanima Roast Beef Sub', priceToman: 310000, isSignature: true },
      ],
      commentFa: 'طعم گوشت تازه و نان باکیفیت.',
    },
    {
      slug: 'sib-360',
      nameFa: 'سیب ۳۶۰',
      nameEn: 'Sib 360',
      categorySlug: 'vegetarian',
      imagePath: '1736508441331.jpg',
      lat: 35.6926375,
      lng: 51.394661,
      districtFa: 'انقلاب - کارگر',
      districtEn: 'Enghelab - Kargar',
      addressFa: 'محدوده خیابان کارگر جنوبی',
      addressEn: 'South Kargar St',
      openingTime: '11:30',
      closingTime: '23:30',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      bias: {
        TANGIBLES: { exp: 4.1, perc: 3.9 },
        RELIABILITY: { exp: 4.1, perc: 3.8 },
        RESPONSIVENESS: { exp: 4.2, perc: 3.2 },
        ASSURANCE: { exp: 4.0, perc: 3.9 },
        EMPATHY: { exp: 4.0, perc: 3.5 },
        FOOD_QUALITY: { exp: 4.2, perc: 4.1 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.1 },
      },
      menu: [
        { nameFa: 'سیب‌زمینی تنوری ویژه با سس سبز', nameEn: 'Herb Roasted Potato Bowl', priceToman: 185000, isSignature: true },
      ],
      commentFa: 'پیشنهاد خوب برای میان‌وعده؛ مدیریت صف سفارش نیاز به چابکی بیشتر دارد.',
    },
    {
      slug: 'toranj-self-aut',
      nameFa: 'سلف ترنج — دانشگاه امیرکبیر',
      nameEn: 'Toranj Dining Hall (AUT)',
      categorySlug: 'restaurant',
      imagePath: 'toranj-self.jpg',
      lat: 35.7033602,
      lng: 51.4121032,
      districtFa: 'دانشگاه صنعتی امیرکبیر',
      districtEn: 'Amirkabir University Campus',
      addressFa: 'محوطه دانشگاه صنعتی امیرکبیر، ساختمان ترنج',
      addressEn: 'Inside Amirkabir University of Technology',
      openingTime: '11:30',
      closingTime: '15:00',
      hasDelivery: false,
      hasTakeaway: false,
      hasDineIn: true,
      priceTier: 1,
      waveImprove: 0.3,
      bias: {
        TANGIBLES: { exp: 3.7, perc: 4.1 },
        RELIABILITY: { exp: 3.8, perc: 4.0 },
        RESPONSIVENESS: { exp: 3.9, perc: 3.8 },
        ASSURANCE: { exp: 3.8, perc: 4.1 },
        EMPATHY: { exp: 3.7, perc: 3.6 },
        FOOD_QUALITY: { exp: 3.8, perc: 4.1 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.5 },
      },
      menu: [
        { nameFa: 'چلوکباب کوبیده سلف', nameEn: 'Campus Koobideh Kebab', priceToman: 95000, isSignature: true },
      ],
      commentFa: 'بهترین گزینه اقتصادی داخل دانشگاه با محیط منظم و بهداشت مناسب.',
    },
    {
      slug: 'self-glass-aut',
      nameFa: 'سلف شیشه‌ای — دانشگاه امیرکبیر',
      nameEn: 'Glass Dining Hall (AUT)',
      categorySlug: 'restaurant',
      imagePath: 'selfglass.jpg',
      lat: 35.70497204,
      lng: 51.41007587,
      districtFa: 'دانشگاه صنعتی امیرکبیر',
      districtEn: 'Amirkabir University Campus',
      addressFa: 'صحن مرکزی دانشگاه صنعتی امیرکبیر',
      addressEn: 'Central Yard, Amirkabir University',
      openingTime: '11:30',
      closingTime: '14:30',
      hasDelivery: false,
      hasTakeaway: false,
      hasDineIn: true,
      priceTier: 1,
      bias: {
        TANGIBLES: { exp: 3.6, perc: 3.9 },
        RELIABILITY: { exp: 3.8, perc: 3.9 },
        RESPONSIVENESS: { exp: 3.9, perc: 3.5 },
        ASSURANCE: { exp: 3.8, perc: 3.9 },
        EMPATHY: { exp: 3.6, perc: 3.4 },
        FOOD_QUALITY: { exp: 3.7, perc: 3.8 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.3 },
      },
      menu: [
        { nameFa: 'زرشک‌پلو با مرغ', nameEn: 'Zereshk Polo with Chicken', priceToman: 88000, isSignature: true },
      ],
      commentFa: 'فضای روشن و دسترسی سریع در دانشگاه؛ تنوع منوی رژیمی می‌تواند بیشتر شود.',
    },
    {
      slug: 'tak-golpa',
      nameFa: 'رستوران تک گلپا',
      nameEn: 'Tak Golpa Restaurant',
      categorySlug: 'kebab',
      imagePath: 'golpa.jpeg',
      lat: 35.6992087,
      lng: 51.4183019,
      districtFa: 'حافظ - فردوسی',
      districtEn: 'Hafez - Ferdowsi',
      addressFa: 'خیابان حافظ، تقاطع نوفل‌لوشاتو',
      addressEn: 'Hafez St, Neauphle Crossroad',
      openingTime: '11:30',
      closingTime: '22:30',
      hasDelivery: true,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 2,
      bias: {
        TANGIBLES: { exp: 3.8, perc: 3.7 },
        RELIABILITY: { exp: 4.0, perc: 4.1 },
        RESPONSIVENESS: { exp: 4.0, perc: 3.9 },
        ASSURANCE: { exp: 4.0, perc: 4.2 },
        EMPATHY: { exp: 3.9, perc: 3.8 },
        FOOD_QUALITY: { exp: 4.2, perc: 4.5 },
        CULTURAL_FIT: { exp: 4.1, perc: 4.3 },
      },
      menu: [
        { nameFa: 'چلوکباب سلطانی مخصوص', nameEn: 'Soltani Mixed Kebab', priceToman: 460000, isSignature: true },
      ],
      commentFa: 'کیفیت کباب بسیار خوب ولی فضای سالن کمی قدیمی و سنتی است.',
    },
    {
      slug: 'seyed-ash-halim',
      nameFa: 'آش و حلیم سید (دانشجو)',
      nameEn: 'Seyed Ash & Halim',
      categorySlug: 'ashkadeh',
      imagePath: 'daneshjoo.JPG',
      lat: 35.70152256,
      lng: 51.40789445,
      districtFa: 'پارک دانشجو',
      districtEn: 'Daneshjoo Park',
      addressFa: 'حاشیه پارک دانشجو، چهارراه ولیعصر',
      addressEn: 'Daneshjoo Park Edge, Valiasr',
      openingTime: '06:00',
      closingTime: '21:30',
      hasDelivery: false,
      hasTakeaway: true,
      hasDineIn: true,
      priceTier: 1,
      bias: {
        TANGIBLES: { exp: 3.5, perc: 3.5 },
        RELIABILITY: { exp: 3.9, perc: 4.2 },
        RESPONSIVENESS: { exp: 4.0, perc: 4.4 },
        ASSURANCE: { exp: 3.8, perc: 4.0 },
        EMPATHY: { exp: 3.7, perc: 3.8 },
        FOOD_QUALITY: { exp: 4.0, perc: 4.4 },
        CULTURAL_FIT: { exp: 4.0, perc: 4.4 },
      },
      menu: [
        { nameFa: 'حلیم داغ صبحانه', nameEn: 'Morning Hot Halim', priceToman: 120000, isSignature: true },
      ],
      commentFa: 'سریع، اقتصادی و بسیار مناسب صبحانه پیش از کلاس‌های صبح.',
    },
  ];

  const evaluators = [
    { user: expert1, role: 'EXPERT' as const, occasion: 'FAMILY' as VisitOccasion },
    { user: expert2, role: 'EXPERT' as const, occasion: 'QUICK_MEAL' as VisitOccasion },
    { user: customer1, role: 'CUSTOMER' as const, occasion: 'HANGOUT' as VisitOccasion },
    { user: customer2, role: 'CUSTOMER' as const, occasion: 'FAMILY' as VisitOccasion },
    { user: customer3, role: 'CUSTOMER' as const, occasion: 'QUICK_MEAL' as VisitOccasion },
  ];

  const waves = [wave1, wave2, wave3];
  const createdVenueIds: number[] = [];

  for (let vIdx = 0; vIdx < venueSpecs.length; vIdx++) {
    const spec = venueSpecs[vIdx];
    const categoryId = categoriesBySlug.get(spec.categorySlug)!;

    const venue = await prisma.serviceVenue.create({
      data: {
        domainId: foodcheck.id,
        categoryId,
        ownerId: spec.ownerId ?? null,
        slug: spec.slug,
        nameFa: spec.nameFa,
        nameEn: spec.nameEn,
        descriptionFa: spec.commentFa,
        descriptionEn: `Evaluated in Amirkabir University Service Quality Thesis Study — ${spec.districtEn}.`,
        imagePath: spec.imagePath,
        latitude: spec.lat,
        longitude: spec.lng,
        cityFa: 'تهران',
        cityEn: 'Tehran',
        districtFa: spec.districtFa,
        districtEn: spec.districtEn,
        addressFa: spec.addressFa,
        addressEn: spec.addressEn,
        phone: spec.phone ?? '021-66400000',
        openingTime: spec.openingTime,
        closingTime: spec.closingTime,
        workingDaysFa: 'همه‌روزه',
        workingDaysEn: 'Daily',
        hasDelivery: spec.hasDelivery,
        hasTakeaway: spec.hasTakeaway,
        hasDineIn: spec.hasDineIn,
        priceTier: spec.priceTier,
        viewCount: 120 + vIdx * 17,
        isVerified: true,
        isVisible: true,
        menuItems: {
          create: spec.menu.map((m) => ({
            nameFa: m.nameFa,
            nameEn: m.nameEn,
            priceToman: m.priceToman,
            isSignature: Boolean(m.isSignature),
          })),
        },
        comments: {
          create: [
            {
              authorId: customer1.id,
              content: spec.commentFa,
              visitContext: 'حضوری — بررسی میدانی',
              status: 'APPROVED',
            },
          ],
        },
      },
    });
    createdVenueIds.push(venue.id);

    // Seed multi-wave Spiral Evaluations (Wave 1, Wave 2, Wave 3)
    for (let wIdx = 0; wIdx < waves.length; wIdx++) {
      const wave = waves[wIdx];
      // Not every venue has all 3 waves (some have Wave 1 + Wave 3, showcasing realistic coverage & confidence differences)
      if (wIdx === 1 && vIdx % 3 === 2) continue;

      const waveProgressBonus = (spec.waveImprove ?? 0) * (wIdx / 2);

      for (let eIdx = 0; eIdx < evaluators.length; eIdx++) {
        // Showcase all 3 trust tiers across the 21 venues:
        // - vIdx 0..18: Full Expert + Customer multi-wave audits (EXPERT_AUDITED, high confidence)
        // - vIdx 19 (Tak Golpa): Customer-only 3 reviews (COMMUNITY_VERIFIED)
        // - vIdx 20 (Seyed Ash & Halim): Single wave customer review (PROVISIONAL)
        if (vIdx === 19 && eIdx <= 1) continue;
        if (vIdx === 20 && (eIdx <= 1 || wIdx < 2 || eIdx >= 3)) continue;

        const ev = evaluators[eIdx];
        const answersToCreate = createdQuestions
          .filter((q) => {
            if (q.categorySlug && q.categorySlug !== spec.categorySlug) return false;
            if (ev.role === 'EXPERT') return q.audience === 'EXPERT' || q.audience === 'BOTH';
            return q.audience === 'CUSTOMER' || q.audience === 'BOTH';
          })
          .map((q) => {
            const dimBias = spec.bias[q.code] ?? { exp: 4.0, perc: 4.0 };
            const jitterExp = (deterministicScore(vIdx * 100 + wIdx * 20 + eIdx * 7 + q.id, 0, 2) - 1) * 0.4;
            const jitterPerc = (deterministicScore(vIdx * 130 + wIdx * 31 + eIdx * 11 + q.id, 0, 2) - 1) * 0.5;
            const expectationScore = Math.min(5, Math.max(1, Math.round(dimBias.exp + jitterExp)));
            const perceptionScore = Math.min(
              5,
              Math.max(1, Math.round(dimBias.perc + waveProgressBonus + jitterPerc))
            );
            return {
              questionId: q.id,
              expectationScore,
              perceptionScore,
            };
          });

        await prisma.evaluationSubmission.create({
          data: {
            venueId: venue.id,
            userId: ev.user.id,
            waveId: wave.id,
            evaluatorRole: ev.role,
            phase: 'PAIRED',
            status: 'APPROVED',
            visitOccasion: ev.occasion,
            demographicSnapshot: {
              ageGroup: ev.role === 'EXPERT' ? 'AGE_35_44' : 'AGE_18_24',
              educationLevel: 'MASTER_PHD',
              visitPurpose: ev.occasion,
            },
            reviewedById: adminUser.id,
            reviewedAt: new Date(),
            answers: {
              create: answersToCreate,
            },
          },
        });
      }
    }
  }

  // Add 1 PENDING submission & 1 PENDING comment for Admin Moderation Queue testing
  await prisma.evaluationSubmission.create({
    data: {
      venueId: createdVenueIds[0],
      userId: customer2.id,
      waveId: wave3.id,
      evaluatorRole: 'CUSTOMER',
      phase: 'PAIRED',
      status: 'PENDING',
      visitOccasion: 'FAMILY',
      notesFa: 'ارزیابی جدید خانوادگی در انتظار تایید کمیته کیفیت',
      notesEn: 'New family dining evaluation awaiting quality committee verification',
      demographicSnapshot: {
        gender: 'FEMALE',
        ageGroup: 'AGE_25_34',
        educationLevel: 'MASTER_PHD',
        culturalSensitivity: 5,
      },
      answers: {
        create: createdQuestions.slice(0, 8).map((q) => ({
          questionId: q.id,
          expectationScore: 4,
          perceptionScore: 5,
        })),
      },
    },
  });

  await prisma.reviewComment.create({
    data: {
      venueId: createdVenueIds[2],
      authorId: customer2.id,
      content: 'کیفیت دوغ و دیزی فوق‌العاده بود و محیط خانوادگی بسیار محترمانه‌ای داشت.',
      visitContext: 'شام خانوادگی',
      status: 'PENDING',
    },
  });

  const processed = await recalculateDomainSnapshots(foodcheck.id);
  console.log(`Seeded ${processed} venues with multi-wave SERVQUAL/DINESERV + FAMM + Cultural Gap-5 snapshots.`);
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
