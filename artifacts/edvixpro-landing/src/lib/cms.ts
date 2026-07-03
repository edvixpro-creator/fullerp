const API_BASE = "/api";

export interface CmsItem {
  id: string;
  type: string;
  title: string;
  slug: string;
  body: string;
  excerpt: string;
  status: string;
  author: string;
  tags: string;
  coverImageUrl: string | null;
  publishedAt: string | null;
  metaTitle: string;
  metaDescription: string;
  ogImageUrl: string;
  canonicalUrl: string;
  isFeatured: boolean;
  scheduledAt: string | null;
  sortOrder: number;
  viewCount: number;
  categoryId: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function listPublishedContent(type?: string): Promise<CmsItem[]> {
  try {
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    const res = await fetch(`${API_BASE}/public/cms/content?${params.toString()}`);
    if (!res.ok) return [];
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("application/json")) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function getPublishedContent(id: string): Promise<CmsItem | null> {
  try {
    const res = await fetch(`${API_BASE}/public/cms/content/${id}`);
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("application/json")) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export type CmsPageSettings = Record<string, unknown>;

let _cachedSettings: CmsPageSettings | null = null;
let _cacheTime = 0;
const CACHE_TTL = 60_000;

export async function getCmsPageSettings(): Promise<CmsPageSettings> {
  const now = Date.now();
  if (_cachedSettings && now - _cacheTime < CACHE_TTL) {
    return _cachedSettings;
  }
  try {
    const res = await fetch(`${API_BASE}/public/cms/page-settings`);
    if (!res.ok) return {};
    const data = await res.json();
    _cachedSettings = data;
    _cacheTime = now;
    return data;
  } catch {
    return {};
  }
}
