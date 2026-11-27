import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  CAMPAIGN_STATUSES, PLACEMENT_POSITIONS, PROVIDER_SLUGS, PROVIDER_STATUSES, VERIFICATION_STATUSES,
  addDays, dateOnly, daysBetween, ensureBootstrap, ensureSettings, isHttpUrl, isStaffUser,
  num, publicCampaign, randomRef, round2, str
} from '../../shared/ads.ts';

// Admin-only advertising management. Every action re-checks staff access
// server-side — the frontend is never trusted to gate it.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const service = base44.asServiceRole;
    const profiles = await service.entities.UserProfile.filter({ userId: user.id }, '-created_date', 1);
    const profile = profiles && profiles[0] ? profiles[0] : null;
    if (!isStaffUser(user, profile)) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const action = str(body.action, 60);
    const today = dateOnly();

    if (!action) return Response.json({ error: 'action is required' }, { status: 400 });

    await ensureBootstrap(service);
    const settings = await ensureSettings(service);

    // ---------------------------------------------------------------
    // OVERVIEW
    // ---------------------------------------------------------------
    if (action === 'overview') {
      const [activeCampaigns, advertiserCount, impressions, clicks, pendingApproval, pendingPayment, expired, recent, providers] =
        await Promise.all([
          service.entities.AdCampaign.count({ status: 'active' }),
          service.entities.Advertiser.count({}),
          service.entities.AdImpression.count({}),
          service.entities.AdClick.count({}),
          service.entities.AdCampaign.count({ status: 'pending_approval' }),
          service.entities.AdCampaign.count({ status: 'pending_payment' }),
          service.entities.AdCampaign.count({ status: 'active', endDate: { $lt: today } }),
          service.entities.AdCampaign.filter({}, '-created_date', 6),
          service.entities.AdProvider.filter({}, '-created_date', 20)
        ]);

      const revenues = await service.entities.AdRevenue.filter({}, '-created_date', 1000);
      let direct = 0;
      let verifiedNetwork = 0;
      let estimatedNetwork = 0;
      for (const row of revenues) {
        const amount = num(row.amount);
        if (row.source === 'direct') direct += amount;
        else if (row.isVerified) verifiedNetwork += amount;
        else estimatedNetwork += amount;
      }

      return Response.json({
        ok: true,
        stats: {
          activeCampaigns,
          advertisers: advertiserCount,
          impressions,
          clicks,
          pendingApproval,
          pendingPayment,
          pending: pendingApproval + pendingPayment,
          expired,
          directRevenue: round2(direct),
          verifiedNetworkEarnings: round2(verifiedNetwork),
          estimatedNetworkEarnings: round2(estimatedNetwork)
        },
        recentCampaigns: (recent || []).map((c) => ({
          id: c.id, campaignRef: c.campaignRef, advertiserName: c.advertiserName,
          headline: c.headline, status: c.status, price: num(c.price),
          placementKey: c.placementKey, created_date: c.created_date
        })),
        providers: providers || [],
        settings
      });
    }

    // ---------------------------------------------------------------
    // PROVIDERS
    // ---------------------------------------------------------------
    if (action === 'providers') {
      const providers = await service.entities.AdProvider.filter({}, '-created_date', 50);
      return Response.json({ ok: true, providers, settings });
    }

    if (action === 'save_provider') {
      const d = body.data || {};
      const slug = str(d.slug, 40).toLowerCase();
      if (!PROVIDER_SLUGS.includes(slug)) return Response.json({ error: 'Unknown provider' }, { status: 400 });

      const payload = {
        name: str(d.name, 120) || slug,
        slug,
        type: slug === 'direct' ? 'direct' : 'network',
        publisherId: str(d.publisherId, 200),
        clientId: str(d.clientId, 200),
        adUnitId: str(d.adUnitId, 200),
        scriptConfig: str(d.scriptConfig, 8000),
        status: PROVIDER_STATUSES.includes(d.status) ? d.status : 'inactive',
        websiteVerificationStatus: VERIFICATION_STATUSES.includes(d.websiteVerificationStatus)
          ? d.websiteVerificationStatus : 'not_started',
        isDefault: Boolean(d.isDefault),
        notes: str(d.notes, 1000)
      };

      const id = str(body.id, 60);
      let existing = null;
      if (id) {
        const rows = await service.entities.AdProvider.filter({ id }, '-created_date', 1);
        existing = rows && rows[0] ? rows[0] : null;
      }
      if (!existing) {
        const rows = await service.entities.AdProvider.filter({ slug }, '-created_date', 1);
        existing = rows && rows[0] ? rows[0] : null;
      }

      if (payload.isDefault) {
        const defaults = await service.entities.AdProvider.filter({ isDefault: true }, '-created_date', 20);
        for (const p of defaults || []) {
          if (!existing || p.id !== existing.id) {
            await service.entities.AdProvider.update(p.id, { isDefault: false });
          }
        }
        await service.entities.AdSettings.update(settings.id, { defaultProviderSlug: slug });
      }

      const saved = existing
        ? await service.entities.AdProvider.update(existing.id, payload)
        : await service.entities.AdProvider.create(payload);

      return Response.json({ ok: true, provider: saved });
    }

    if (action === 'set_default_provider') {
      const id = str(body.id, 60);
      const rows = await service.entities.AdProvider.filter({ id }, '-created_date', 1);
      const provider = rows && rows[0] ? rows[0] : null;
      if (!provider) return Response.json({ error: 'Provider not found' }, { status: 404 });

      const defaults = await service.entities.AdProvider.filter({ isDefault: true }, '-created_date', 20);
      for (const p of defaults || []) {
        if (p.id !== provider.id) await service.entities.AdProvider.update(p.id, { isDefault: false });
      }
      await service.entities.AdProvider.update(provider.id, { isDefault: true });
      await service.entities.AdSettings.update(settings.id, { defaultProviderSlug: provider.slug });
      return Response.json({ ok: true });
    }

    if (action === 'toggle_provider') {
      const id = str(body.id, 60);
      const rows = await service.entities.AdProvider.filter({ id }, '-created_date', 1);
      const provider = rows && rows[0] ? rows[0] : null;
      if (!provider) return Response.json({ error: 'Provider not found' }, { status: 404 });
      const next = provider.status === 'active' ? 'inactive' : 'active';
      const saved = await service.entities.AdProvider.update(provider.id, { status: next });
      return Response.json({ ok: true, provider: saved });
    }

    if (action === 'delete_provider') {
      const id = str(body.id, 60);
      const rows = await service.entities.AdProvider.filter({ id }, '-created_date', 1);
      const provider = rows && rows[0] ? rows[0] : null;
      if (!provider) return Response.json({ error: 'Provider not found' }, { status: 404 });
      if (provider.slug === 'direct') return Response.json({ error: 'The direct provider cannot be removed' }, { status: 400 });
      const used = await service.entities.AdPlacement.filter({ providerSlug: provider.slug }, '-created_date', 1);
      if (used && used[0]) return Response.json({ error: 'Reassign the placements using this provider first' }, { status: 400 });
      await service.entities.AdProvider.delete(provider.id);
      return Response.json({ ok: true });
    }

    // ---------------------------------------------------------------
    // PLACEMENTS
    // ---------------------------------------------------------------
    if (action === 'placements') {
      const placements = await service.entities.AdPlacement.filter({}, 'displayOrder', 100);
      const providers = await service.entities.AdProvider.filter({}, '-created_date', 20);
      return Response.json({ ok: true, placements, providers, settings });
    }

    if (action === 'save_placement') {
      const d = body.data || {};
      const key = str(d.key, 60).toLowerCase();
      if (!/^[a-z0-9_]{3,60}$/.test(key)) {
        return Response.json({ error: 'Placement key must be lowercase letters, numbers and underscores' }, { status: 400 });
      }
      const position = PLACEMENT_POSITIONS.includes(d.position) ? d.position : null;
      if (!position) return Response.json({ error: 'Choose a valid position' }, { status: 400 });
      if (!str(d.name, 120)) return Response.json({ error: 'Placement name is required' }, { status: 400 });

      const payload = {
        key,
        name: str(d.name, 120),
        position,
        description: str(d.description, 500),
        isEnabled: d.isEnabled !== false,
        providerSlug: PROVIDER_SLUGS.includes(d.providerSlug) ? d.providerSlug : 'adsense',
        fallbackProviderSlug: PROVIDER_SLUGS.includes(d.fallbackProviderSlug) ? d.fallbackProviderSlug : '',
        adUnitId: str(d.adUnitId, 200),
        frequency: Math.min(100, Math.max(0, num(d.frequency, 100))),
        dailyRate: Math.max(0, num(d.dailyRate, 0)),
        showHouseFallback: d.showHouseFallback !== false,
        displayOrder: num(d.displayOrder, 0)
      };

      const id = str(body.id, 60);
      let existing = null;
      if (id) {
        const rows = await service.entities.AdPlacement.filter({ id }, '-created_date', 1);
        existing = rows && rows[0] ? rows[0] : null;
      }
      if (!existing) {
        const rows = await service.entities.AdPlacement.filter({ key }, '-created_date', 1);
        existing = rows && rows[0] ? rows[0] : null;
      }

      const saved = existing
        ? await service.entities.AdPlacement.update(existing.id, payload)
        : await service.entities.AdPlacement.create(payload);

      return Response.json({ ok: true, placement: saved });
    }

    if (action === 'toggle_placement') {
      const id = str(body.id, 60);
      const rows = await service.entities.AdPlacement.filter({ id }, '-created_date', 1);
      const placement = rows && rows[0] ? rows[0] : null;
      if (!placement) return Response.json({ error: 'Placement not found' }, { status: 404 });
      const saved = await service.entities.AdPlacement.update(placement.id, { isEnabled: placement.isEnabled === false });
      return Response.json({ ok: true, placement: saved });
    }

    if (action === 'delete_placement') {
      const id = str(body.id, 60);
      await service.entities.AdPlacement.delete(id);
      return Response.json({ ok: true });
    }

    // ---------------------------------------------------------------
    // CAMPAIGNS
    // ---------------------------------------------------------------
    if (action === 'campaigns') {
      const status = str(body.status, 40);
      const query = status && CAMPAIGN_STATUSES.includes(status) ? { status } : {};
      const campaigns = await service.entities.AdCampaign.filter(query, '-created_date', 300);
      return Response.json({ ok: true, campaigns });
    }

    if (action === 'save_campaign') {
      const d = body.data || {};
      const advertiserName = str(d.advertiserName, 160);
      const headline = str(d.headline, 160);
      const destinationUrl = str(d.destinationUrl, 1000);
      const placementKey = str(d.placementKey, 60);
      const imageUrl = str(d.imageUrl, 1000);

      if (!advertiserName || !headline || !placementKey) {
        return Response.json({ error: 'Advertiser, headline and placement are required' }, { status: 400 });
      }
      if (!isHttpUrl(destinationUrl)) {
        return Response.json({ error: 'Destination URL must start with http:// or https://' }, { status: 400 });
      }
      if (imageUrl && !isHttpUrl(imageUrl)) {
        return Response.json({ error: 'Banner image must be a valid URL' }, { status: 400 });
      }

      const placementRows = await service.entities.AdPlacement.filter({ key: placementKey }, '-created_date', 1);
      const placement = placementRows && placementRows[0] ? placementRows[0] : null;
      if (!placement) return Response.json({ error: 'Placement not found' }, { status: 400 });

      const startDate = str(d.startDate, 10) || today;
      const durationDays = Math.min(365, Math.max(1, num(d.durationDays, 7)));
      const endDate = str(d.endDate, 10) || addDays(startDate, durationDays);
      if (endDate < startDate) return Response.json({ error: 'Expiry date must be after the start date' }, { status: 400 });

      const price = d.price === '' || d.price === undefined || d.price === null
        ? round2(num(placement.dailyRate) * durationDays)
        : Math.max(0, round2(num(d.price)));

      const payload = {
        advertiserName,
        contactName: str(d.contactName, 160),
        contactEmail: str(d.contactEmail, 160),
        contactPhone: str(d.contactPhone, 60),
        headline,
        description: str(d.description, 1000),
        imageUrl,
        destinationUrl,
        placementKey,
        startDate,
        endDate,
        durationDays,
        price,
        reviewNotes: str(d.reviewNotes, 1000)
      };

      const id = str(body.id, 60);
      let existing = null;
      if (id) {
        const rows = await service.entities.AdCampaign.filter({ id }, '-created_date', 1);
        existing = rows && rows[0] ? rows[0] : null;
      }

      if (existing) {
        const saved = await service.entities.AdCampaign.update(existing.id, payload);
        return Response.json({ ok: true, campaign: saved });
      }

      const requestedStatus = CAMPAIGN_STATUSES.includes(d.status) ? d.status : 'draft';
      const safeStatus = ['draft', 'pending_payment', 'pending_approval'].includes(requestedStatus)
        ? requestedStatus : 'draft';

      const created = await service.entities.AdCampaign.create({
        ...payload,
        campaignRef: randomRef('ADC'),
        status: safeStatus,
        paidAmount: 0,
        impressions: 0,
        clicks: 0
      });

      return Response.json({ ok: true, campaign: created });
    }

    if (action === 'confirm_payment') {
      const id = str(body.id, 60);
      const rows = await service.entities.AdCampaign.filter({ id }, '-created_date', 1);
      const campaign = rows && rows[0] ? rows[0] : null;
      if (!campaign) return Response.json({ error: 'Campaign not found' }, { status: 404 });

      const amount = round2(num(body.amount, campaign.price));
      if (amount <= 0) return Response.json({ error: 'Payment amount must be greater than zero' }, { status: 400 });

      const method = ['bank_transfer', 'paystack', 'flutterwave', 'kora', 'cash', 'other'].includes(body.method)
        ? body.method : 'bank_transfer';
      const reference = str(body.reference, 120) || `MANUAL-${randomRef('PAY')}`;
      const now = new Date().toISOString();

      await service.entities.AdPayment.create({
        campaignId: campaign.id,
        advertiserId: campaign.advertiserId || '',
        amount,
        method,
        reference,
        status: 'confirmed',
        confirmedBy: user.email,
        confirmedAt: now,
        notes: str(body.notes, 1000)
      });

      const nextStatus = campaign.status === 'pending_payment' ? 'pending_approval' : campaign.status;
      const saved = await service.entities.AdCampaign.update(campaign.id, {
        paidAmount: amount,
        paidAt: now,
        paymentReference: reference,
        status: nextStatus
      });

      const existingRevenue = await service.entities.AdRevenue.filter(
        { campaignId: campaign.id, source: 'direct' }, '-created_date', 1
      );
      if (!existingRevenue || !existingRevenue[0]) {
        await service.entities.AdRevenue.create({
          date: today,
          source: 'direct',
          campaignId: campaign.id,
          advertiserId: campaign.advertiserId || '',
          amount,
          isVerified: true,
          note: `Confirmed payment ${reference}`,
          recordedBy: user.email
        });
      }

      return Response.json({ ok: true, campaign: saved, reference });
    }

    if (action === 'approve_campaign') {
      const id = str(body.id, 60);
      const rows = await service.entities.AdCampaign.filter({ id }, '-created_date', 1);
      const campaign = rows && rows[0] ? rows[0] : null;
      if (!campaign) return Response.json({ error: 'Campaign not found' }, { status: 404 });
      if (num(campaign.paidAmount) <= 0) {
        return Response.json({ error: 'Confirm the advertiser payment before approving this campaign' }, { status: 400 });
      }
      const saved = await service.entities.AdCampaign.update(campaign.id, {
        status: 'active',
        approvedAt: new Date().toISOString(),
        rejectionReason: '',
        reviewNotes: str(body.notes, 1000) || campaign.reviewNotes || ''
      });
      return Response.json({ ok: true, campaign: saved });
    }

    if (action === 'reject_campaign') {
      const id = str(body.id, 60);
      const reason = str(body.reason, 1000);
      if (!reason) return Response.json({ error: 'A rejection reason is required' }, { status: 400 });
      const saved = await service.entities.AdCampaign.update(id, {
        status: 'rejected',
        rejectionReason: reason
      });
      return Response.json({ ok: true, campaign: saved });
    }

    if (action === 'pause_campaign') {
      const saved = await service.entities.AdCampaign.update(str(body.id, 60), { status: 'paused' });
      return Response.json({ ok: true, campaign: saved });
    }

    if (action === 'resume_campaign') {
      const id = str(body.id, 60);
      const rows = await service.entities.AdCampaign.filter({ id }, '-created_date', 1);
      const campaign = rows && rows[0] ? rows[0] : null;
      if (!campaign) return Response.json({ error: 'Campaign not found' }, { status: 404 });
      if (num(campaign.paidAmount) <= 0) {
        return Response.json({ error: 'This campaign has no confirmed payment' }, { status: 400 });
      }
      const saved = await service.entities.AdCampaign.update(campaign.id, { status: 'active' });
      return Response.json({ ok: true, campaign: saved });
    }

    if (action === 'complete_campaign') {
      const saved = await service.entities.AdCampaign.update(str(body.id, 60), { status: 'completed' });
      return Response.json({ ok: true, campaign: saved });
    }

    if (action === 'delete_campaign') {
      await service.entities.AdCampaign.delete(str(body.id, 60));
      return Response.json({ ok: true });
    }

    if (action === 'advertisers') {
      const advertisers = await service.entities.Advertiser.filter({}, '-created_date', 200);
      return Response.json({ ok: true, advertisers });
    }

    // ---------------------------------------------------------------
    // REVENUE
    // ---------------------------------------------------------------
    if (action === 'record_revenue') {
      const d = body.data || {};
      const source = ['direct', 'adsense', 'monetag', 'adsterra'].includes(d.source) ? d.source : 'adsense';
      const amount = Math.max(0, round2(num(d.amount)));
      if (amount <= 0) return Response.json({ error: 'Enter a revenue amount' }, { status: 400 });

      const created = await service.entities.AdRevenue.create({
        date: str(d.date, 10) || today,
        source,
        campaignId: str(d.campaignId, 60),
        advertiserId: str(d.advertiserId, 60),
        amount,
        impressions: Math.max(0, num(d.impressions)),
        clicks: Math.max(0, num(d.clicks)),
        isVerified: Boolean(d.isVerified),
        note: str(d.note, 1000),
        recordedBy: user.email
      });

      return Response.json({ ok: true, revenue: created });
    }

    if (action === 'revenue') {
      const days = Math.min(365, Math.max(7, num(body.days, 30)));
      const startDate = dateOnly(new Date(Date.now() - (days - 1) * 86400000));
      const rows = await service.entities.AdRevenue.filter({ date: { $gte: startDate } }, '-created_date', 2000);

      const series = [];
      const map = {};
      for (let i = 0; i < days; i += 1) {
        const d = dateOnly(new Date(Date.now() - (days - 1 - i) * 86400000));
        map[d] = { date: d, direct: 0, adsense: 0, monetag: 0, adsterra: 0 };
        series.push(map[d]);
      }

      const bySource = {};
      let direct = 0;
      let verifiedNetwork = 0;
      let estimatedNetwork = 0;

      for (const row of rows || []) {
        const amount = num(row.amount);
        const bucket = map[row.date];
        if (bucket && bucket[row.source] !== undefined) bucket[row.source] = round2(bucket[row.source] + amount);

        if (!bySource[row.source]) {
          bySource[row.source] = { source: row.source, amount: 0, verified: 0, estimated: 0, entries: 0 };
        }
        bySource[row.source].amount = round2(bySource[row.source].amount + amount);
        bySource[row.source].entries += 1;

        if (row.source === 'direct') {
          direct += amount;
          bySource[row.source].verified = round2(bySource[row.source].verified + amount);
        } else if (row.isVerified) {
          verifiedNetwork += amount;
          bySource[row.source].verified = round2(bySource[row.source].verified + amount);
        } else {
          estimatedNetwork += amount;
          bySource[row.source].estimated = round2(bySource[row.source].estimated + amount);
        }
      }

      const campaigns = await service.entities.AdCampaign.filter({}, '-created_date', 200);
      const topCampaigns = (campaigns || [])
        .slice()
        .sort((a, b) => num(b.impressions) - num(a.impressions))
        .slice(0, 5)
        .map((c) => ({
          id: c.id, campaignRef: c.campaignRef, advertiserName: c.advertiserName,
          headline: c.headline, status: c.status, impressions: num(c.impressions),
          clicks: num(c.clicks), price: num(c.price)
        }));

      return Response.json({
        ok: true,
        days,
        series,
        bySource: Object.values(bySource),
        totals: {
          direct: round2(direct),
          verifiedNetwork: round2(verifiedNetwork),
          estimatedNetwork: round2(estimatedNetwork),
          total: round2(direct + verifiedNetwork + estimatedNetwork)
        },
        topCampaigns,
        campaigns: (campaigns || []).map(publicCampaign)
      });
    }

    // ---------------------------------------------------------------
    // SETTINGS
    // ---------------------------------------------------------------
    if (action === 'save_settings') {
      const d = body.data || {};
      const payload = {
        defaultProviderSlug: PROVIDER_SLUGS.includes(d.defaultProviderSlug) ? d.defaultProviderSlug : settings.defaultProviderSlug,
        networksEnabled: Boolean(d.networksEnabled),
        allowDirectAds: d.allowDirectAds !== false,
        impressionDedupMinutes: Math.min(1440, Math.max(1, num(d.impressionDedupMinutes, 30))),
        contactEmail: str(d.contactEmail, 160),
        contactPhone: str(d.contactPhone, 60),
        adsTxtPublisherId: str(d.adsTxtPublisherId, 120),
        rateNote: str(d.rateNote, 500),
        notes: str(d.notes, 1000)
      };
      const saved = await service.entities.AdSettings.update(settings.id, payload);
      return Response.json({ ok: true, settings: saved });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}