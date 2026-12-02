import type { QuestionItem, ServiceDomainMeta, User, VenueDetail, VenueSummary } from '../types';

function resolveApiBase(): string {
  const configured = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');
  if (configured) return `${configured}/api`;
  if (typeof window !== 'undefined' && window.location.hostname === 'aliaslany.github.io') {
    return 'https://restaurantq.startstar.ir/api';
  }
  return '/api';
}

export const API_BASE = resolveApiBase();

export function resolveImageUrl(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  const clean = imageUrl.replace(/^\/+/, '');
  return `./${clean}`;
}

export function getStoredToken(): string | null {
  return localStorage.getItem('foodcheck_token');
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem('foodcheck_token', token);
  } else {
    localStorage.removeItem('foodcheck_token');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const payload = await res.json();
      message = payload.error || payload.message || message;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  register: (payload: {
    username: string;
    fullname: string;
    email?: string;
    password: string;
    accountType?: 'CUSTOMER' | 'OWNER';
  }) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: User }>('/auth/me'),

  updateProfile: (payload: Record<string, unknown>) =>
    request<{ user: User }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getDomains: () => request<Array<ServiceDomainMeta & { _count: Record<string, number> }>>('/domains'),

  getDomainMeta: (slug = 'foodcheck') => request<ServiceDomainMeta>(`/domains/${slug}/meta`),

  getDomainQuestions: (slug = 'foodcheck', venueId?: number, audience?: 'EXPERT' | 'CUSTOMER') => {
    const params = new URLSearchParams();
    if (venueId) params.set('venueId', String(venueId));
    if (audience) params.set('audience', audience);
    const qs = params.toString();
    return request<QuestionItem[]>(`/domains/${slug}/questions${qs ? `?${qs}` : ''}`);
  },

  getVenues: (includeHidden = false) =>
    request<VenueSummary[]>(`/venues${includeHidden ? '?includeHidden=true' : ''}`),

  suggestVenues: (prefs: Record<string, unknown>) =>
    request<{ count: number; items: VenueSummary[] }>('/venues/suggest', {
      method: 'POST',
      body: JSON.stringify(prefs),
    }),

  compareVenues: (ids: number[]) =>
    request<VenueDetail[]>(`/venues/compare?ids=${ids.join(',')}`),

  getVenueDetail: (idOrSlug: string | number) => request<VenueDetail>(`/venues/${idOrSlug}`),

  createVenue: (formData: FormData) =>
    request<VenueSummary>('/venues', {
      method: 'POST',
      body: formData,
    }),

  updateVenue: (id: number, payload: Record<string, unknown>) =>
    request<VenueSummary>(`/venues/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  checkEvaluation: (venueId: number) =>
    request<{ hasExpectation: boolean; hasPerception: boolean; submission: unknown }>(
      `/evaluations/check/${venueId}`
    ),

  myEvaluations: () => request<Array<Record<string, unknown>>>('/evaluations/my'),

  submitEvaluation: (payload: Record<string, unknown>) =>
    request<{ submission: Record<string, unknown>; autoApproved: boolean }>('/evaluations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createComment: (payload: { venueId: number; content: string; visitContext?: string }) =>
    request<Record<string, unknown>>('/comments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminOverview: () => request<Record<string, unknown>>('/admin/overview'),

  adminSetEvaluationStatus: (id: number, status: 'APPROVED' | 'REJECTED' | 'PENDING') =>
    request<Record<string, unknown>>(`/admin/evaluations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  adminSetCommentStatus: (id: number, status: 'APPROVED' | 'REJECTED' | 'PENDING') =>
    request<Record<string, unknown>>(`/admin/comments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  adminCalibrate: (payload: Record<string, unknown>) =>
    request<{ updated: boolean; processedVenues: number }>('/admin/calibration', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  adminRecalculate: (domainId?: number) =>
    request<{ processedVenues: number }>('/admin/recalculate', {
      method: 'POST',
      body: JSON.stringify({ domainId }),
    }),

  adminLaunchWave: (payload: { domainId: number; nameFa: string; nameEn: string }) =>
    request<Record<string, unknown>>('/admin/waves', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminCreateQuestion: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/admin/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminToggleQuestion: (id: number, isActive: boolean) =>
    request<Record<string, unknown>>(`/admin/questions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),

  adminCreateDomain: (payload: {
    slug: string;
    nameFa: string;
    nameEn: string;
    descriptionFa?: string;
    descriptionEn?: string;
  }) =>
    request<Record<string, unknown>>('/admin/domains', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
