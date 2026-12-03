const Payment = require('../models/payment.model');

async function upsertPaymentForReservation(reservationId, data) {
  return Payment.findOneAndUpdate(
    { reservation_id: reservationId },
    { $set: data },
    { upsert: true, new: true }
  );
}

async function findByStripeSessionId(sessionId) {
  return Payment.findOne({ stripe_session_id: sessionId });
}

async function findByReservationId(reservationId) {
  return Payment.findOne({ reservation_id: reservationId });
}

async function updateByStripeSessionId(sessionId, updates) {
  return Payment.findOneAndUpdate(
    { stripe_session_id: sessionId },
    { $set: updates },
    { new: true }
  );
}

module.exports = {
  upsertPaymentForReservation,
  findByStripeSessionId,
  findByReservationId,
  updateByStripeSessionId,
};
