import type { Server } from 'http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';

let server: Server;
let baseUrl = '';

beforeAll(async () => {
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe('FoodCheck v2 REST API Integration', () => {
  it('returns health status and domain metadata', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    const health = await healthRes.json();
    expect(health.status).toBe('ok');

    const metaRes = await fetch(`${baseUrl}/api/domains/foodcheck/meta`);
    expect(metaRes.status).toBe(200);
    const meta = await metaRes.json();
    expect(meta.dimensions).toHaveLength(7);
    expect(meta.categories.length).toBeGreaterThanOrEqual(8);
    expect(meta.waves.length).toBeGreaterThanOrEqual(3);
  });

  it('suggests and ranks seeded venues using personalized weights', async () => {
    const res = await fetch(`${baseUrl}/api/venues/suggest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        domainSlug: 'foodcheck',
        userLat: 35.7037,
        userLng: 51.4122,
        dimensionWeights: { FOOD_QUALITY: 5, CULTURAL_FIT: 5 },
      }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.count).toBe(21);
    expect(data.items[0].suggestion.matchScore).toBeGreaterThan(0);
    expect(data.items[0].suggestion.reasonsEn.length).toBeGreaterThan(0);
  });

  it('serves venue dossier with Gap-5 diagnostics, wave trends, and advisor', async () => {
    const res = await fetch(`${baseUrl}/api/venues/v-cafe`);
    expect(res.status).toBe(200);
    const detail = await res.json();
    expect(detail.slug).toBe('v-cafe');
    expect(detail.dimensionScores).toHaveLength(7);
    expect(detail.waveTrends.length).toBeGreaterThanOrEqual(2);
    expect(detail.improvementAdvisor).toHaveLength(7);
  });

  it('enforces authentication and role-based access control', async () => {
    const unauth = await fetch(`${baseUrl}/api/admin/overview`);
    expect(unauth.status).toBe(401);

    const custLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'customer', password: 'Customer123!' }),
    });
    expect(custLogin.status).toBe(200);
    const custJson = await custLogin.json();

    const forbidden = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${custJson.token}` },
    });
    expect(forbidden.status).toBe(403);

    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Admin123!' }),
    });
    expect(adminLogin.status).toBe(200);
    const adminJson = await adminLogin.json();

    const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${adminJson.token}` },
    });
    expect(overviewRes.status).toBe(200);
    const overview = await overviewRes.json();
    expect(overview.stats.venuesCount).toBe(21);
  });
});
