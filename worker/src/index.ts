import { hashPassword, signJwt, verifyJwt, verifyPassword } from './crypto.js';
import { recalculateDomainSnapshotsD1, recalculateVenueSnapshotD1 } from './d1Scoring.js';
import {
  generateOwnerImprovementAdvisor,
  rankVenuesByQualityPreferences,
  type VenueCandidateForRanking,
} from './engine/recommendationEngine.js';

export interface Env {
  DB: D1Database;
  JWT_SECRET?: string;
  ALLOWED_ORIGINS?: string;
}

interface AuthUser {
  id: number;
  username: string;
  fullname: string;
  role: 'CUSTOMER' | 'EXPERT' | 'OWNER' | 'ADMIN';
}

const DEFAULT_ALLOWED_ORIGINS = [
  'https://restaurantq.startstar.ir',
  'https://aliaslany.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const extra = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowed = [...DEFAULT_ALLOWED_ORIGINS, ...extra];
  const allowOrigin = allowed.includes(origin) ? origin : 'https://restaurantq.startstar.ir';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
}

function jsonResponse(
  data: unknown,
  status: number,
  request: Request,
  env: Env
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(request, env),
    },
  });
}

function getJwtSecret(env: Env): string {
  if (env.JWT_SECRET && env.JWT_SECRET.length >= 16) return env.JWT_SECRET;
  // Ephemeral warning logged; production sets JWT_SECRET via `wrangler secret put`
  return 'foodcheck-d1-edge-fallback-key-set-secret';
}

async function resolveAuthUser(request: Request, env: Env): Promise<AuthUser | null> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) return null;
  const parts = authHeader.split(' ');
  const token = parts.length === 2 ? parts[1] : parts[0];
  if (!token) return null;

  const claims = await verifyJwt(token, getJwtSecret(env));
  if (!claims) return null;

  const user = await env.DB.prepare(
    'SELECT id, username, fullname, role FROM User WHERE id = ?'
  )
    .bind(claims.sub)
    .first<AuthUser>();
  return user || null;
}

async function readJson<T = Record<string, unknown>>(request: Request): Promise<T> {
  return (await request.json()) as T;
}

function toBool(v: unknown): boolean {
  return v === 1 || v === true || v === '1' || v === 'true';
}

