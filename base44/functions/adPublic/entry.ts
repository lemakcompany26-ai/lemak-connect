import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  addDays, dateOnly, ensureBootstrap, ensureSettings, isHttpUrl,
  num, publicCampaign, publicPlacement, randomRef, round2, str
} from '../../shared/ads.ts';

// Public advertising endpoint: serves one advertisement per placement,
// records impressions/clicks and accepts direct advertiser submissions.
// It never returns advertiser contact details, payment data or provider secrets.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    const service = base44.asServiceRole;

    const body = await req.json().catch(() => ({}));
    const action = str(body.action, 60);
    if (!action) return Response.json({ error: 'action is required' }, { status: 400 });

    const today = dateOnly();

    // ---------------------------------------------------------------
    // SERVE
    // ---------------------------------------------------------------
    if (action === 'serve') {
      const placementKey = str(body.placementKey, 60);
      if (!placementKey) return Response.json({ error: 'placementKey is required' }, { status: 400 });

      await ensureBootstrap(service);
      const settings = await ensureSettings(service);

      const rows = await service.entities.AdPlacement.filter({ key: placementKey }, '-created_date', 1);
      const placement = rows && rows[0] ? rows[0] : null;
      if (!placement || placement.isEnabled === false) {
        return Response.json({ ok: true, ad: null });
      }

      const placementInfo = publicPlacement(placement);
      const frequency = Math.min(100, Math.max(0, num(placement.frequency, 100)));
      if (frequency < 100 && Math.random() * 100 > frequency) {
        return Response.json({ ok: true, ad: null, placement: placementInfo });
      }

      const campaigns = await service.entities.AdCampaign.filter(
        { placementKey, status: 'active' }, '-created_date', 30
      );
      const live = (campaigns || []).find((c) => {
        const startsOk = !c.startDate || c.startDate <= today;
        const endsOk = !c.endDate || c.endDate >= today;
        return startsOk && endsOk;
      });

      if (live) {
        return Response.json({
          ok: true,
          ad: { kind: 'direct', campaign: publicCampaign(live), placement: placementInfo }
        });
      }

      const candidates = [placement.providerSlug, placement.fallbackProviderSlug, settings.defaultProviderSlug]
        .filter(Boolean)
        .filter((slug) => slug !== 'direct');

      if (settings.networksEnabled !== false && candidates.length) {
        const providers = await service.entities.AdProvider.filter(
          { slug: { $in: candidates } }, '-created_date', 10
        );
        for (const slug of candidates) {
          const provider = (providers || []).find((p) => p.slug === slug);
          if (
            provider &&
            provider.status === 'active' &&
            provider.websiteVerificationStatus === 'verified' &&
            (provider.clientId || provider.scriptConfig)
          ) {
            return Response.json({
              ok: true,
              ad: {
                kind: 'network',
                provider: {
                  slug: provider.slug,
                  clientId: provider.clientId || '',
                  publisherId: provider.publisherId || '',
                  adUnitId: placement.adUnitId || provider.adUnitId || '',
                  scriptConfig: provider.scriptConfig || ''
                },
                placement: placementInfo
              }
            });
          }
        }
      }

      return Response.json({
        ok: true,
        ad: null,
        houseFallback: placement.showHouseFallback !== false,
        placement: placementInfo
      });
    }

    // ---------------------------------------------------------------
    // IMPRESSION / CLICK
    // ---------------------------------------------------------------
    if (action === 'impression' || action === 'click') {
      const placementKey = str(body.placementKey, 60);
      if (!placementKey) return Response.json({ error: 'placementKey is required' }, { status: 400 });

      const settings = await ensureSettings(service);
      const campaignId = str(body.campaignId, 60);
      const sessionId = str(body.sessionId, 80);
      const providerSlug = str(body.providerSlug, 40);
      const source = body.source === 'network' ? 'network' : 'direct';

      const placements = await service.entities.AdPlacement.filter({ key: placementKey }, '-created_date', 1);
      if (!placements || !placements[0]) return Response.json({ error: 'Placement not found' }, { status: 404 });

      let campaign = null;
      if (campaignId) {
        const rows = await service.entities.AdCampaign.filter({ id: campaignId }, '-created_date', 1);
        campaign = rows && rows[0] ? rows[0] : null;
        if (!campaign) return Response.json({ error: 'Campaign not found' }, { status: 404 });
      }

      const dedupeMinutes = Math.min(1440, Math.max(1, num(settings.impressionDedupMinutes, 30)));
      if (sessionId) {
        const entity = action === 'impression' ? service.entities.AdImpression : service.entities.AdClick;
        const recent = await entity.filter({ sessionId }, '-created_date', 5);
        const cutoff = Date.now() - dedupeMinutes * 60000;
        const duplicate = (recent || []).some((row) =>
          String(row.placementKey) === placementKey &&
          String(row.campaignId || '') === campaignId &&
          new Date(row.created_date).getTime() > cutoff
        );
        if (duplicate) return Response.json({ ok: true, duplicate: true });
      }

      if (action === 'impression') {
        await service.entities.AdImpression.create({
          placementKey, campaignId, providerSlug, source, sessionId, date: today
        });
        if (campaign) {
          await service.entities.AdCampaign.update(campaign.id, {
            impressions: num(campaign.impressions) + 1
          });
        }
      } else {
        await service.entities.AdClick.create({
          placementKey, campaignId, providerSlug, source, sessionId, date: today
        });
        if (campaign) {
          await service.entities.AdCampaign.update(campaign.id, {
            clicks: num(campaign.clicks) + 1
          });
        }
      }

      return Response.json({ ok: true });
    }

    // ---------------------------------------------------------------
    // PUBLIC PLACEMENTS / PACKAGES
    // ---------------------------------------------------------------
    if (action === 'placements_public') {
      await ensureBootstrap(service);
      const settings = await ensureSettings(service);
      const placements = await service.entities.AdPlacement.filter({ isEnabled: true }, 'displayOrder', 50);

      return Response.json({
        ok: true,
        placements: (placements || []).map(publicPlacement),
        settings: {
          allowDirectAds: settings.allowDirectAds !== false,
          contactEmail: settings.contactEmail || '',
          contactPhone: settings.contactPhone || '',
          rateNote: settings.rateNote || ''
        }
      });
    }

    // ---------------------------------------------------------------
    // SUBMIT CAMPAIGN
    // ---------------------------------------------------------------
    if (action === 'submit_campaign') {
      const settings = await ensureSettings(service);
      if (settings.allowDirectAds === false) {
        return Response.json({ error: 'Direct advertising is currently closed' }, { status: 400 });
      }

      const businessName = str(body.businessName, 160);
      const contactName = str(body.contactName, 160);
      const email = str(body.email, 160).toLowerCase();
      const phone = str(body.phone, 60);
      const description = str(body.description, 1000);
      const destinationUrl = str(body.destinationUrl, 1000);
      const bannerUrl = str(body.bannerUrl, 1000);
      const placementKey = str(body.placementKey, 60);
      const durationDays = Math.min(365, Math.max(1, num(body.durationDays, 7)));

      if (!businessName || !contactName || !email || !phone || !description) {
        return Response.json({ error: 'Business name, contact name, email, phone and description are required' }, { status: 400 });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return Response.json({ error: 'Enter a valid email address' }, { status: 400 });
      }
      if (!isHttpUrl(destinationUrl)) {
        return Response.json({ error: 'Destination website must start with http:// or https://' }, { status: 400 });
      }
      if (bannerUrl && !isHttpUrl(bannerUrl)) {
        return Response.json({ error: 'Banner image must be a valid URL' }, { status: 400 });
      }

      const placementRows = await service.entities.AdPlacement.filter({ key: placementKey }, '-created_date', 1);
      const placement = placementRows && placementRows[0] ? placementRows[0] : null;
      if (!placement || placement.isEnabled === false) {
        return Response.json({ error: 'Choose an available advertising position' }, { status: 400 });
      }

      const advertiserRows = await service.entities.Advertiser.filter({ email }, '-created_date', 1);
      let advertiser = advertiserRows && advertiserRows[0] ? advertiserRows[0] : null;
      if (advertiser && advertiser.status === 'blocked') {
        return Response.json({ error: 'This advertiser account is blocked' }, { status: 403 });
      }

      if (!advertiser) {
        advertiser = await service.entities.Advertiser.create({
          businessName, contactName, email, phone,
          website: destinationUrl,
          status: 'pending',
          userId: user ? user.id : ''
        });
      } else {
        advertiser = await service.entities.Advertiser.update(advertiser.id, {
          businessName, contactName, phone, website: destinationUrl
        });
      }

      const pending = await service.entities.AdCampaign.filter(
        { contactEmail: email, status: 'pending_payment' }, '-created_date', 10
      );
      if ((pending || []).length >= 3) {
        return Response.json({ error: 'You already have 3 campaigns awaiting payment. Contact us to continue.' }, { status: 400 });
      }

      const dailyRate = num(placement.dailyRate);
      const price = round2(dailyRate * durationDays);
      const startDate = addDays(today, 1);
      const endDate = addDays(startDate, durationDays);

      const campaign = await service.entities.AdCampaign.create({
        campaignRef: randomRef('ADC'),
        advertiserId: advertiser.id,
        advertiserName: businessName,
        contactName,
        contactEmail: email,
        contactPhone: phone,
        headline: str(body.headline, 160) || businessName,
        description,
        imageUrl: bannerUrl,
        destinationUrl,
        placementKey,
        startDate,
        endDate,
        durationDays,
        price,
        status: 'pending_payment',
        paidAmount: 0,
        impressions: 0,
        clicks: 0,
        submittedByUserId: user ? user.id : ''
      });

      return Response.json({
        ok: true,
        campaignRef: campaign.campaignRef,
        price,
        durationDays,
        placementName: placement.name,
        message: 'Your campaign is reserved. It goes live only after payment is confirmed and the Lemak Connect team approves it.',
        payment: {
          contactEmail: settings.contactEmail || '',
          contactPhone: settings.contactPhone || '',
          reference: campaign.campaignRef
        }
      });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}