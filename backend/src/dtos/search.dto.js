class SearchSpacesDto {
  constructor({ date, start, duration } = {}) {
    this.date = String(date || '').trim();
    this.start = String(start || '').trim();
    this.duration = Number(duration);
    this.start_time = new Date(`${this.date}T${this.start}:00.000Z`);
    this.end_time = new Date(this.start_time.getTime() + this.duration * 60 * 60 * 1000);
    this.end = Number.isNaN(this.end_time.getTime())
      ? ''
      : `${String(this.end_time.getUTCHours()).padStart(2, '0')}:${String(
          this.end_time.getUTCMinutes()
        ).padStart(2, '0')}`;
  }
}

module.exports = { SearchSpacesDto };
