import nodemailer from 'nodemailer';
import { config } from '../config/env.js';

let transporter = null;
if (config.smtpEnabled) {
  transporter = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASS } : undefined,
  });
}

const money = (cents, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);

/**
 * Sends an email when SMTP is configured. Without SMTP (local development) the message
 * is written to the server console instead, never to an API response.
 */
export async function sendMail({ to, subject, text, html }) {
  if (!transporter) {
    if (!config.isTest) console.info(`[mail:dev] To: ${to}\n  Subject: ${subject}\n  ${text.replace(/\n/g, '\n  ')}`);
    return { delivered: false };
  }
  try {
    await transporter.sendMail({ from: config.MAIL_FROM, to, subject, text, html });
    return { delivered: true };
  } catch (err) {
    console.error('[mail] failed to send:', err.message);
    return { delivered: false };
  }
}

export const sendPasswordResetEmail = (user, link) =>
  sendMail({
    to: user.email,
    subject: 'Reset your LAYLA password',
    text: `Hi ${user.name},\n\nUse this link to reset your password (valid for 30 minutes):\n${link}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hi ${escapeHtml(user.name)},</p><p>Use the link below to reset your password (valid for 30 minutes):</p><p><a href="${link}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });

export const sendOrderConfirmationEmail = (order) =>
  sendMail({
    to: order.contactEmail,
    subject: `Order ${order.orderNumber} confirmed`,
    text: `Thank you for your order!\n\nOrder: ${order.orderNumber}\nTotal: ${money(order.total, order.currency)}\n\nWe'll let you know when it ships.`,
    html: `<h2>Thank you for your order!</h2><p>Order <b>${order.orderNumber}</b></p><p>Total: <b>${money(order.total, order.currency)}</b></p><p>We'll let you know when it ships.</p>`,
  });

export const sendOrderStatusEmail = (order) =>
  sendMail({
    to: order.contactEmail,
    subject: `Order ${order.orderNumber} is now ${order.status.toLowerCase()}`,
    text: `Your order ${order.orderNumber} status changed to ${order.status}.${order.trackingNumber ? `\nTracking number: ${order.trackingNumber}` : ''}`,
  });

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
