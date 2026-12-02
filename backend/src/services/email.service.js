const { transporter, MAIL_FROM } = require('../config/mail.config');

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

module.exports = {
  sendPasswordResetEmail,
};
