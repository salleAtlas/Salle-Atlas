function getTransporter() {
  let nodemailer;
  try {
    nodemailer = require('nodemailer');
  } catch (err) {
    return null;
  }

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

async function sendReceiptEmail(reservation, payment, client, customTransporter) {
  if (!client || !client.email) {
    return { sent: false, reason: 'missing_client_email' };
  }

  const transporter = customTransporter || getTransporter();
  if (!transporter) {
    return { sent: false, reason: 'mailer_not_configured' };
  }

  const from = process.env.MAIL_FROM || process.env.EMAIL_FROM || 'no-reply@salleatlas.test';
  const ref = reservation.reference_code || '';
  const amount = payment && payment.amount != null ? payment.amount : reservation.total_amount;
  const dateStr = reservation.date || '';

  const html = `
    <div style="font-family: Arial, sans-serif; color: #222; max-width: 560px; margin: 0 auto;">
      <h2>Reçu de paiement - Salle Atlas</h2>
      <p>Bonjour ${client.full_name || 'Client'},</p>
      <p>Votre paiement a bien été confirmé.</p>
      <table style="width: 100%; border-collapse: collapse; margin-top: 12px;">
        <tr><td style="padding: 6px 0;"><strong>Référence :</strong></td><td>${ref}</td></tr>
        <tr><td style="padding: 6px 0;"><strong>Date :</strong></td><td>${dateStr}</td></tr>
        <tr><td style="padding: 6px 0;"><strong>Montant payé :</strong></td><td>${amount} DT</td></tr>
      </table>
      <p style="margin-top: 16px;">Merci pour votre réservation.</p>
    </div>
  `;

  const info = await transporter.sendMail({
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

  const transporter = customTransporter || getTransporter();
  if (!transporter) {
    return { sent: false, reason: 'mailer_not_configured' };
  }

  const from = process.env.MAIL_FROM || process.env.EMAIL_FROM || 'no-reply@salleatlas.test';
  const ref = reservation.reference_code || '';

  const html = `
    <div style="font-family: Arial, sans-serif; color: #222; max-width: 560px; margin: 0 auto;">
      <h2>Votre QR Code d'accès - Salle Atlas</h2>
      <p>Bonjour ${client.full_name || 'Client'},</p>
      <p>Voici votre QR code pour la réservation <strong>${ref}</strong>.</p>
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

  const info = await transporter.sendMail({
    from,
    to: client.email,
    subject: `Votre QR Code d'accès - ${ref}`,
    html,
    attachments,
  });

  return { sent: true, messageId: info && info.messageId ? info.messageId : null };
}

module.exports = {
  getTransporter,
  sendReceiptEmail,
  sendQrEmail,
};
