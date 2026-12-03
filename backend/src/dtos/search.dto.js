function parseEquipmentIds(equipments) {
  let rawItems = [];
  if (Array.isArray(equipments)) {
    rawItems = equipments.flatMap((item) => String(item || '').split(','));
  } else if (typeof equipments === 'string') {
    rawItems = equipments.split(',');
  }
  const cleaned = rawItems.map((id) => id.trim()).filter(Boolean);
  return [...new Set(cleaned)];
}

class SearchSpacesDto {
  constructor({ date, start, duration, minCapacity, maxPrice, equipments } = {}) {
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
    this.minCapacity =
      minCapacity !== undefined && minCapacity !== '' && minCapacity !== null
        ? Number(minCapacity)
        : null;
    this.maxPrice =
      maxPrice !== undefined && maxPrice !== '' && maxPrice !== null ? Number(maxPrice) : null;
    this.equipments = parseEquipmentIds(equipments);
  }
}

module.exports = { SearchSpacesDto };
