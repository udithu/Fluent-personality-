import nodemailer from 'nodemailer';
import { queryAll, runSql } from '../db.js';

async function getStoredEmailConfig() {
  const rows = await queryAll(
    "SELECT `key`, `value` FROM site_settings WHERE `key` IN ('email_enabled','smtp_host','smtp_port','smtp_user','smtp_pass','smtp_from')"
  );
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    enabled: map.email_enabled !== 'false',
    host: map.smtp_host || process.env.SMTP_HOST || '',
    port: Number(map.smtp_port || process.env.SMTP_PORT || 587),
    user: map.smtp_user || process.env.SMTP_USER || '',
    pass: map.smtp_pass || process.env.SMTP_PASS || '',
    from: map.smtp_from || process.env.SMTP_FROM || ''
  };
}

function buildOrderEmailHtml({ user, order }) {
  const portalUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/my-learning`;
  const itemsHtml = order.items
    .map(
      (i) =>
        `<tr>
          <td style="padding:10px;border-bottom:1px solid #E2E8F0;font-weight:600;color:#0B2545;">
            ${i.title}
            ${
              i.course_link
                ? `<div style="margin-top:4px;font-size:12px;"><a href="${i.course_link}" style="color:#D97706;">${i.course_link_label || 'Access Course Link'}</a></div>`
                : ''
            }
          </td>
          <td style="padding:10px;border-bottom:1px solid #E2E8F0;text-align:right;color:#0B2545;">${
            i.price_inr === 0 ? 'FREE' : `₹${Number(i.price_inr).toLocaleString('en-IN')}`
          }</td>
        </tr>`
    )
    .join('');

  return `
    <div style="font-family:Arial,sans-serif;background:#FAF8F5;padding:24px;color:#0B2545;">
      <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
        <div style="background:#0B2545;color:#FFFFFF;padding:24px;text-align:center;">
          <h1 style="margin:0;font-size:22px;color:#F59E0B;">Fluent Personality</h1>
          <p style="margin:6px 0 0;font-size:13px;color:#CBD5E1;">Think Better, Speak Better, Become Better.</p>
        </div>
        <div style="padding:24px;">
          <h2 style="margin-top:0;">Welcome aboard, ${user.name}!</h2>
          <p style="color:#475569;line-height:1.6;">
            Your enrollment is confirmed. Below is your official order summary and instant access details.
          </p>
          <p style="font-size:14px;"><strong>Order Number:</strong> ${order.order_number}</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0;">
            <thead>
              <tr style="background:#FAF8F5;">
                <th style="padding:10px;text-align:left;font-size:13px;">Course</th>
                <th style="padding:10px;text-align:right;font-size:13px;">Amount</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <p style="text-align:right;font-size:16px;font-weight:bold;">
            Total Paid: ${order.total_inr === 0 ? '₹0 (Free Enrollment)' : `₹${Number(order.total_inr).toLocaleString('en-IN')}`}
          </p>
          <div style="margin:24px 0;text-align:center;">
            <a href="${portalUrl}" style="display:inline-block;background:#F59E0B;color:#0B2545;padding:12px 24px;border-radius:8px;font-weight:bold;text-decoration:none;">
              Open My Learning Portal
            </a>
          </div>
          <p style="font-size:12px;color:#475569;">
            Login Email: ${user.email}<br/>
            Need help? Reply to this email or visit our Contact Us page.
          </p>
        </div>
      </div>
    </div>
  `;
}

export async function sendPurchaseConfirmationEmail({ user, order }) {
  const subject = `Enrollment Confirmed (${order.order_number}) — Fluent Personality`;
  const html = buildOrderEmailHtml({ user, order });
  const cfg = await getStoredEmailConfig();

  if (!cfg.enabled) {
    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [user.email, subject, order.order_number, 'disabled_by_admin']
    );
    return { sent: false, mode: 'disabled_by_admin', to: user.email, subject };
  }

  const hasSmtp = Boolean(cfg.host && cfg.user && cfg.pass);

  if (!hasSmtp) {
    console.log(`[Email Service - Sandbox Log] To: ${user.email} | Subject: ${subject}`);
    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [user.email, subject, order.order_number, 'sandbox_logged']
    );
    return { sent: true, mode: 'sandbox_logged', to: user.email, subject };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: {
        user: cfg.user,
        pass: cfg.pass
      }
    });

    await transporter.sendMail({
      from: cfg.from || `"Fluent Personality" <${cfg.user}>`,
      to: user.email,
      subject,
      html
    });

    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [user.email, subject, order.order_number, 'smtp_sent']
    );
    return { sent: true, mode: 'smtp_sent', to: user.email, subject };
  } catch (err) {
    console.error('SMTP send error:', err);
    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [user.email, subject, order.order_number, `failed: ${err.message}`]
    );
    return { sent: false, mode: 'error', error: err.message };
  }
}

export async function sendInquiryForwardEmail({ inquiry, forwardTo }) {
  const to = String(forwardTo || '').trim();
  if (!to) {
    return { sent: false, mode: 'no_forward_email', to: '' };
  }

  const label = inquiry.inquiry_type === 'quick_join' ? 'Direct Batch Join Request' : 'Website Inquiry';
  const subject = `[Fluent Personality] New ${label} from ${inquiry.name || inquiry.phone}`;
  const html = `
    <div style="font-family:Arial,sans-serif;background:#FAF8F5;padding:24px;color:#0B2545;">
      <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
        <div style="background:#0B2545;color:#FFFFFF;padding:20px 24px;">
          <h2 style="margin:0;font-size:18px;color:#F59E0B;">New ${label}</h2>
          <p style="margin:4px 0 0;font-size:12px;color:#CBD5E1;">Forwarded automatically from Fluent Personality Admin</p>
        </div>
        <div style="padding:22px 24px;font-size:14px;line-height:1.6;">
          <p><strong>Name:</strong> ${inquiry.name || '—'}</p>
          <p><strong>Phone:</strong> ${inquiry.phone || '—'}</p>
          <p><strong>Email:</strong> ${inquiry.email || '—'}</p>
          ${inquiry.course_interest ? `<p><strong>Course Interest:</strong> ${inquiry.course_interest}</p>` : ''}
          ${inquiry.subject ? `<p><strong>Subject:</strong> ${inquiry.subject}</p>` : ''}
          ${inquiry.message ? `<p><strong>Message:</strong><br/>${String(inquiry.message).replace(/\n/g, '<br/>')}</p>` : ''}
        </div>
      </div>
    </div>
  `;

  const cfg = await getStoredEmailConfig();
  const hasSmtp = Boolean(cfg.host && cfg.user && cfg.pass);
  const refTag = `INQ-${inquiry.id || Date.now()}`;

  if (!hasSmtp) {
    console.log(`[Email Service - Sandbox Inquiry Forward] To: ${to} | Subject: ${subject}`);
    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [to, subject, refTag, 'smtp_not_configured']
    );
    return { sent: false, mode: 'smtp_not_configured', to, subject };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: {
        user: cfg.user,
        pass: cfg.pass
      }
    });

    await transporter.sendMail({
      from: cfg.from || `"Fluent Personality" <${cfg.user}>`,
      to,
      replyTo: inquiry.email || undefined,
      subject,
      html
    });

    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [to, subject, refTag, 'smtp_sent']
    );
    return { sent: true, mode: 'smtp_sent', to, subject };
  } catch (err) {
    console.error('Inquiry forward SMTP error:', err);
    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [to, subject, refTag, `failed: ${err.message}`]
    );
    return { sent: false, mode: 'error', to, error: err.message };
  }
}

export async function sendPasswordResetOtpEmail({ user, otp }) {
  const to = user.email;
  const subject = `Password Reset OTP (${otp}) — Fluent Personality`;
  const refTag = `OTP-${user.id || Date.now()}`;
  const html = `
    <div style="font-family:Arial,sans-serif;background:#FAF8F5;padding:24px;color:#0B2545;">
      <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
        <div style="background:#0B2545;color:#FFFFFF;padding:20px;text-align:center;">
          <h1 style="margin:0;font-size:20px;color:#F59E0B;">Fluent Personality</h1>
          <p style="margin:4px 0 0;font-size:12px;color:#CBD5E1;">Password Reset Verification</p>
        </div>
        <div style="padding:24px;">
          <p style="margin-top:0;">Hi <strong>${user.name || 'Learner'}</strong>,</p>
          <p style="color:#475569;line-height:1.55;">Use the 6-digit OTP below to reset your Fluent Personality password. This code is valid for <strong>15 minutes</strong>.</p>
          <div style="margin:20px 0;padding:16px;text-align:center;background:#FAF8F5;border:2px dashed #F59E0B;border-radius:12px;">
            <span style="font-size:30px;font-weight:800;letter-spacing:6px;color:#0B2545;">${otp}</span>
          </div>
          <p style="font-size:12px;color:#64748B;margin-bottom:0;">If you did not request a password reset, you can safely ignore this email.</p>
        </div>
      </div>
    </div>
  `;

  const cfg = await getStoredEmailConfig();
  const hasSmtp = Boolean(cfg.host && cfg.user && cfg.pass);
  if (!cfg.enabled || !hasSmtp) {
    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [to, subject, refTag, !cfg.enabled ? 'disabled_by_admin' : 'smtp_not_configured']
    );
    return { sent: false, mode: !cfg.enabled ? 'disabled' : 'smtp_not_configured' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: { user: cfg.user, pass: cfg.pass }
    });
    await transporter.sendMail({
      from: cfg.from || `"Fluent Personality" <${cfg.user}>`,
      to,
      subject,
      html
    });
    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [to, subject, refTag, 'smtp_sent']
    );
    return { sent: true, mode: 'smtp_sent' };
  } catch (err) {
    console.error('Password reset OTP SMTP error:', err.message);
    await runSql(
      'INSERT INTO email_logs (to_email, subject, order_number, status) VALUES (?, ?, ?, ?)',
      [to, subject, refTag, `failed: ${err.message}`]
    );
    return { sent: false, mode: 'error', error: err.message };
  }
}
