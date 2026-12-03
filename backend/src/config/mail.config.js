require('dotenv').config();
const nodemailer = require('nodemailer');

const MAIL_HOST = process.env.MAIL_HOST || 'sandbox.smtp.mailtrap.io';
const MAIL_PORT = Number(process.env.MAIL_PORT) || 2525;
const MAIL_USER = process.env.MAIL_USER || '';
const MAIL_PASS = process.env.MAIL_PASS || '';
const MAIL_FROM = process.env.MAIL_FROM || '"Salle Atlas" <no-reply@salle-atlas.local>';

function createTransporter() {
  if (process.env.NODE_ENV === 'test' || !MAIL_USER || !MAIL_PASS) {
    return nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return nodemailer.createTransport({
    host: MAIL_HOST,
    port: MAIL_PORT,
    auth: {
      user: MAIL_USER,
      pass: MAIL_PASS,
    },
  });
}

const transporter = createTransporter();

module.exports = {
  transporter,
  createTransporter,
  MAIL_FROM,
};
