import { isAdminEmail, isStaffRole, round2 } from './lemak.ts';

export const PROVIDER_SLUGS = ['adsense', 'monetag', 'adsterra', 'direct'];
export const PROVIDER_STATUSES = ['active', 'inactive', 'pending_approval'];
export const VERIFICATION_STATUSES = ['not_started', 'pending', 'verified', 'failed'];
export const CAMPAIGN_STATUSES = [
  'draft', 'pending_payment', 'pending_approval', 'active', 'paused', 'completed', 'rejected'
];
export const PLACEMENT_POSITIONS = [
  'landing', 'dashboard_top', 'dashboard_middle', 'dashboard_bottom',
  'airtime', 'data', 'electricity', 'cable', 'virtual_numbers',
  'marketplace_sponsored', 'news'
];

export function str(value, max = 200) {
  return String(value === undefined || value === null ? '' : value).trim().slice(0, max);
}

export function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function dateOnly(value = new Date()) {
  return value.toISOString().slice(0, 10);
}

export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return dateOnly(d);
}

export function daysBetween(start, end) {
  const a = new Date(`${start}T00:00:00Z`).getTime();
  const b = new Date(`${end}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

export function isHttpUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function randomRef(prefix = 'ADC') {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(36).padStart(2, '0'))
    .join('').toUpperCase().padEnd(6, 'X').slice(0, 6);
  return `${prefix}-${dateOnly().replace(/-/g, '')}-${rand}`;
}

export function isStaffUser(user, profile) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (isAdminEmail(user.email)) return true;
  return Boolean(profile && isStaffRole(profile.role));
}

export function publicCampaign(campaign) {
  return {
    id: campaign.id,
    campaignRef: campaign.campaignRef || '',
    headline: campaign.headline || '',
    description: campaign.description || '',
    imageUrl: campaign.imageUrl || '',
    destinationUrl: campaign.destinationUrl || '',
    advertiserName: campaign.advertiserName || '',
    placementKey: campaign.placementKey || ''
  };
}

export function publicPlacement(placement) {
  return {
    key: placement.key,
    name: placement.name,
    position: placement.position,
    dailyRate: num(placement.dailyRate),
    description: placement.description || ''
  };
}

const DEFAULT_PROVIDERS = [
  {
    name: 'Google AdSense', slug: 'adsense', type: 'network',
    status: 'inactive', websiteVerificationStatus: 'not_started', isDefault: true,
    notes: 'Primary website advertising network.'
  },
  {
    name: 'Monetag', slug: 'monetag', type: 'network',
    status: 'inactive', websiteVerificationStatus: 'not_started', isDefault: false, notes: ''
  },
  {
    name: 'Adsterra', slug: 'adsterra', type: 'network',
    status: 'inactive', websiteVerificationStatus: 'not_started', isDefault: false, notes: ''
  },
  {
    name: 'Direct advertisers', slug: 'direct', type: 'direct',
    status: 'active', websiteVerificationStatus: 'verified', isDefault: false,
    notes: 'Businesses that pay Lemak Connect directly.'
  }
];

const DEFAULT_PLACEMENTS = [
  { key: 'landing_banner', name: 'Landing page banner', position: 'landing', dailyRate: 10000, displayOrder: 1 },
  { key: 'dashboard_top', name: 'Dashboard top banner', position: 'dashboard_top', dailyRate: 7500, displayOrder: 2 },
  { key: 'dashboard_middle', name: 'Dashboard middle banner', position: 'dashboard_middle', dailyRate: 5000, displayOrder: 3 },
  { key: 'dashboard_bottom', name: 'Dashboard bottom banner', position: 'dashboard_bottom', dailyRate: 4000, displayOrder: 4 },
  { key: 'airtime_top', name: 'Airtime page banner', position: 'airtime', dailyRate: 3000, displayOrder: 5 },
  { key: 'data_top', name: 'Data page banner', position: 'data', dailyRate: 3000, displayOrder: 6 },
  { key: 'electricity_top', name: 'Electricity page banner', position: 'electricity', dailyRate: 2500, displayOrder: 7 },
  { key: 'cable_top', name: 'Cable TV page banner', position: 'cable', dailyRate: 2500, displayOrder: 8 },
  { key: 'virtual_numbers_top', name: 'Virtual numbers page banner', position: 'virtual_numbers', dailyRate: 3000, displayOrder: 9 },
  { key: 'marketplace_sponsored', name: 'Marketplace sponsored slot', position: 'marketplace_sponsored', dailyRate: 5000, displayOrder: 10 },
  { key: 'news_top', name: 'News & updates banner', position: 'news', dailyRate: 3000, displayOrder: 11 }
];

export async function ensureSettings(service) {
  const rows = await service.entities.AdSettings.filter({}, '-created_date', 1);
  if (rows && rows[0]) return rows[0];
  return service.entities.AdSettings.create({
    defaultProviderSlug: 'adsense',
    networksEnabled: false,
    allowDirectAds: true,
    impressionDedupMinutes: 30,
    contactEmail: 'lemakcompany26@gmail.com',
    contactPhone: '09022143559',
    adsTxtPublisherId: '',
    rateNote: 'All campaign prices are in Nigerian Naira (NGN) and confirmed by the Lemak Connect team.'
  });
}

export async function ensureBootstrap(service) {
  const providers = await service.entities.AdProvider.filter({}, '-created_date', 50);
  if (!providers || providers.length === 0) {
    await service.entities.AdProvider.bulkCreate(DEFAULT_PROVIDERS).catch(() => null);
  }
  const placements = await service.entities.AdPlacement.filter({}, '-created_date', 100);
  if (!placements || placements.length === 0) {
    await service.entities.AdPlacement.bulkCreate(
      DEFAULT_PLACEMENTS.map((p) => ({
        ...p,
        providerSlug: 'adsense',
        fallbackProviderSlug: '',
        frequency: 100,
        isEnabled: true,
        showHouseFallback: true
      }))
    ).catch(() => null);
  }
  await ensureSettings(service);
}

export { round2 };