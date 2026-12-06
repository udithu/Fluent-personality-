import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Mail,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  X
} from 'lucide-react';
import { api } from '../api';

export default function CartDrawer({
  copy = {},
  isOpen,
  onClose,
  cart,
  courses = [],
  onUpdateQty,
  onRemove,
  onClearCart,
  user,
  paymentGateway,
  onOpenAuth,
  onOrderSuccess
}) {
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [pendingGateway, setPendingGateway] = useState(null);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [emailInfo, setEmailInfo] = useState(null);

  if (!isOpen) return null;

  const comingSoonIds = new Set(
    cart
      .filter((item) => Boolean(courses.find((c) => c.id === item.id)?.is_coming_soon))
      .map((item) => item.id)
  );
  const hasComingSoonItem = comingSoonIds.size > 0;

  const subtotal = cart.reduce((sum, item) => sum + item.price_inr * item.qty, 0);
  const discount = appliedCoupon
    ? Math.min(
        appliedCoupon.discount_inr || Math.round((subtotal * appliedCoupon.discount_percent) / 100),
        subtotal
      )
    : 0;
  const total = Math.max(0, subtotal - discount);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await api.validateCoupon(couponInput.trim(), subtotal);
      setAppliedCoupon(res);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    }
  };

  const finalizeVerifiedOrder = async (verifyPayload) => {
    const res = await api.verifyPayment(verifyPayload);
    setPendingGateway(null);
    setCompletedOrder(res.order);
    setEmailInfo(res.emailNotification || null);
    onClearCart();
    setAppliedCoupon(null);
    setCouponInput('');
    if (onOrderSuccess) onOrderSuccess(res.order);
  };

  const handleCheckout = async () => {
    setCheckoutError('');
    if (!user) {
      onOpenAuth();
      return;
    }
    setProcessing(true);
    try {
      const itemsPayload = cart.map((item) => ({ courseId: item.id, qty: item.qty }));
      const couponCode = appliedCoupon ? appliedCoupon.code : '';

      if (total === 0) {
        const res = await api.createOrder({
          items: itemsPayload,
          couponCode,
          paymentMethod: 'free_enrollment'
        });
        if (res?.alreadyEnrolled) {
          onClearCart();
          if (onOrderSuccess) onOrderSuccess(null);
          return;
        }
        setCompletedOrder(res.order);
        setEmailInfo(res.emailNotification || null);
        onClearCart();
        if (onOrderSuccess) onOrderSuccess(res.order);
        return;
      }

      const gwOrder = await api.createPaymentOrder({ items: itemsPayload, couponCode });

      if (gwOrder.gatewayMode === 'razorpay_live') {
        if (!window.Razorpay) {
          await new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.async = true;
            script.onload = resolve;
            script.onerror = resolve;
            document.body.appendChild(script);
          });
        }
        if (!window.Razorpay) {
          setCheckoutError('Razorpay checkout script failed to load. Please refresh the page and retry.');
          return;
        }
        const rzp = new window.Razorpay({
          key: gwOrder.keyId,
          amount: gwOrder.amountPaise,
          currency: gwOrder.currency || 'INR',
          name: 'Fluent Personality',
          description: 'Course Enrollment',
          order_id: gwOrder.gatewayOrderId,
          prefill: {
            name: user.name,
            email: user.email,
            contact: user.phone || ''
          },
          theme: { color: '#0B2545' },
          modal: {
            ondismiss: () => {
              setCheckoutError('Payment was cancelled. Your enrollment is not confirmed — click Proceed to Payment to retry.');
            }
          },
          handler: async (response) => {
            try {
              await finalizeVerifiedOrder({
                items: itemsPayload,
                couponCode,
                gatewayMode: 'razorpay_live',
                gatewayOrderId: response.razorpay_order_id,
                gatewayPaymentId: response.razorpay_payment_id,
                gatewaySignature: response.razorpay_signature
              });
            } catch (err) {
              setCheckoutError(err.message || 'Payment verification failed. Enrollment remains unconfirmed.');
            }
          }
        });
        rzp.on('payment.failed', (resp) => {
          setCheckoutError(resp?.error?.description || 'Payment failed. Enrollment remains unconfirmed — please retry.');
        });
        rzp.open();
      } else {
        setPendingGateway({
          ...gwOrder,
          itemsPayload,
          couponCode
        });
      }
    } catch (err) {
      setCheckoutError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmSandboxPayment = async () => {
    if (!pendingGateway) return;
    setProcessing(true);
    setCheckoutError('');
    try {
      await finalizeVerifiedOrder({
        items: pendingGateway.itemsPayload,
        couponCode: pendingGateway.couponCode,
        gatewayMode: 'sandbox',
        gatewayOrderId: pendingGateway.gatewayOrderId,
        gatewayPaymentId: `pay_sandbox_${Date.now()}`
      });
    } catch (err) {
      setCheckoutError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ margin: 0 }}>{copy.cartTitle || 'Your Learning Cart'} ({cart.reduce((a, b) => a + b.qty, 0)})</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close cart">
            <X size={20} />
          </button>
        </div>

        {completedOrder ? (
          <div style={{ textAlign: 'center', padding: '16px 4px' }}>
            <CheckCircle2 size={46} color="var(--emerald)" style={{ margin: '0 auto 10px' }} />
            <h3 style={{ margin: '0 0 6px' }}>Payment & Enrollment Confirmed!</h3>
            <p style={{ color: 'var(--slate)', fontSize: '0.9rem', marginBottom: 14 }}>
              Order <strong>{completedOrder.order_number}</strong> (
              {completedOrder.total_inr === 0 ? 'FREE' : `₹${completedOrder.total_inr.toLocaleString('en-IN')}`}).
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'left', marginBottom: 14 }}>
              {(completedOrder.items || []).map((item, idx) => (
                <div key={idx} style={{ padding: 10, borderRadius: 10, background: 'var(--cream)', border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 4 }}>{item.title}</div>
                  {item.course_link ? (
                    <a
                      href={item.course_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                      style={{ fontSize: '0.78rem', padding: '5px 10px' }}
                    >
                      <ExternalLink size={13} /> {item.course_link_label || 'Open Course Link'}
                    </a>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>Unlocked in My Learning Portal</span>
                  )}
                </div>
              ))}
            </div>

            {emailInfo && (
              <div style={{ background: 'rgba(16, 185, 129, 0.14)', color: 'var(--emerald)', border: '1px solid rgba(16, 185, 129, 0.35)', padding: 10, borderRadius: 10, fontSize: '0.82rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
                <Mail size={16} style={{ flexShrink: 0 }} />
                <span>
                  Confirmation email triggered to <strong>{emailInfo.to}</strong> ({emailInfo.mode === 'smtp_sent' ? 'Sent via SMTP' : 'Logged'}).
                </span>
              </div>
            )}

            <button
              type="button"
              className="btn btn-navy"
              style={{ width: '100%' }}
              onClick={() => {
                setCompletedOrder(null);
                setEmailInfo(null);
                onClose();
              }}
            >
              Open My Learning Portal
            </button>
          </div>
        ) : pendingGateway ? (
          <div style={{ padding: '12px 4px' }}>
            <div className="card" style={{ background: 'var(--cream)', marginBottom: 16 }}>
              <span className="badge badge-amber" style={{ marginBottom: 8 }}>
                {String(pendingGateway.provider || 'razorpay').toUpperCase()} • Sandbox Checkout
              </span>
              <h4 style={{ margin: '0 0 6px' }}>Verify & Complete Payment</h4>
              <p style={{ margin: '0 0 10px', fontSize: '0.86rem', color: 'var(--slate)' }}>
                Gateway Order: <code>{pendingGateway.gatewayOrderId}</code>
              </p>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--navy)' }}>
                Payable: ₹{Number(pendingGateway.amountInr).toLocaleString('en-IN')}
              </div>
            </div>

            {checkoutError && (
              <div style={{ color: 'var(--rose)', fontSize: '0.84rem', marginBottom: 10 }}>{checkoutError}</div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={processing}
                onClick={handleConfirmSandboxPayment}
              >
                <ShieldCheck size={16} />
                <span>{processing ? 'Verifying Payment...' : `Pay ₹${Number(pendingGateway.amountInr).toLocaleString('en-IN')} & Unlock Courses`}</span>
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={processing}
                onClick={() => {
                  setPendingGateway(null);
                  setCheckoutError('Payment cancelled. Enrollment remains unconfirmed until payment is completed.');
                }}
              >
                Cancel Payment & Back to Cart
              </button>
            </div>
          </div>
        ) : cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 12px', color: 'var(--slate)' }}>
            <p>{copy.cartEmpty || 'Your cart is empty. Explore Paid or Free courses to begin.'}</p>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              {copy.cartBrowseBtn || 'Browse Courses'}
            </button>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, overflowY: 'auto', marginBottom: 16 }}>
              {cart.map((item) => {
                const isItemComingSoon = comingSoonIds.has(item.id);
                return (
                <div key={item.id} style={{ padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span>{item.title}</span>
                      {isItemComingSoon && <span className="badge badge-amber">Coming Soon</span>}
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => onRemove(item.id)} aria-label="Remove item">
                      <Trash2 size={15} color="var(--rose)" />
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--white)', borderRadius: 8, border: '1px solid var(--border)', padding: '2px 6px' }}>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ padding: 4 }} onClick={() => onUpdateQty(item.id, item.qty - 1)}>
                        <Minus size={13} />
                      </button>
                      <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{item.qty}</span>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ padding: 4 }} onClick={() => onUpdateQty(item.id, item.qty + 1)}>
                        <Plus size={13} />
                      </button>
                    </div>
                    <strong>{item.price_inr === 0 ? 'FREE' : `₹${(item.price_inr * item.qty).toLocaleString('en-IN')}`}</strong>
                  </div>
                </div>
                );
              })}
            </div>

            {subtotal > 0 && (
              <form onSubmit={handleApplyCoupon} style={{ marginBottom: 14 }}>
                <label className="label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Tag size={14} /> Have a Promo Code? (Try <code>FLUENT20</code>)
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter FLUENT20"
                  />
                  <button type="submit" className="btn btn-navy btn-sm">
                    Apply
                  </button>
                </div>
                {couponError && <div style={{ color: 'var(--rose)', fontSize: '0.8rem', marginTop: 4 }}>{couponError}</div>}
                {appliedCoupon && (
                  <div style={{ color: 'var(--emerald)', fontSize: '0.82rem', fontWeight: 700, marginTop: 4 }}>
                    ✓ {appliedCoupon.code} applied ({appliedCoupon.discount_percent}% off)
                  </div>
                )}
              </form>
            )}

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.92rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--slate)' }}>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--emerald)' }}>
                  <span>Coupon Discount</span>
                  <span>- ₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: 800 }}>
                <span>Total Payable</span>
                <span>{total === 0 ? 'FREE (₹0)' : `₹${total.toLocaleString('en-IN')}`}</span>
              </div>
            </div>

            {checkoutError && (
              <div style={{ color: 'var(--rose)', fontSize: '0.84rem', marginBottom: 10 }}>{checkoutError}</div>
            )}

            {total > 0 && !paymentGateway?.configured && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(244, 63, 94, 0.12)',
                  border: '1px solid var(--rose)',
                  color: 'var(--rose)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  marginBottom: 10
                }}
              >
                Payment gateway is not configured yet. Please add an active gateway in Admin settings.
              </div>
            )}

            {hasComingSoonItem && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid var(--amber)',
                  color: 'var(--amber-hover)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  marginBottom: 10
                }}
              >
                One or more courses in your cart are marked Coming Soon. Remove them to proceed with checkout.
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={processing || hasComingSoonItem || (total > 0 && !paymentGateway?.configured)}
              onClick={handleCheckout}
            >
              <CreditCard size={17} />
              <span>
                {processing
                  ? 'Initializing Gateway...'
                  : user
                  ? total === 0
                    ? 'Complete Free Enrollment'
                    : `Proceed to Payment • ₹${total.toLocaleString('en-IN')}`
                  : 'Login / Register to Checkout'}
              </span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: '0.76rem', color: 'var(--slate)', marginTop: 10 }}>
              <ShieldCheck size={14} /> Verified Payment Gateway & Instant Portal Access
            </div>
          </>
        )}
      </div>
    </div>
  );
}
