const reservationRepository = require('../repositories/reservation.repository');

async function validateEntry(resId, ref) {
  const reservation = await reservationRepository.consumeQr(resId, ref);
  if (reservation) {
    return { valid: true, message: 'Entree validee.', reservation };
  }

  const existing = await reservationRepository.findById(resId);
  if (!existing || existing.reference_code !== ref) {
    return { valid: false, message: 'Reservation introuvable.', reservation: null };
  }

  const message = existing.qr_used
    ? 'QR deja utilise.'
    : `Statut invalide (${existing.status}).`;

  return { valid: false, message, reservation: existing };
}

module.exports = { validateEntry };
