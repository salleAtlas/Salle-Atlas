const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const env = require('../config/env.config');
const reservationRepository = require('../repositories/reservation.repository');
const { ReservationStatus } = require('../models/enums');
const { toQrDto } = require('../mappers/reservation.mapper');

function makeError(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function getQrStatus(reservation) {
  if (reservation.qr_used) return 'USED';
  if (new Date(reservation.end_time) < new Date()) return 'EXPIRED';
  return 'VALID';
}

async function getConfirmedReservation(reservationId, clientId) {
  const reservation = await reservationRepository.findById(reservationId);
  if (!reservation || String(reservation.client_id) !== String(clientId)) {
    throw makeError('Reservation introuvable.', 404);
  }
  if (reservation.status !== ReservationStatus.CONFIRMED) {
    throw makeError('Le QR code est disponible seulement apres le paiement.', 400);
  }
  return reservation;
}

async function getToken(reservation) {
  if (reservation.qr_token) return reservation.qr_token;
  const token = jwt.sign(
    { res_id: String(reservation._id), ref: reservation.reference_code },
    env.QR_JWT_SECRET
  );
  await reservationRepository.saveQrToken(reservation._id, token);
  return token;
}

async function generateQr(reservationId, clientId) {
  const reservation = await getConfirmedReservation(reservationId, clientId);
  const token = await getToken(reservation);
  const image = await QRCode.toDataURL(token);
  return toQrDto(reservation, getQrStatus(reservation), image);
}

async function getQrPng(reservationId, clientId) {
  const reservation = await getConfirmedReservation(reservationId, clientId);
  const token = await getToken(reservation);
  const png = await QRCode.toBuffer(token, { width: 400 });
  return { png, reference: reservation.reference_code };
}

async function getQrPdf(reservationId, clientId) {
  const { png, reference } = await getQrPng(reservationId, clientId);
  const reservation = await reservationRepository.findById(reservationId);

  const pdf = await new Promise(function (resolve) {
    const doc = new PDFDocument();
    const chunks = [];
    doc.on('data', function (chunk) {
      chunks.push(chunk);
    });
    doc.on('end', function () {
      resolve(Buffer.concat(chunks));
    });
    doc.fontSize(22).text('Salle Atlas', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text('Reference : ' + reference);
    doc.text('Date : ' + reservation.date);
    doc.text('Debut : ' + new Date(reservation.start_time).toLocaleString('fr-FR'));
    doc.text('Fin : ' + new Date(reservation.end_time).toLocaleString('fr-FR'));
    doc.moveDown();
    doc.image(png, { width: 250 });
    doc.end();
  });

  return { pdf, reference };
}

async function validateEntry(resId, ref) {
  const consumed = await reservationRepository.consumeQrAtomically(resId, ref, new Date());
  if (consumed) {
    return { valid: true, message: 'Entree validee.', reservation: consumed };
  }

  const existing = await reservationRepository.findByIdPopulated(resId);
  if (!existing || existing.reference_code !== ref) {
    return { valid: false, message: 'Reservation introuvable.', reservation: null };
  }

  if (existing.status !== ReservationStatus.CONFIRMED) {
    return {
      valid: false,
      message: `Statut invalide (${existing.status}).`,
      reservation: existing,
    };
  }

  if (existing.qr_used) {
    return { valid: false, message: 'QR deja utilise.', reservation: existing };
  }

  return { valid: false, message: 'Entree refusee.', reservation: existing };
}

module.exports = {
  getQrStatus,
  generateQr,
  getQrPng,
  getQrPdf,
  validateEntry,
};
