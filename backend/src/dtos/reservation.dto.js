class CreateReservationDto {
  constructor({ space_id, space_type, start_time, end_time, number_of_people } = {}) {
    this.space_id = String(space_id || '').trim();
    this.space_type = String(space_type || '').trim();
    this.start_time = start_time;
    this.end_time = end_time;
    this.number_of_people = Number(number_of_people);
  }
}

class ListClientReservationsDto {
  constructor({ status } = {}) {
    const normalized = status ? String(status).trim().toLowerCase() : 'upcoming';
    this.status = normalized || 'upcoming';
  }
}

module.exports = {
  CreateReservationDto,
  ListClientReservationsDto,
};
