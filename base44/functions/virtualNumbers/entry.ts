import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import {
  getOtpServer,
  listSmsCountries,
  listSmsServices,
  getSmsPrice,
  buySmsNumber,
  checkSmsRequest,
  cancelSmsRequest,
  otpServerStatus
} from '../../shared/otp.ts';
import {
  creditWallet,
  debitWallet,
  generateTransactionId,
  notifyUser,
  round2
} from '../../shared/lemak.ts';

// Live virtual numbers on the app's OTP providers. Prices, purchases and
// refunds are all authoritative on the server. Numbers, provider order ids
// and provider names are never exposed to the customer.
const MARKUP = Number(secrets.get('VIRTUAL_NUMBER_MARKUP_PERCENT')) || 30;
const WINDOW_MINUTES = 20;

const customerPrice = (providerNgn) =>
  Math.ceil(Number(providerNgn || 0) * (1 + MARKUP / 100));

const str = (value, max = 300) => String(value ?? '').trim().slice(0, max);

const humanize = (value) =>
  String(value || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();

function badRequest(message, status = 400) {
  const error = new Error(message);
  error.statusCode = status;
  return error;
}

function rentalRef() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `VN-${y}${m}${d}-${rand}`;
}

function serializeRental(rental) {
  if (!rental) return null;
  return {
    id: rental.id,
    rentalRef: rental.rentalRef,
    transactionId: rental.transactionId,
    service: rental.service,
    country: rental.country,
    handle: rental.deliveredHandle,
    amount: rental.amount,
    status: rental.status,
    product: rental.product,
    duration: rental.duration || null,
    otpReceived: Boolean(rental.otpReceived),
    expiresAt: rental.expiresAt,
    refundStatus: rental.refundStatus || null,
    refundAmount: Number(rental.refundAmount) || 0,
    createdAt: rental.created_date
  };
}

function serializeMessage(message) {
  return {
    id: message.id,
    senderRole: message.senderRole,
    senderName: message.senderName,
    content: message.content,
    isOtp: Boolean(message.isOtp),
    created_date: message.created_date
  };
}

async function messagesFor(service, rentalId) {
  const rows = await service.entities.RentalMessage.filter(
    { rentalId },
    'created_date',
    200
  );
  return (rows || []).map(serializeMessage);
}

async function markTransaction(service, rental, status) {
  if (!rental?.transactionId) return;
  try {
    const rows = await service.entities.Transaction.filter(
      { transactionId: rental.transactionId },
      '-created_date',
      1
    );
    if (rows && rows[0]) {
      await service.entities.Transaction.update(rows[0].id, {
        status,
        ...(status === 'successful'
          ? { completedAt: new Date().toISOString() }
          : {})
      });
    }
  } catch (error) {
    // The rental record remains authoritative.
  }
}

// Cancel the provider request and refund the customer exactly once.
async function endRental(service, rental, status) {
  if (!rental) return null;
  if (rental.otpReceived || rental.refundStatus === 'REFUNDED') return rental;

  const server = getOtpServer(rental.serverId);
  if (server && rental.providerOrderId) {
    try {
      await cancelSmsRequest(server, rental.providerOrderId);
    } catch (error) {
      // Provider-side cancellation is best effort.
    }
  }

  const refundAmount = round2(Number(rental.amount) || 0);
  if (refundAmount > 0) {
    await creditWallet(service, {
      userId: rental.buyerUserId,
      transactionId: rental.transactionId,
      type: 'refund',
      amount: refundAmount,
      reference: rental.rentalRef,
      description:
        status === 'cancelled'
          ? `Refund — cancelled virtual number ${rental.rentalRef}`
          : `Refund — no verification code received (${rental.rentalRef})`,
      idempotencyKey: `vn-refund-${rental.id}`
    });
  }

  const updated = await service.entities.NumberRental.update(rental.id, {
    status,
    refundStatus: 'REFUNDED',
    refundAmount,
    cancelledAt: new Date().toISOString()
  });

  await markTransaction(service, rental, 'refunded');

  await notifyUser(service, {
    userId: rental.buyerUserId,
    type: 'transaction',
    title: 'Virtual number refunded',
    message: `₦${refundAmount.toLocaleString()} has been refunded to your wallet (${rental.rentalRef}).`,
    actionUrl: '/app/wallet'
  });

  return updated;
}

async function requireUser(base44) {
  const user = await base44.auth
    .me()
    .catch((error) => (error.status === 401 ? null : Promise.reject(error)));
  if (!user) throw badRequest('Please log in to continue.', 401);
  return user;
}

