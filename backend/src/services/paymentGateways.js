import crypto from 'crypto';

/**
 * Extensible Payment Gateway Adapter Registry.
 * Supports Razorpay out-of-the-box and any custom/new provider configured in Admin.
 */
const ADAPTERS = {
  razorpay: {
    name: 'razorpay',
    isConfigured(pg) {
      return Boolean(pg.enabled && pg.key_id && pg.secret_key);
    },
    async createOrder({ pg, total, receipt }) {
      if (!pg.sandbox_mode) {
        const auth = Buffer.from(`${pg.key_id}:${pg.secret_key}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            amount: total * 100,
            currency: 'INR',
            receipt
          })
        });
        const rzpData = await rzpRes.json().catch(() => ({}));
        if (!rzpRes.ok) {
          throw new Error(
            rzpData?.error?.description || 'Razorpay rejected the saved API keys. Please check Admin Payment Settings.'
          );
        }
        return {
          gatewayMode: 'razorpay_live',
          provider: 'razorpay',
          keyId: pg.key_id,
          gatewayOrderId: rzpData.id,
          amountInr: total,
          amountPaise: total * 100,
          currency: 'INR'
        };
      }

      return {
        gatewayMode: 'sandbox',
        provider: 'razorpay',
        keyId: pg.key_id,
        gatewayOrderId: `order_rzp_sandbox_${Date.now()}`,
        amountInr: total,
        amountPaise: total * 100,
        currency: 'INR'
      };
    },
    verifyPayment({ pg, gatewayMode, gatewayOrderId, gatewayPaymentId, gatewaySignature }) {
      if (gatewayMode === 'razorpay_live') {
        if (!gatewayOrderId || !gatewayPaymentId || !gatewaySignature) {
          throw new Error('Missing Razorpay payment verification signature.');
        }
        const expected = crypto
          .createHmac('sha256', pg.secret_key)
          .update(`${gatewayOrderId}|${gatewayPaymentId}`)
          .digest('hex');
        if (expected !== gatewaySignature) {
          throw new Error('Payment signature verification failed.');
        }
      } else if (!gatewayPaymentId) {
        throw new Error('Missing payment reference ID.');
      }
    }
  },

  generic: {
    name: 'generic',
    isConfigured(pg) {
      return Boolean(pg.enabled && pg.key_id && pg.secret_key);
    },
    async createOrder({ pg, total }) {
      const orderId = `order_${pg.provider || 'custom'}_${Date.now()}`;
      if (!pg.sandbox_mode && pg.endpoint_url) {
        return {
          gatewayMode: 'custom_redirect',
          provider: pg.provider,
          providerLabel: pg.custom_label || pg.provider,
          endpointUrl: pg.endpoint_url,
          keyId: pg.key_id,
          gatewayOrderId: orderId,
          amountInr: total,
          amountPaise: total * 100,
          currency: 'INR'
        };
      }
      return {
        gatewayMode: 'sandbox',
        provider: pg.provider,
        providerLabel: pg.custom_label || pg.provider,
        endpointUrl: pg.endpoint_url || '',
        keyId: pg.key_id,
        gatewayOrderId: orderId,
        amountInr: total,
        amountPaise: total * 100,
        currency: 'INR'
      };
    },
    verifyPayment({ pg, gatewayOrderId, gatewayPaymentId, gatewaySignature }) {
      if (!gatewayPaymentId) {
        throw new Error('Missing payment transaction reference.');
      }
      if (pg.webhook_secret && gatewaySignature) {
        const expected = crypto
          .createHmac('sha256', pg.webhook_secret)
          .update(`${gatewayOrderId}|${gatewayPaymentId}`)
          .digest('hex');
        if (expected !== gatewaySignature) {
          throw new Error('Gateway webhook signature verification failed.');
        }
      }
    }
  }
};

export function getGatewayAdapter(provider) {
  const key = String(provider || 'razorpay').trim().toLowerCase();
  return ADAPTERS[key] || ADAPTERS.generic;
}
