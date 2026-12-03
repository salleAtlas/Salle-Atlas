const { SearchSpacesDto } = require('../../dtos/search.dto');
const availabilityService = require('../../services/availability.service');

async function getAvailableSpaces(req, res, next) {
  try {
    const dto = req.searchDto || new SearchSpacesDto(req.query);
    const result = await availabilityService.findAvailableSpaces(dto);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getRoomDetails(req, res, next) {
  try {
    const room = await availabilityService.getRoomDetails(req.params.id);
    return res.status(200).json({ room });
  } catch (err) {
    return next(err);
  }
}

async function getPublicSettings(req, res, next) {
  try {
    const settings = await availabilityService.getPublicOperatingSettings();
    return res.status(200).json({ settings });
  } catch (err) {
    return next(err);
  }
}

async function listActiveEquipments(req, res, next) {
  try {
    const equipments = await availabilityService.listActiveEquipments();
    return res.status(200).json({ equipments });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAvailableSpaces,
  getRoomDetails,
  getPublicSettings,
  listActiveEquipments,
};