export default async function (req: Request): Promise<Response> {
  try {
    if (req.method !== 'POST') {
      return Response.json({ success: false, error: 'POST only' }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const service = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));
    const action = str(body.action, 40);
    const server = getOtpServer(body.serverId);

    if (action === 'catalog') {
      const entries = [
        { id: 'a', name: 'Server 1' },
        { id: 'b', name: 'Server 2' }
      ];
      const servers = [];

      for (const entry of entries) {
        const candidate = getOtpServer(entry.id);
        const configured = Boolean(candidate?.url && candidate?.key);
        let available = false;

        if (configured) {
          try {
            await otpServerStatus(candidate);
            available = true;
          } catch (error) {
            available = false;
          }
        }

        servers.push({ ...entry, available, configured });
      }

      return Response.json({ success: true, servers });
    }

    const serverFreeActions = [
      'checkOtp',
      'provider_check',
      'vn_order',
      'history',
      'cancel',
      'provider_cancel'
    ];

    if (!server && !serverFreeActions.includes(action)) {
      throw badRequest('Choose a valid server.');
    }

    if (action === 'services') {
      if (!server.url || !server.key) {
        throw badRequest('This server is not configured yet.');
      }
      const rows = await listSmsServices(server);
      const services = (rows || [])
        .filter(
          (item) =>
            item.quantity === null ||
            item.quantity === undefined ||
            Number(item.quantity) > 0
        )
        .map((item) => ({
          id: item.id,
          realId: item.id,
          name: humanize(item.id),
          quantity: item.quantity ?? null
        }))
        .sort((a, b) => {
          const whatsapp =
            (/whatsapp/i.test(a.name) ? 0 : 1) - (/whatsapp/i.test(b.name) ? 0 : 1);
          return whatsapp || a.name.localeCompare(b.name);
        })
        .slice(0, 100);

      return Response.json({ success: true, serverId: server.id, services });
    }

    if (action === 'countries') {
      try {
        const rows = await listSmsCountries(server);
        const countries = (rows || [])
          .map((item) => ({
            id: item.code,
            providerId: item.code,
            name: item.name || item.code,
            code: item.code
          }))
          .filter((item) => item.id);
        return Response.json({
          success: true,
          serverId: server.id,
          countries: countries.length
            ? countries
            : [{ id: 'US', providerId: 'US', name: 'United States', code: 'US' }]
        });
      } catch (error) {
        if (server.id === 'a') {
          return Response.json({
            success: true,
            serverId: 'a',
            countries: [{ id: 'US', providerId: 'US', name: 'United States', code: 'US' }]
          });
        }
        throw error;
      }
    }

    if (action === 'price') {
      const result = await getSmsPrice(
        server,
        str(body.service, 80),
        str(body.country, 10)
      );
      const providerPrice = round2(Number(result?.price_ngn) || 0);
      if (!providerPrice) throw badRequest('No live price is available for this service.');
      return Response.json({
        success: true,
        serverId: server.id,
        providerPrice,
        customerPrice: customerPrice(providerPrice),
        currency: 'NGN'
      });
    }

    // Bulk prices so the catalog loads in one request instead of one per row.
    if (action === 'prices') {
      const requested = Array.isArray(body.services)
        ? body.services.map((item) => str(item, 80)).filter(Boolean).slice(0, 100)
        : [];
      const country = str(body.country, 10);
      const prices = {};

      for (let index = 0; index < requested.length; index += 8) {
        const chunk = requested.slice(index, index + 8);
        const results = await Promise.allSettled(
          chunk.map(async (id) => {
            const result = await getSmsPrice(server, id, country);
            return { id, price: Number(result?.price_ngn) || 0 };
          })
        );
        results.forEach((result) => {
          if (result.status === 'fulfilled' && result.value.price > 0) {
            prices[result.value.id] = {
              providerPrice: round2(result.value.price),
              customerPrice: customerPrice(result.value.price)
            };
          }
        });
      }

      return Response.json({ success: true, serverId: server.id, prices });
    }

    if (action === 'order') {
      const user = await requireUser(base44);
      if (!server.url || !server.key) {
        throw badRequest('This server is not configured yet.');
      }

      const serviceId = str(body.service, 80);
      if (!serviceId) throw badRequest('Choose a service.');
      const country = str(body.country, 10);
      if (server.id === 'b' && !country) throw badRequest('Choose a country.');

      const price = await getSmsPrice(server, serviceId, country);
      const providerPrice = round2(Number(price?.price_ngn) || 0);
      if (!providerPrice) throw badRequest('The provider did not return a live price.');

      const amount = customerPrice(providerPrice);
      const transactionId = generateTransactionId();
      const displayName = humanize(serviceId);

      await debitWallet(service, {
        userId: user.id,
        transactionId,
        type: 'purchase',
        amount,
        reference: transactionId,
        description: `Virtual number — ${displayName}`,
        idempotencyKey: `vn-charge-${transactionId}`
      });

      let providerOrder = null;

      try {
        providerOrder = await buySmsNumber(server, serviceId, country, providerPrice);
      } catch (error) {
        await creditWallet(service, {
          userId: user.id,
          transactionId,
          type: 'refund',
          amount,
          reference: transactionId,
          description: 'Refund — virtual number could not be issued',
          idempotencyKey: `vn-refund-${transactionId}`
        }).catch(() => null);
        throw error;
      }

      const handle = str(
        providerOrder?.number || providerOrder?.phone,
        40
      );
      const providerOrderId = str(
        providerOrder?.id || providerOrder?.requestId,
        120
      );

      if (!handle || !providerOrderId) {
        await creditWallet(service, {
          userId: user.id,
          transactionId,
          type: 'refund',
          amount,
          reference: transactionId,
          description: 'Refund — provider did not return a number',
          idempotencyKey: `vn-refund-${transactionId}`
        }).catch(() => null);
        throw badRequest('The provider did not return a valid number. You were not charged.');
      }

      const minutes = Number(providerOrder?.expires_in) > 0
        ? Math.min(60, Math.max(5, Math.ceil(Number(providerOrder.expires_in) / 60)))
        : WINDOW_MINUTES;

      const expiresAt = new Date(Date.now() + minutes * 60000).toISOString();
      const countryName = str(body.countryName, 80) || country || 'United States';

      let rental = null;

      try {
        rental = await service.entities.NumberRental.create({
          rentalRef: rentalRef(),
          transactionId,
          listingId: `provider_${server.id}`,
          buyerUserId: user.id,
          sellerUserId: 'system',
          service: displayName,
          country: countryName,
          amount,
          sellerPayout: 0,
          commission: round2(amount - providerPrice),
          product: 'sms',
          provider: server.provider,
          serverId: server.id,
          providerOrderId,
          deliveredHandle: handle,
          status: 'active',
          otpReceived: false,
          expiresAt
        });
      } catch (error) {
        try {
          await cancelSmsRequest(server, providerOrderId);
        } catch (cancelError) {
          // Provider cancellation is best effort.
        }
        await creditWallet(service, {
          userId: user.id,
          transactionId,
          type: 'refund',
          amount,
          reference: transactionId,
          description: 'Refund — virtual number record could not be created',
          idempotencyKey: `vn-refund-${transactionId}`
        }).catch(() => null);
        throw error;
      }

      try {
        await service.entities.Transaction.create({
          transactionId,
          userId: user.id,
          type: 'virtual_number',
          service: `Virtual number — ${displayName}`,
          provider: server.provider,
          amount,
          fee: round2(amount - providerPrice),
          providerCost: providerPrice,
          customerPrice: amount,
          status: 'successful',
          recipient: handle,
          metadata: { rentalId: rental.id, serverId: server.id },
          completedAt: new Date().toISOString(),
          idempotencyKey: `vn-order-${rental.id}`
        });
      } catch (error) {
        // The rental record is authoritative; a missing receipt must not
        // cancel a number the customer has already paid for.
      }

      try {
        await service.entities.RentalMessage.create({
          rentalId: rental.id,
          buyerUserId: user.id,
          sellerUserId: 'system',
          senderRole: 'system',
          senderName: 'Lemak Connect',
          content: `Your number is ready: ${handle}\n\nUse it for ${displayName}. Your verification code will appear here the moment the provider delivers it.`,
          isOtp: false
        });
      } catch (error) {
        // The chat still opens and the OTP message is created on arrival.
      }

      await notifyUser(service, {
        userId: user.id,
        type: 'virtual_number',
        title: 'Virtual number ready',
        message: `${handle} is ready for ${displayName}. Open the chat to watch for your code.`,
        actionUrl: `/app/virtual-numbers/order/${rental.id}`
      });

      return Response.json({
        success: true,
        rentalId: rental.id,
        orderId: rental.id,
        rentalRef: rental.rentalRef,
        handle,
        service: displayName,
        country: countryName,
        amount,
        expiresAt,
        status: 'active'
      });
    }

    if (action === 'checkOtp' || action === 'provider_check') {
      const user = await requireUser(base44);
      const rentalId = str(body.rentalId || body.orderId, 80);
      if (!rentalId) throw badRequest('Order information is required.');

      const rows = await service.entities.NumberRental.filter(
        { id: rentalId },
        '-created_date',
        1
      );
      let rental = rows && rows[0] ? rows[0] : null;
      if (!rental || rental.buyerUserId !== user.id) {
        throw badRequest('We could not find this order.', 404);
      }

      if (
        rental.status === 'active' &&
        !rental.otpReceived &&
        rental.expiresAt &&
        new Date(rental.expiresAt).getTime() <= Date.now()
      ) {
        rental = await endRental(service, rental, 'expired');
      }

      let justReceived = false;

      if (rental.status === 'active' && !rental.otpReceived) {
        const rentalServer = getOtpServer(rental.serverId);
        if (rentalServer) {
          try {
            const result = await checkSmsRequest(
              rentalServer,
              rental.providerOrderId
            );
            const status = String(result?.status || '').toLowerCase();
            const code = str(result?.sms_code || result?.code || result?.otp, 40);
            const smsText = str(
              result?.full_sms || result?.sms || result?.message || result?.text,
              1000
            );
            const received = Boolean(code) || status === 'received' || (smsText && smsText !== '0');

            if (received) {
              const content = smsText || code;
              await service.entities.RentalMessage.create({
                rentalId: rental.id,
                buyerUserId: rental.buyerUserId,
                sellerUserId: 'system',
                senderRole: 'system',
                senderName: 'Verification',
                content,
                isOtp: true
              });

              const now = new Date().toISOString();
              rental = await service.entities.NumberRental.update(rental.id, {
                status: 'completed',
                otpReceived: true,
                otpReceivedAt: now,
                completedAt: now
              });

              await markTransaction(service, rental, 'successful');
              await notifyUser(service, {
                userId: rental.buyerUserId,
                type: 'virtual_number',
                title: 'Verification code received',
                message: `Your code for ${rental.service} has arrived (${rental.rentalRef}).`,
                actionUrl: `/app/virtual-numbers/order/${rental.id}`
              });

              justReceived = true;
            } else if (['cancelled', 'canceled', 'expired'].includes(status)) {
              rental = await endRental(service, rental, 'expired');
            }
          } catch (error) {
            // A provider hiccup must never close the chat — return the last state.
          }
        }
      }

      const messages = await messagesFor(service, rental.id);

      return Response.json({
        success: true,
        justReceived,
        status: rental.status,
        order: serializeRental(rental),
        rental: serializeRental(rental),
        messages
      });
    }

    if (action === 'vn_order') {
      const user = await requireUser(base44);
      const rentalId = str(body.rentalId || body.orderId, 80);
      if (!rentalId) throw badRequest('Order information is required.');

      const rows = await service.entities.NumberRental.filter(
        { id: rentalId },
        '-created_date',
        1
      );
      const rental = rows && rows[0] ? rows[0] : null;
      if (!rental || rental.buyerUserId !== user.id) {
        throw badRequest('We could not find this order.', 404);
      }

      return Response.json({
        success: true,
        order: serializeRental(rental),
        messages: await messagesFor(service, rental.id)
      });
    }

    if (action === 'history') {
      const user = await requireUser(base44);
      const rows = await service.entities.NumberRental.filter(
        { buyerUserId: user.id },
        '-created_date',
        100
      );
      const rentals = (rows || []).map(serializeRental);

      return Response.json({
        success: true,
        ongoing: rentals.filter((item) => item.status === 'active'),
        history: rentals.filter((item) => item.status !== 'active')
      });
    }

    if (action === 'cancel' || action === 'provider_cancel') {
      const user = await requireUser(base44);
      const rentalId = str(body.rentalId || body.orderId, 80);
      if (!rentalId) throw badRequest('Order information is required.');

      const rows = await service.entities.NumberRental.filter(
        { id: rentalId },
        '-created_date',
        1
      );
      const rental = rows && rows[0] ? rows[0] : null;
      if (!rental || rental.buyerUserId !== user.id) {
        throw badRequest('We could not find this order.', 404);
      }

      if (rental.refundStatus === 'REFUNDED') {
        return Response.json({
          success: true,
          alreadyRefunded: true,
          order: serializeRental(rental),
          message: 'This order has already been refunded.'
        });
      }

      if (rental.otpReceived || rental.status === 'completed') {
        throw badRequest(
          'A verification code was already received, so this number can no longer be cancelled.'
        );
      }

      if (rental.product === 'rent') {
        throw badRequest('Long-term rentals cannot be cancelled.');
      }

      const updated = await endRental(service, rental, 'cancelled');

      return Response.json({
        success: true,
        order: serializeRental(updated),
        messages: await messagesFor(service, updated.id),
        message: `₦${(Number(updated.refundAmount) || 0).toLocaleString()} refunded to your wallet.`
      });
    }

    throw badRequest('Unknown action.');
  } catch (error) {
    return Response.json(
      { success: false, error: String(error?.message || error) },
      { status: Number(error?.statusCode) || 400 }
    );
  }
}