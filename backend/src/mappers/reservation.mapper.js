function toQrDto(reservation, qrStatus, image) {
  if (!reservation) return null;
  return {
    reservation_id: reservation._id,
    reference_code: reservation.reference_code,
    date: reservation.date,
    start_time: reservation.start_time,
    end_time: reservation.end_time,
    qr_status: qrStatus,
    qr_used_at: reservation.qr_used_at,
    image: image,
  };
}

module.exports = {
  toQrDto,
};
