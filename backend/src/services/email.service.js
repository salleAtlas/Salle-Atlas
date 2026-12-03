const { transporter, MAIL_FROM } = require('../config/mail.config');
const nodemailer = require('nodemailer');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendPasswordResetEmail(toEmail, firstName, resetUrl) {
  const safeName = firstName ? escapeHtml(firstName.trim()) : 'Client';
  const safeUrl = escapeHtml(resetUrl);

  const mailOptions = {
    from: MAIL_FROM,
    to: toEmail,
    subject: 'Salle Atlas - Password Reset Request',
    text: `Hello ${firstName || 'Client'},\n\nYou requested a password reset for your Salle Atlas account.\nOpen the link below to set a new password (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #222;">
        <h2>Password Reset Request</h2>
        <p>Hello ${safeName},</p>
        <p>You requested a password reset for your <strong>Salle Atlas</strong> account.</p>
        <p>
          <a href="${safeUrl}" style="display: inline-block; padding: 10px 18px; background: #1976d2; color: #fff; text-decoration: none; border-radius: 4px;">
            Reset Password
          </a>
        </p>
        <p>Or copy and paste this link into your browser:</p>
        <p><a href="${safeUrl}">${safeUrl}</a></p>
        <p style="color: #666; font-size: 0.9em;">This link expires in 1 hour. If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
}

function getTransporter() {
  if (process.env.NODE_ENV === 'test') {
    return transporter;
  }

  if (process.env.SMTP_HOST || process.env.SMTP_USER) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'localhost',
      port: Number(process.env.SMTP_PORT) || 1025,
      auth: process.env.SMTP_USER
        ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS || '',
          }
        : undefined,
    });
  }

  return transporter;
}

async function sendReceiptEmail(reservation, payment, client, customTransporter) {
  if (!client || !client.email) {
    return { sent: false, reason: 'missing_client_email' };
  }

  const activeTransporter = customTransporter || getTransporter();
  if (!activeTransporter) {
    return { sent: false, reason: 'mailer_not_configured' };
  }

  const from = process.env.MAIL_FROM || process.env.EMAIL_FROM || MAIL_FROM;
  const ref = reservation.reference_code || '';
  const amount = payment && payment.amount != null ? payment.amount : reservation.total_amount;
  const dateStr = reservation.date || '';
  const clientName =
    client.full_name ||
    [client.first_name, client.last_name].filter(Boolean).join(' ') ||
    'Client';

  const html = `
    <div style="font-family: Arial, sans-serif; color: #222; max-width: 560px; margin: 0 auto;">
      <h2>Reçu de paiement - Salle Atlas</h2>
      <p>Bonjour ${escapeHtml(clientName)},</p>
      <p>Votre paiement a bien été confirmé.</p>
      <table style="width: 100%; border-collapse: collapse; margin-top: 12px;">
        <tr><td style="padding: 6px 0;"><strong>Référence :</strong></td><td>${escapeHtml(ref)}</td></tr>
        <tr><td style="padding: 6px 0;"><strong>Date :</strong></td><td>${escapeHtml(dateStr)}</td></tr>
        <tr><td style="padding: 6px 0;"><strong>Montant payé :</strong></td><td>${escapeHtml(String(amount))} DT</td></tr>
      </table>
      <p style="margin-top: 16px;">Merci pour votre réservation.</p>
    </div>
  `;

  const info = await activeTransporter.sendMail({
    from,
    to: client.email,
    subject: `Reçu de paiement - ${ref}`,
    html,
  });

  return { sent: true, messageId: info && info.messageId ? info.messageId : null };
}

async function sendQrEmail(reservation, client, qrBuffer, customTransporter) {
  if (!client || !client.email) {
    return { sent: false, reason: 'missing_client_email' };
  }

  const activeTransporter = customTransporter || getTransporter();
  if (!activeTransporter) {
    return { sent: false, reason: 'mailer_not_configured' };
  }

  const from = process.env.MAIL_FROM || process.env.EMAIL_FROM || MAIL_FROM;
  const ref = reservation.reference_code || '';
  const clientName =
    client.full_name ||
    [client.first_name, client.last_name].filter(Boolean).join(' ') ||
    'Client';

  const html = `
    <div style="font-family: Arial, sans-serif; color: #222; max-width: 560px; margin: 0 auto;">
      <h2>Votre QR Code d'accès - Salle Atlas</h2>
      <p>Bonjour ${escapeHtml(clientName)},</p>
      <p>Voici votre QR code pour la réservation <strong>${escapeHtml(ref)}</strong>.</p>
      <p>Présentez ce code à l'entrée le jour de votre réservation.</p>
      <img src="cid:reservation-qr" alt="QR Code" style="width: 220px; height: 220px; margin-top: 12px;" />
    </div>
  `;

  const attachments = [];
  if (qrBuffer) {
    attachments.push({
      filename: `qr-${ref || 'reservation'}.png`,
      content: qrBuffer,
      cid: 'reservation-qr',
    });
  }

  const info = await activeTransporter.sendMail({
    from,
    to: client.email,
    subject: `Votre QR Code d'accès - ${ref}`,
    html,
    attachments,
  });

  return { sent: true, messageId: info && info.messageId ? info.messageId : null };
}

module.exports = {
  sendPasswordResetEmail,
  getTransporter,
  sendReceiptEmail,
  sendQrEmail,
};
