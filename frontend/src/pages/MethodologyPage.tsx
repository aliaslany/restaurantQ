import { BookOpen, Compass, Layers, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export default function MethodologyPage() {
  const { lang } = useLanguage();

  const cards = [
    {
      icon: Layers,
      titleFa: '۱. مدل هفت‌بُعدی توسعه داده‌شده (DINESERV + FAMM + فرهنگ)',
      titleEn: '1. Extended 7-Dimension Model (DINESERV + FAMM + Cultural Fit)',
      bodyFa:
        'پنج بُعد کلاسیک SERVQUAL/DINESERV (ملموسات، قابلیت اطمینان، پاسخ‌گویی، تضمین، همدلی) با کیفیت غذا از مدل FAMM و بُعد بومی «تناسب فرهنگی و اجتماعی» (پیشنهاد اصلی پایان‌نامه برای تطبیق با فرهنگ ایرانی-اسلامی) ترکیب شده است.',
      bodyEn:
        'Combines the 5 SERVQUAL/DINESERV dimensions (Tangibles, Reliability, Responsiveness, Assurance, Empathy) with Food Quality (FAMM) and an original Cultural & Social Fit dimension designed for non-Western/Iranian service contexts.',
    },
    {
      icon: Sparkles,
      titleFa: '۲. تحلیل شکاف پنجم (Gap-5) و حل پارادوکس Gap = 0',
      titleEn: '2. Gap-5 Analysis & Resolving the Gap = 0 Paradox',
      bodyFa:
        'شکاف خام برابر P − E است. اما اگر در یک رستوران ضعیف هم انتظار ۱ و هم ادراک ۱ باشد، Gap=0 با یک رستوران عالی (انتظار ۵، ادراک ۵) برابر می‌شود! موتور فودچک نسخه دوم با ترکیب ۰.۶۵ امتیاز ادراک و ۰.۳۵ امتیاز Gap-5 (در مقیاس ۰ تا ۱۰۰) این خطای کلاسیک را برطرف می‌کند.',
      bodyEn:
        'Raw Gap-5 equals P − E. Because low-expectation / low-perception (1−1=0) would falsely tie with high-expectation / high-perception (5−5=0), v2 blends 65% absolute perceived quality with 35% normalized Gap-5 fulfillment on a 0–100 scale.',
    },
    {
      icon: RefreshCw,
      titleFa: '۳. مدل حلزونی پویا و موج‌های دوره‌ای (Spiral Waves)',
      titleEn: '3. Dynamic Self-Improving Spiral Model',
      bodyFa:
        'به‌جای ارزیابی ایستا، ارزیابی‌ها در موج‌های دوره‌ای (ماهانه/فصلی) ثبت می‌شوند. موج‌های جدیدتر با ضریب زوال نمایی (λ^Δw، پیش‌فرض λ=0.78) وزن بالاتری می‌گیرند تا کسب‌وکارهایی که کیفیت خود را اصلاح می‌کنند، سریع‌تر در رتبه‌بندی رشد کنند.',
      bodyEn:
        'Evaluations are grouped into iterative Spiral Waves. Newer waves receive exponentially higher weight via λ^Δw (default λ = 0.78), rewarding venues that actively close service gaps over time.',
    },
    {
      icon: ShieldCheck,
      titleFa: '۴. خریدار مرموز، پروفایل اجتماعی و انقباض بیزی',
      titleEn: '4. Mystery Shoppers, Demographics & Bayesian Shrinkage',
      bodyFa:
        'ارزیابی کارشناسان ممیز (خریدار مرموز) ضریب اعتبار ۶۵٪ در برابر ۳۵٪ نظرات مشتریان دارد و داده‌های جمعیت‌شناختی (سن، تحصیلات، هدف مراجعه، حساسیت فرهنگی) برای کالیبراسیون استفاده می‌شوند. همچنین فرمول Empirical Bayes مانع صدرنشینی رستوران‌های کم‌بازدید تک‌رأی می‌شود.',
      bodyEn:
        'Expert Mystery-Shopper audits carry 65% authority vs. 35% customer feedback, calibrated with socio-demographic context. Empirical Bayes shrinkage pulls sparse single-review outliers toward the domain prior until verified confidence grows.',
    },
    {
      icon: Compass,
      titleFa: '۵. پیشنهاد هوشمند چندمعیاره و معماری فرادامنه‌ای',
      titleEn: '5. Multi-Criteria Suggestion & Domain-Agnostic Core',
      bodyFa:
        'موتور پیشنهادگر بر پایه وزن‌های شخصی کاربر در ۷ بُعد، فاصله جغرافیایی (تابع نزولی نمایی)، سطح قیمتی و دسته‌بندی رتبه‌بندی کرده و دلایل توصیه را شفاف بیان می‌کند. هسته ServiceDomain اجازه می‌دهد کلینیک‌ها، هتل‌ها یا خدمات الکترونیک بدون تغییر کد اضافه شوند.',
      bodyEn:
        'Personalized suggestions fuse user-weighted quality dimensions, exponential distance utility, and price preferences with transparent explanations—built on a ServiceDomain core ready for healthcare, hospitality, or e-services.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-emerald-950 p-8 text-white shadow-lg">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-emerald-300">
          <BookOpen className="h-3.5 w-3.5" />
          <span>
            {lang === 'fa'
              ? 'دانشگاه صنعتی امیرکبیر (پلی‌تکنیک تهران) • دانشکده مدیریت، علم و فناوری'
              : 'Amirkabir University of Technology (Tehran Polytechnic)'}
          </span>
        </div>
        <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">
          {lang === 'fa'
            ? 'ارزیابی کیفیت خدمات رستوران‌ها در وبگاه معرفی خدمات (فودچک)'
            : 'Service Quality Assessment & Recommendation Architecture (FoodCheck)'}
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          {lang === 'fa'
            ? 'نگارش: علی اسلانی کتولی | استاد راهنما: دکتر محمدرضا رزازی | پیاده‌سازی و ارتقای کامل به نسخه پلتفرم پیشنهادگر علمی'
            : 'M.Sc. Thesis by Ali Aslani Katooli | Supervised by Dr. Mohammad Reza Razzazi | Production Quality-Based Suggestion Engine'}
        </p>
      </div>

      <div className="space-y-4">
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div
              key={idx}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {lang === 'fa' ? c.titleFa : c.titleEn}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {lang === 'fa' ? c.bodyFa : c.bodyEn}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-3xl border border-slate-200 bg-slate-900 p-6 font-mono text-xs text-emerald-300" dir="ltr">
        <div className="mb-2 font-sans text-xs font-bold uppercase tracking-wider text-slate-400">
          Core Mathematical Formulation
        </div>
        <div>DimScore_d = 0.65 * ((P_d - 1) / 4) * 100 + 0.35 * ((Gap5_d + 4) / 8) * 100</div>
        <div className="mt-1">WaveWeight(w) = spiralDecay ^ (latestWave - w)</div>
        <div className="mt-1">
          OverallScore = (n_eff * RawComposite + m * PriorMean) / (n_eff + m)
        </div>
        <div className="mt-1">
          n_eff = 3.0 * ExpertAudits + 1.0 * CustomerEvaluations
        </div>
      </div>
    </div>
  );
}