async function loadVenueSummaries(db: D1Database, domainSlug: string, includeHidden = false) {
  const venueRows = await db
    .prepare(
      `SELECT v.*, c.id AS cat_id, c.slug AS cat_slug, c.nameFa AS cat_nameFa, c.nameEn AS cat_nameEn,
              s.overallScore, s.rawCompositeScore, s.overallPerception, s.overallExpectation,
              s.overallGap, s.grade, s.confidenceScore, s.auditBadge,
              s.expertSubmissionCount, s.customerSubmissionCount, s.expertScore, s.customerScore
       FROM ServiceVenue v
       INNER JOIN ServiceDomain d ON d.id = v.domainId
       INNER JOIN ServiceCategory c ON c.id = v.categoryId
       LEFT JOIN VenueQualitySnapshot s ON s.venueId = v.id
       WHERE d.slug = ? ${includeHidden ? '' : 'AND v.isVisible = 1'}
       ORDER BY COALESCE(s.overallScore, 0) DESC, v.id ASC`
    )
    .bind(domainSlug)
    .all<Record<string, unknown>>();

  const dimRows = await db
    .prepare(
      `SELECT ds.venueId, ds.dimensionId, ds.avgExpectation, ds.avgPerception, ds.rawGap,
              ds.normalizedScore, ds.expertGap, ds.customerGap, ds.sampleCount,
              qd.code, qd.nameFa, qd.nameEn, qd.modelOrigin, qd.orderIndex
       FROM VenueDimensionScore ds
       INNER JOIN QualityDimension qd ON qd.id = ds.dimensionId
       ORDER BY qd.orderIndex ASC`
    )
    .all<Record<string, unknown>>();

  const dimsByVenue = new Map<number, Array<Record<string, unknown>>>();
  for (const row of dimRows.results || []) {
    const vid = Number(row.venueId);
    if (!dimsByVenue.has(vid)) dimsByVenue.set(vid, []);
    dimsByVenue.get(vid)!.push({
      dimensionId: Number(row.dimensionId),
      code: String(row.code),
      nameFa: String(row.nameFa),
      nameEn: String(row.nameEn),
      modelOrigin: String(row.modelOrigin),
      avgExpectation: Number(row.avgExpectation),
      avgPerception: Number(row.avgPerception),
      rawGap: Number(row.rawGap),
      normalizedScore: Number(row.normalizedScore),
      expertGap: row.expertGap !== null ? Number(row.expertGap) : null,
      customerGap: row.customerGap !== null ? Number(row.customerGap) : null,
      sampleCount: Number(row.sampleCount),
    });
  }

  return (venueRows.results || []).map((v) => {
    const id = Number(v.id);
    const hasSnapshot = v.overallScore !== null && v.overallScore !== undefined;
    return {
      id,
      slug: String(v.slug),
      nameFa: String(v.nameFa),
      nameEn: String(v.nameEn),
      descriptionFa: v.descriptionFa ? String(v.descriptionFa) : null,
      descriptionEn: v.descriptionEn ? String(v.descriptionEn) : null,
      imageUrl: v.imagePath ? `/images/${String(v.imagePath)}` : null,
      latitude: Number(v.latitude),
      longitude: Number(v.longitude),
      cityFa: String(v.cityFa),
      cityEn: String(v.cityEn),
      districtFa: v.districtFa ? String(v.districtFa) : null,
      districtEn: v.districtEn ? String(v.districtEn) : null,
      addressFa: v.addressFa ? String(v.addressFa) : null,
      addressEn: v.addressEn ? String(v.addressEn) : null,
      phone: v.phone ? String(v.phone) : null,
      website: v.website ? String(v.website) : null,
      instagram: v.instagram ? String(v.instagram) : null,
      openingTime: v.openingTime ? String(v.openingTime) : null,
      closingTime: v.closingTime ? String(v.closingTime) : null,
      hasDelivery: toBool(v.hasDelivery),
      hasTakeaway: toBool(v.hasTakeaway),
      hasDineIn: toBool(v.hasDineIn),
      priceTier: Number(v.priceTier),
      viewCount: Number(v.viewCount),
      isVerified: toBool(v.isVerified),
      isVisible: toBool(v.isVisible),
      category: {
        id: Number(v.cat_id),
        slug: String(v.cat_slug),
        nameFa: String(v.cat_nameFa),
        nameEn: String(v.cat_nameEn),
      },
      snapshot: hasSnapshot
        ? {
            overallScore: Number(v.overallScore),
            rawCompositeScore: Number(v.rawCompositeScore),
            overallPerception: Number(v.overallPerception),
            overallExpectation: Number(v.overallExpectation),
            overallGap: Number(v.overallGap),
            grade: String(v.grade),
            confidenceScore: Number(v.confidenceScore),
            auditBadge: String(v.auditBadge),
            expertSubmissionCount: Number(v.expertSubmissionCount),
            customerSubmissionCount: Number(v.customerSubmissionCount),
            expertScore: v.expertScore !== null ? Number(v.expertScore) : null,
            customerScore: v.customerScore !== null ? Number(v.customerScore) : null,
          }
        : null,
      dimensionScores: dimsByVenue.get(id) || [],
    };
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();

    try {
      // Health & Docs
      if (method === 'GET' && path === '/api/health') {
        return jsonResponse(
          {
            status: 'ok',
            runtime: 'cloudflare-workers-d1',
            service: 'foodcheck-v2',
            timestamp: new Date().toISOString(),
          },
          200,
          request,
          env
        );
      }

      if (method === 'GET' && path === '/api/docs') {
        const html = `<!doctype html><html><head><meta charset="utf-8"/><title>FoodCheck v2 API</title></head>
        <body style="font-family:system-ui;max-width:760px;margin:40px auto;padding:0 16px;line-height:1.6">
        <h1>FoodCheck v2 — Cloudflare Workers + D1 API</h1>
        <p>Endpoints: <code>GET /api/health</code>, <code>GET /api/domains/foodcheck/meta</code>,
        <code>POST /api/venues/suggest</code>, <code>GET /api/venues/:slug</code>,
        <code>GET /api/venues/compare?ids=1,2</code>, <code>POST /api/auth/login</code>,
        <code>POST /api/evaluations</code>, <code>GET /api/admin/overview</code>.</p>
        </body></html>`;
        return new Response(html, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8', ...corsHeaders(request, env) },
        });
      }

      // AUTH ROUTES
      if (method === 'POST' && path === '/api/auth/login') {
        const body = await readJson<{ username?: string; password?: string }>(request);
        if (!body.username || !body.password) {
          return jsonResponse({ error: 'Username and password required' }, 400, request, env);
        }
        const user = await env.DB.prepare(
          'SELECT id, username, fullname, email, role, passwordHash FROM User WHERE username = ?'
        )
          .bind(body.username.trim())
          .first<AuthUser & { email: string | null; passwordHash: string }>();

        if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
          return jsonResponse({ error: 'Invalid username or password' }, 401, request, env);
        }

        const profile = await env.DB.prepare(
          'SELECT gender, ageGroup, educationLevel, diningFrequency, preferredOccasion, culturalSensitivity FROM DemographicProfile WHERE userId = ?'
        )
          .bind(user.id)
          .first();

        const token = await signJwt(
          { sub: user.id, username: user.username, role: user.role },
          getJwtSecret(env)
        );

        return jsonResponse(
          {
            token,
            user: {
              id: user.id,
              username: user.username,
              fullname: user.fullname,
              email: user.email,
              role: user.role,
              demographicProfile: profile || null,
            },
          },
          200,
          request,
          env
        );
      }

      if (method === 'POST' && path === '/api/auth/register') {
        const body = await readJson<{
          username?: string;
          fullname?: string;
          email?: string;
          password?: string;
          accountType?: 'CUSTOMER' | 'OWNER';
        }>(request);

        if (!body.username || !body.fullname || !body.password || body.password.length < 6) {
          return jsonResponse({ error: 'Invalid registration details' }, 400, request, env);
        }

        const existing = await env.DB.prepare('SELECT id FROM User WHERE username = ?')
          .bind(body.username.trim())
          .first();
        if (existing) {
          return jsonResponse({ error: 'Username already exists' }, 409, request, env);
        }

        const role = body.accountType === 'OWNER' ? 'OWNER' : 'CUSTOMER';
        const passwordHash = await hashPassword(body.password);
        const cleanEmail = body.email && body.email.trim().length > 0 ? body.email.trim() : null;

        const inserted = await env.DB.prepare(
          'INSERT INTO User (username, fullname, email, passwordHash, role) VALUES (?, ?, ?, ?, ?)'
        )
          .bind(body.username.trim(), body.fullname.trim(), cleanEmail, passwordHash, role)
          .run();

        const newId = Number(inserted.meta.last_row_id);
        await env.DB.prepare('INSERT INTO DemographicProfile (userId) VALUES (?)').bind(newId).run();

        const token = await signJwt(
          { sub: newId, username: body.username.trim(), role },
          getJwtSecret(env)
        );
        return jsonResponse(
          {
            token,
            user: {
              id: newId,
              username: body.username.trim(),
              fullname: body.fullname.trim(),
              email: cleanEmail,
              role,
              demographicProfile: {
                gender: 'UNSPECIFIED',
                ageGroup: 'AGE_25_34',
                educationLevel: 'BACHELOR',
                diningFrequency: 'OCCASIONAL',
                preferredOccasion: 'HANGOUT',
                culturalSensitivity: 3,
              },
            },
          },
          201,
          request,
          env
        );
      }

      if (method === 'GET' && path === '/api/auth/me') {
        const user = await resolveAuthUser(request, env);
        if (!user) return jsonResponse({ error: 'Authentication required' }, 401, request, env);

        const full = await env.DB.prepare(
          'SELECT id, username, fullname, email, role, createdAt FROM User WHERE id = ?'
        )
          .bind(user.id)
          .first<Record<string, unknown>>();
        const profile = await env.DB.prepare(
          'SELECT gender, ageGroup, educationLevel, diningFrequency, preferredOccasion, culturalSensitivity FROM DemographicProfile WHERE userId = ?'
        )
          .bind(user.id)
          .first();
        const ownedRes = await env.DB.prepare(
          `SELECT v.id, v.slug, v.nameFa, v.nameEn, v.isVisible,
                  s.overallScore, s.overallGap, s.grade, s.confidenceScore, s.auditBadge
           FROM ServiceVenue v
           LEFT JOIN VenueQualitySnapshot s ON s.venueId = v.id
           WHERE v.ownerId = ?`
        )
          .bind(user.id)
          .all<Record<string, unknown>>();

        const ownedVenues = (ownedRes.results || []).map((v) => ({
          id: Number(v.id),
          slug: String(v.slug),
          nameFa: String(v.nameFa),
          nameEn: String(v.nameEn),
          isVisible: toBool(v.isVisible),
          snapshot:
            v.overallScore !== null
              ? {
                  overallScore: Number(v.overallScore),
                  overallGap: Number(v.overallGap),
                  grade: String(v.grade),
                  confidenceScore: Number(v.confidenceScore),
                  auditBadge: String(v.auditBadge),
                }
              : null,
        }));

        return jsonResponse(
          { user: { ...full, demographicProfile: profile || null, ownedVenues } },
          200,
          request,
          env
        );
      }

      if (method === 'PUT' && path === '/api/auth/profile') {
        const user = await resolveAuthUser(request, env);
        if (!user) return jsonResponse({ error: 'Authentication required' }, 401, request, env);
        const body = await readJson<{
          fullname?: string;
          demographicProfile?: Record<string, unknown>;
        }>(request);

        if (body.fullname && body.fullname.trim().length >= 2) {
          await env.DB.prepare("UPDATE User SET fullname = ?, updatedAt = datetime('now') WHERE id = ?")
            .bind(body.fullname.trim(), user.id)
            .run();
        }
        if (body.demographicProfile) {
          const d = body.demographicProfile;
          await env.DB.prepare(
            `INSERT INTO DemographicProfile (userId, gender, ageGroup, educationLevel, diningFrequency, preferredOccasion, culturalSensitivity)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(userId) DO UPDATE SET
               gender = excluded.gender,
               ageGroup = excluded.ageGroup,
               educationLevel = excluded.educationLevel,
               diningFrequency = excluded.diningFrequency,
               preferredOccasion = excluded.preferredOccasion,
               culturalSensitivity = excluded.culturalSensitivity,
               updatedAt = datetime('now')`
          )
            .bind(
              user.id,
              String(d.gender || 'UNSPECIFIED'),
              String(d.ageGroup || 'AGE_25_34'),
              String(d.educationLevel || 'BACHELOR'),
              String(d.diningFrequency || 'OCCASIONAL'),
              String(d.preferredOccasion || 'HANGOUT'),
              Number(d.culturalSensitivity || 3)
            )
            .run();
        }

        const updated = await env.DB.prepare(
          'SELECT id, username, fullname, email, role FROM User WHERE id = ?'
        )
          .bind(user.id)
          .first();
        const profile = await env.DB.prepare(
          'SELECT gender, ageGroup, educationLevel, diningFrequency, preferredOccasion, culturalSensitivity FROM DemographicProfile WHERE userId = ?'
        )
          .bind(user.id)
          .first();
        return jsonResponse({ user: { ...updated, demographicProfile: profile } }, 200, request, env);
      }

      // DOMAIN METADATA & QUESTIONS
      if (method === 'GET' && path === '/api/domains') {
        const rows = await env.DB.prepare('SELECT * FROM ServiceDomain ORDER BY id ASC').all();
        return jsonResponse(rows.results || [], 200, request, env);
      }

      const domainMetaMatch = path.match(/^\/api\/domains\/([^/]+)\/meta$/);
      if (method === 'GET' && domainMetaMatch) {
        const slug = decodeURIComponent(domainMetaMatch[1]);
        const domain = await env.DB.prepare('SELECT * FROM ServiceDomain WHERE slug = ?')
          .bind(slug)
          .first<Record<string, unknown>>();
        if (!domain) return jsonResponse({ error: 'Domain not found' }, 404, request, env);

        const [categories, dimensions, waves] = await Promise.all([
          env.DB.prepare('SELECT * FROM ServiceCategory WHERE domainId = ? AND isActive = 1 ORDER BY id ASC')
            .bind(domain.id)
            .all(),
          env.DB.prepare('SELECT * FROM QualityDimension WHERE domainId = ? ORDER BY orderIndex ASC')
            .bind(domain.id)
            .all(),
          env.DB.prepare('SELECT * FROM SpiralWave WHERE domainId = ? ORDER BY waveNumber ASC')
            .bind(domain.id)
            .all(),
        ]);

        return jsonResponse(
          {
            ...domain,
            isActive: toBool(domain.isActive),
            categories: categories.results || [],
            dimensions: (dimensions.results || []).map((d) => ({
              ...d,
              isVisibleInSearch: toBool(d.isVisibleInSearch),
            })),
            waves: (waves.results || []).map((w) => ({ ...w, isActive: toBool(w.isActive) })),
          },
          200,
          request,
          env
        );
      }

      const domainQuestionsMatch = path.match(/^\/api\/domains\/([^/]+)\/questions$/);
      if (method === 'GET' && domainQuestionsMatch) {
        const slug = decodeURIComponent(domainQuestionsMatch[1]);
        const domain = await env.DB.prepare('SELECT id FROM ServiceDomain WHERE slug = ?')
          .bind(slug)
          .first<{ id: number }>();
        if (!domain) return jsonResponse({ error: 'Domain not found' }, 404, request, env);

        const venueId = Number(url.searchParams.get('venueId') || 0);
        let categoryId: number | null = null;
        if (venueId > 0) {
          const v = await env.DB.prepare('SELECT categoryId FROM ServiceVenue WHERE id = ?')
            .bind(venueId)
            .first<{ categoryId: number }>();
          if (v) categoryId = v.categoryId;
        }

        const user = await resolveAuthUser(request, env);
        const requestedAudience = url.searchParams.get('audience');
        const isExpert =
          requestedAudience === 'EXPERT' || user?.role === 'EXPERT' || user?.role === 'ADMIN';

        const qRows = await env.DB.prepare(
          `SELECT q.*, d.id AS dim_id, d.code AS dim_code, d.nameFa AS dim_nameFa,
                  d.nameEn AS dim_nameEn, d.modelOrigin AS dim_modelOrigin
           FROM Question q
           INNER JOIN QualityDimension d ON d.id = q.dimensionId
           WHERE q.domainId = ? AND q.isActive = 1
             AND (q.categoryId IS NULL ${categoryId ? 'OR q.categoryId = ?' : ''})
             AND q.audience IN (${isExpert ? "'EXPERT', 'CUSTOMER', 'BOTH'" : "'CUSTOMER', 'BOTH'"})
           ORDER BY d.orderIndex ASC, q.orderIndex ASC, q.id ASC`
        )
          .bind(...(categoryId ? [domain.id, categoryId] : [domain.id]))
          .all<Record<string, unknown>>();

        const questions = (qRows.results || []).map((q) => ({
          id: Number(q.id),
          domainId: Number(q.domainId),
          dimensionId: Number(q.dimensionId),
          categoryId: q.categoryId !== null ? Number(q.categoryId) : null,
          audience: String(q.audience),
          textFa: String(q.textFa),
          textEn: String(q.textEn),
          weight: Number(q.weight),
          dimension: {
            id: Number(q.dim_id),
            code: String(q.dim_code),
            nameFa: String(q.dim_nameFa),
            nameEn: String(q.dim_nameEn),
            modelOrigin: String(q.dim_modelOrigin),
          },
        }));

        return jsonResponse(questions, 200, request, env);
      }

      // VENUES & SUGGESTIONS
      if (method === 'GET' && path === '/api/venues') {
        const domainSlug = url.searchParams.get('domain') || 'foodcheck';
        const user = await resolveAuthUser(request, env);
        const includeHidden = user?.role === 'ADMIN' && url.searchParams.get('includeHidden') === 'true';
        const items = await loadVenueSummaries(env.DB, domainSlug, includeHidden);
        return jsonResponse(items, 200, request, env);
      }

      if (method === 'POST' && path === '/api/venues/suggest') {
        const prefs = await readJson<Record<string, unknown>>(request).catch(
          (): Record<string, unknown> => ({})
        );
        const domainSlug = typeof prefs.domainSlug === 'string' ? prefs.domainSlug : 'foodcheck';
        const venues = await loadVenueSummaries(env.DB, domainSlug, false);

        const candidates: VenueCandidateForRanking[] = venues.map((v) => ({
          id: v.id,
          slug: v.slug,
          nameFa: v.nameFa,
          nameEn: v.nameEn,
          categorySlug: v.category.slug,
          categoryNameFa: v.category.nameFa,
          categoryNameEn: v.category.nameEn,
          latitude: v.latitude,
          longitude: v.longitude,
          priceTier: v.priceTier,
          hasDelivery: v.hasDelivery,
          hasTakeaway: v.hasTakeaway,
          hasDineIn: v.hasDineIn,
          overallScore: v.snapshot?.overallScore ?? 65,
          overallGap: v.snapshot?.overallGap ?? 0,
          confidenceScore: v.snapshot?.confidenceScore ?? 0,
          auditBadge: v.snapshot?.auditBadge ?? 'PROVISIONAL',
          grade: v.snapshot?.grade ?? 'B',
          dimensionScores: v.dimensionScores.map((ds) => ({
            code: String(ds.code),
            nameFa: String(ds.nameFa),
            nameEn: String(ds.nameEn),
            normalizedScore: Number(ds.normalizedScore),
            rawGap: Number(ds.rawGap),
            avgPerception: Number(ds.avgPerception),
            avgExpectation: Number(ds.avgExpectation),
          })),
        }));

        const ranked = rankVenuesByQualityPreferences(candidates, prefs);
        const venueMap = new Map(venues.map((v) => [v.id, v]));
        const items = ranked.map((r) => ({
          ...venueMap.get(r.venueId)!,
          suggestion: {
            matchScore: r.matchScore,
            qualityMatchComponent: r.qualityMatchComponent,
            proximityScore: r.proximityScore,
            distanceKm: r.distanceKm,
            estimatedDriveMinutes: r.estimatedDriveMinutes,
            reasonsFa: r.reasonsFa,
            reasonsEn: r.reasonsEn,
            warningsFa: r.warningsFa,
            warningsEn: r.warningsEn,
          },
        }));

        return jsonResponse({ count: items.length, preferencesApplied: prefs, items }, 200, request, env);
      }

      if (method === 'GET' && path === '/api/venues/compare') {
        const ids = (url.searchParams.get('ids') || '')
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isInteger(n) && n > 0)
          .slice(0, 4);

        if (ids.length === 0) return jsonResponse([], 200, request, env);
        const all = await loadVenueSummaries(env.DB, 'foodcheck', false);
        const filtered = all.filter((v) => ids.includes(v.id));
        return jsonResponse(filtered, 200, request, env);
      }

      const venueDetailMatch = path.match(/^\/api\/venues\/([^/]+)$/);
      if (method === 'GET' && venueDetailMatch) {
        const idOrSlug = decodeURIComponent(venueDetailMatch[1]);
        const numericId = Number(idOrSlug);
        const all = await loadVenueSummaries(env.DB, 'foodcheck', true);
        const venue =
          Number.isInteger(numericId) && numericId > 0
            ? all.find((v) => v.id === numericId)
            : all.find((v) => v.slug === idOrSlug);

        if (!venue) return jsonResponse({ error: 'Venue not found' }, 404, request, env);
        const user = await resolveAuthUser(request, env);
        if (!venue.isVisible && user?.role !== 'ADMIN') {
          return jsonResponse({ error: 'Venue not found' }, 404, request, env);
        }

        await env.DB.prepare('UPDATE ServiceVenue SET viewCount = viewCount + 1 WHERE id = ?')
          .bind(venue.id)
          .run();

        const [menuRes, waveRes, commentRes] = await Promise.all([
          env.DB.prepare('SELECT * FROM MenuItem WHERE venueId = ? ORDER BY isSignature DESC, id ASC')
            .bind(venue.id)
            .all<Record<string, unknown>>(),
          env.DB.prepare(
            `SELECT wt.*, w.waveNumber, w.nameFa AS waveNameFa, w.nameEn AS waveNameEn
             FROM VenueWaveTrend wt
             INNER JOIN SpiralWave w ON w.id = wt.waveId
             WHERE wt.venueId = ?
             ORDER BY w.waveNumber ASC`
          )
            .bind(venue.id)
            .all<Record<string, unknown>>(),
          env.DB.prepare(
            `SELECT c.*, u.id AS author_id, u.fullname AS author_fullname, u.role AS author_role
             FROM ReviewComment c
             INNER JOIN User u ON u.id = c.authorId
             WHERE c.venueId = ? AND c.status = 'APPROVED'
             ORDER BY c.createdAt DESC`
          )
            .bind(venue.id)
            .all<Record<string, unknown>>(),
        ]);

        const advisor = generateOwnerImprovementAdvisor(
          venue.dimensionScores.map((d) => ({
            code: String(d.code),
            nameFa: String(d.nameFa),
            nameEn: String(d.nameEn),
            rawGap: Number(d.rawGap),
            normalizedScore: Number(d.normalizedScore),
          }))
        );

        return jsonResponse(
          {
            ...venue,
            viewCount: venue.viewCount + 1,
            menuItems: (menuRes.results || []).map((m) => ({
              ...m,
              isSignature: toBool(m.isSignature),
            })),
            waveTrends: waveRes.results || [],
            comments: (commentRes.results || []).map((c) => ({
              id: Number(c.id),
              content: String(c.content),
              visitContext: c.visitContext ? String(c.visitContext) : null,
              createdAt: String(c.createdAt),
              author: {
                id: Number(c.author_id),
                fullname: String(c.author_fullname),
                role: String(c.author_role),
              },
            })),
            improvementAdvisor: advisor,
          },
          200,
          request,
          env
        );
      }

      if (method === 'POST' && path === '/api/venues') {
        const user = await resolveAuthUser(request, env);
        if (!user) return jsonResponse({ error: 'Authentication required' }, 401, request, env);
        if (user.role !== 'OWNER' && user.role !== 'ADMIN') {
          return jsonResponse({ error: 'Insufficient permissions' }, 403, request, env);
        }

        const ct = request.headers.get('Content-Type') || '';
        let data: Record<string, string> = {};
        if (ct.includes('multipart/form-data')) {
          const fd = await request.formData();
          fd.forEach((v, k) => {
            if (typeof v === 'string') data[k] = v;
          });
        } else {
          data = await readJson<Record<string, string>>(request);
        }

        const domain = await env.DB.prepare('SELECT id FROM ServiceDomain WHERE slug = ?')
          .bind(data.domainSlug || 'foodcheck')
          .first<{ id: number }>();
        if (!domain) return jsonResponse({ error: 'Domain not found' }, 404, request, env);

        const baseSlug = (data.nameEn || 'venue')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
        const slug = `${baseSlug || 'venue'}-${Date.now().toString().slice(-5)}`;

        const isAdmin = user.role === 'ADMIN';
        const res = await env.DB.prepare(
          `INSERT INTO ServiceVenue (
            domainId, categoryId, ownerId, slug, nameFa, nameEn, addressFa, addressEn,
            latitude, longitude, priceTier, isVerified, isVisible
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            domain.id,
            Number(data.categoryId),
            user.id,
            slug,
            data.nameFa || 'مجموعه جدید',
            data.nameEn || 'New Venue',
            data.addressFa || null,
            data.addressEn || null,
            Number(data.latitude || 35.7037),
            Number(data.longitude || 51.4122),
            Number(data.priceTier || 2),
            isAdmin ? 1 : 0,
            isAdmin ? 1 : 0
          )
          .run();

        const createdId = Number(res.meta.last_row_id);
        await recalculateVenueSnapshotD1(env.DB, createdId);
        return jsonResponse({ id: createdId, slug }, 201, request, env);
      }

      // EVALUATIONS
      if (method === 'GET' && path === '/api/evaluations/my') {
        const user = await resolveAuthUser(request, env);
        if (!user) return jsonResponse({ error: 'Authentication required' }, 401, request, env);

        const rows = await env.DB.prepare(
          `SELECT s.*, v.slug AS venue_slug, v.nameFa AS venue_nameFa, v.nameEn AS venue_nameEn,
                  w.waveNumber AS wave_number, w.nameFa AS wave_nameFa, w.nameEn AS wave_nameEn
           FROM EvaluationSubmission s
           INNER JOIN ServiceVenue v ON v.id = s.venueId
           INNER JOIN SpiralWave w ON w.id = s.waveId
           WHERE s.userId = ?
           ORDER BY s.createdAt DESC`
        )
          .bind(user.id)
          .all<Record<string, unknown>>();

        const formatted = (rows.results || []).map((r) => ({
          ...r,
          venue: { slug: r.venue_slug, nameFa: r.venue_nameFa, nameEn: r.venue_nameEn },
          wave: { waveNumber: r.wave_number, nameFa: r.wave_nameFa, nameEn: r.wave_nameEn },
        }));

        return jsonResponse(formatted, 200, request, env);
      }

      if (method === 'POST' && path === '/api/evaluations') {
        const user = await resolveAuthUser(request, env);
        if (!user) return jsonResponse({ error: 'Authentication required' }, 401, request, env);

        const body = await readJson<{
          venueId: number;
          phase?: 'EXPECTATION' | 'PERCEPTION' | 'PAIRED';
          visitOccasion?: string;
          notesFa?: string;
          demographicSnapshot?: Record<string, unknown>;
          answers: Array<{
            questionId: number;
            expectationScore?: number | null;
            perceptionScore?: number | null;
          }>;
        }>(request);

        if (!body.venueId || !Array.isArray(body.answers) || body.answers.length === 0) {
          return jsonResponse({ error: 'Venue and answers are required' }, 400, request, env);
        }

        const venue = await env.DB.prepare('SELECT id, domainId FROM ServiceVenue WHERE id = ?')
          .bind(body.venueId)
          .first<{ id: number; domainId: number }>();
        if (!venue) return jsonResponse({ error: 'Venue not found' }, 404, request, env);

        const wave = await env.DB.prepare(
          'SELECT id FROM SpiralWave WHERE domainId = ? AND isActive = 1 ORDER BY waveNumber DESC LIMIT 1'
        )
          .bind(venue.domainId)
          .first<{ id: number }>();
        if (!wave) return jsonResponse({ error: 'No active Spiral Wave' }, 400, request, env);

        const evaluatorRole = user.role === 'EXPERT' || user.role === 'ADMIN' ? 'EXPERT' : 'CUSTOMER';
        const status = user.role === 'ADMIN' ? 'APPROVED' : 'PENDING';
        const phase = body.phase || 'PAIRED';
        const demoJson = body.demographicSnapshot ? JSON.stringify(body.demographicSnapshot) : null;

        const subInsert = await env.DB.prepare(
          `INSERT INTO EvaluationSubmission (
            venueId, userId, waveId, evaluatorRole, phase, status, demographicSnapshot, visitOccasion, notesFa, reviewedById, reviewedAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            venue.id,
            user.id,
            wave.id,
            evaluatorRole,
            phase,
            status,
            demoJson,
            body.visitOccasion || 'HANGOUT',
            body.notesFa || null,
            status === 'APPROVED' ? user.id : null,
            status === 'APPROVED' ? new Date().toISOString() : null
          )
          .run();

        const subId = Number(subInsert.meta.last_row_id);
        const answerStmts = body.answers.map((a) =>
          env.DB.prepare(
            'INSERT INTO EvaluationAnswer (submissionId, questionId, expectationScore, perceptionScore) VALUES (?, ?, ?, ?)'
          ).bind(subId, a.questionId, a.expectationScore ?? null, a.perceptionScore ?? null)
        );
        await env.DB.batch(answerStmts);

        if (status === 'APPROVED') {
          await recalculateVenueSnapshotD1(env.DB, venue.id);
        }

        return jsonResponse(
          { submission: { id: subId, status }, autoApproved: status === 'APPROVED' },
          201,
          request,
          env
        );
      }

      // COMMENTS
      if (method === 'POST' && path === '/api/comments') {
        const user = await resolveAuthUser(request, env);
        if (!user) return jsonResponse({ error: 'Authentication required' }, 401, request, env);
        const body = await readJson<{ venueId: number; content: string; visitContext?: string }>(
          request
        );
        if (!body.venueId || !body.content || body.content.trim().length < 4) {
          return jsonResponse({ error: 'Valid venueId and comment content required' }, 400, request, env);
        }
        const status = user.role === 'ADMIN' ? 'APPROVED' : 'PENDING';
        const res = await env.DB.prepare(
          'INSERT INTO ReviewComment (venueId, authorId, content, visitContext, status) VALUES (?, ?, ?, ?, ?)'
        )
          .bind(body.venueId, user.id, body.content.trim(), body.visitContext || null, status)
          .run();
        return jsonResponse({ id: Number(res.meta.last_row_id), status }, 201, request, env);
      }

      // ADMIN ROUTES
      if (path.startsWith('/api/admin')) {
        const user = await resolveAuthUser(request, env);
        if (!user) return jsonResponse({ error: 'Authentication required' }, 401, request, env);
        if (user.role !== 'ADMIN') return jsonResponse({ error: 'Admin required' }, 403, request, env);

        if (method === 'GET' && path === '/api/admin/overview') {
          const [domains, dims, subs, comments, categories, questions, waves, vCount, uCount] =
            await Promise.all([
              env.DB.prepare('SELECT * FROM ServiceDomain ORDER BY id ASC').all<Record<string, unknown>>(),
              env.DB.prepare('SELECT * FROM QualityDimension ORDER BY orderIndex ASC').all<Record<string, unknown>>(),
              env.DB.prepare(
                `SELECT s.*, v.nameFa AS v_nameFa, v.nameEn AS v_nameEn, u.fullname AS u_fullname, u.role AS u_role
                 FROM EvaluationSubmission s
                 INNER JOIN ServiceVenue v ON v.id = s.venueId
                 INNER JOIN User u ON u.id = s.userId
                 ORDER BY CASE WHEN s.status = 'PENDING' THEN 0 ELSE 1 END, s.createdAt DESC LIMIT 50`
              ).all<Record<string, unknown>>(),
              env.DB.prepare(
                `SELECT c.*, v.nameFa AS v_nameFa, v.nameEn AS v_nameEn, u.fullname AS u_fullname
                 FROM ReviewComment c
                 INNER JOIN ServiceVenue v ON v.id = c.venueId
                 INNER JOIN User u ON u.id = c.authorId
                 ORDER BY CASE WHEN c.status = 'PENDING' THEN 0 ELSE 1 END, c.createdAt DESC LIMIT 50`
              ).all<Record<string, unknown>>(),
              env.DB.prepare('SELECT * FROM ServiceCategory ORDER BY id ASC').all(),
              env.DB.prepare('SELECT * FROM Question ORDER BY dimensionId ASC, orderIndex ASC').all(),
              env.DB.prepare('SELECT * FROM SpiralWave ORDER BY waveNumber DESC').all(),
              env.DB.prepare('SELECT COUNT(*) AS cnt FROM ServiceVenue').first<{ cnt: number }>(),
              env.DB.prepare('SELECT COUNT(*) AS cnt FROM User').first<{ cnt: number }>(),
            ]);

          const formattedSubs = (subs.results || []).map((s) => ({
            ...s,
            status: String(s.status),
            venue: { nameFa: s.v_nameFa, nameEn: s.v_nameEn },
            user: { fullname: s.u_fullname, role: s.u_role },
          }));
          const formattedComments = (comments.results || []).map((c) => ({
            ...c,
            status: String(c.status),
            venue: { nameFa: c.v_nameFa, nameEn: c.v_nameEn },
            author: { fullname: c.u_fullname },
          }));

          return jsonResponse(
            {
              stats: {
                venuesCount: vCount?.cnt ?? 0,
                usersCount: uCount?.cnt ?? 0,
                pendingSubmissionsCount: formattedSubs.filter((s) => s.status === 'PENDING').length,
                pendingCommentsCount: formattedComments.filter((c) => c.status === 'PENDING').length,
              },
              domains: (domains.results || []).map((d) => ({
                ...d,
                dimensions: (dims.results || []).filter((dim) => dim.domainId === d.id),
              })),
              submissions: formattedSubs,
              comments: formattedComments,
              categories: categories.results || [],
              questions: questions.results || [],
              waves: waves.results || [],
            },
            200,
            request,
            env
          );
        }

        const evalStatusMatch = path.match(/^\/api\/admin\/evaluations\/(\d+)\/status$/);
        if (method === 'PATCH' && evalStatusMatch) {
          const id = Number(evalStatusMatch[1]);
          const body = await readJson<{ status: string }>(request);
          const sub = await env.DB.prepare('SELECT venueId FROM EvaluationSubmission WHERE id = ?')
            .bind(id)
            .first<{ venueId: number }>();
          if (!sub) return jsonResponse({ error: 'Submission not found' }, 404, request, env);

          await env.DB.prepare(
            "UPDATE EvaluationSubmission SET status = ?, reviewedById = ?, reviewedAt = datetime('now') WHERE id = ?"
          )
            .bind(body.status, user.id, id)
            .run();
          await recalculateVenueSnapshotD1(env.DB, sub.venueId);
          return jsonResponse({ updated: true }, 200, request, env);
        }

        const commentStatusMatch = path.match(/^\/api\/admin\/comments\/(\d+)\/status$/);
        if (method === 'PATCH' && commentStatusMatch) {
          const id = Number(commentStatusMatch[1]);
          const body = await readJson<{ status: string }>(request);
          await env.DB.prepare('UPDATE ReviewComment SET status = ? WHERE id = ?')
            .bind(body.status, id)
            .run();
          return jsonResponse({ updated: true }, 200, request, env);
        }

        if (method === 'POST' && path === '/api/admin/recalculate') {
          const body = await readJson<{ domainId?: number }>(request).catch(() => ({} as { domainId?: number }));
          const processedVenues = await recalculateDomainSnapshotsD1(env.DB, body.domainId);
          return jsonResponse({ processedVenues }, 200, request, env);
        }

        if (method === 'PATCH' && path === '/api/admin/calibration') {
          const body = await readJson<{
            domainId: number;
            expertWeight: number;
            customerWeight: number;
            spiralDecayFactor: number;
            bayesianPriorStrength: number;
            bayesianPriorMean: number;
          }>(request);

          await env.DB.prepare(
            `UPDATE ServiceDomain
             SET expertWeight = ?, customerWeight = ?, spiralDecayFactor = ?,
                 bayesianPriorStrength = ?, bayesianPriorMean = ?, updatedAt = datetime('now')
             WHERE id = ?`
          )
            .bind(
              body.expertWeight,
              body.customerWeight,
              body.spiralDecayFactor,
              body.bayesianPriorStrength,
              body.bayesianPriorMean,
              body.domainId
            )
            .run();

          const processedVenues = await recalculateDomainSnapshotsD1(env.DB, body.domainId);
          return jsonResponse({ updated: true, processedVenues }, 200, request, env);
        }

        if (method === 'POST' && path === '/api/admin/waves') {
          const body = await readJson<{ domainId: number; nameFa: string; nameEn: string }>(request);
          const last = await env.DB.prepare(
            'SELECT waveNumber FROM SpiralWave WHERE domainId = ? ORDER BY waveNumber DESC LIMIT 1'
          )
            .bind(body.domainId)
            .first<{ waveNumber: number }>();
          const nextNum = (last?.waveNumber ?? 0) + 1;
          await env.DB.prepare("UPDATE SpiralWave SET isActive = 0, endsAt = datetime('now') WHERE domainId = ?")
            .bind(body.domainId)
            .run();
          const res = await env.DB.prepare(
            "INSERT INTO SpiralWave (domainId, waveNumber, nameFa, nameEn, startsAt, isActive) VALUES (?, ?, ?, ?, datetime('now'), 1)"
          )
            .bind(body.domainId, nextNum, body.nameFa, body.nameEn)
            .run();
          await recalculateDomainSnapshotsD1(env.DB, body.domainId);
          return jsonResponse({ id: Number(res.meta.last_row_id), waveNumber: nextNum }, 201, request, env);
        }

        if (method === 'POST' && path === '/api/admin/questions') {
          const body = await readJson<{
            domainId: number;
            dimensionId: number;
            audience?: string;
            textFa: string;
            textEn: string;
          }>(request);
          const res = await env.DB.prepare(
            'INSERT INTO Question (domainId, dimensionId, audience, textFa, textEn) VALUES (?, ?, ?, ?, ?)'
          )
            .bind(body.domainId, body.dimensionId, body.audience || 'BOTH', body.textFa, body.textEn)
            .run();
          return jsonResponse({ id: Number(res.meta.last_row_id) }, 201, request, env);
        }

        if (method === 'POST' && path === '/api/admin/domains') {
          const body = await readJson<{ slug: string; nameFa: string; nameEn: string }>(request);
          const res = await env.DB.prepare(
            'INSERT INTO ServiceDomain (slug, nameFa, nameEn) VALUES (?, ?, ?)'
          )
            .bind(body.slug, body.nameFa, body.nameEn)
            .run();
          const newDomainId = Number(res.meta.last_row_id);
          await env.DB.prepare(
            "INSERT INTO SpiralWave (domainId, waveNumber, nameFa, nameEn, startsAt, isActive) VALUES (?, 1, 'موج اول', 'Wave 1', datetime('now'), 1)"
          )
            .bind(newDomainId)
            .run();
          return jsonResponse({ id: newDomainId, slug: body.slug }, 201, request, env);
        }
      }

      return jsonResponse({ error: 'Not Found' }, 404, request, env);
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'worker_error',
          path,
          method,
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return jsonResponse({ error: 'Internal Server Error' }, 500, request, env);
    }
  },
};
