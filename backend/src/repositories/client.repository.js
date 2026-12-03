const Client = require('../models/client.model');

async function findByEmail(email) {
  return Client.findOne({ email });
}

async function findById(id) {
  return Client.findById(id);
}

async function create(data) {
  return Client.create(data);
}

async function saveResetToken(clientId, hashedToken, expiresAt) {
  return Client.findByIdAndUpdate(
    clientId,
    {
      reset_token: hashedToken,
      reset_token_expires: expiresAt,
    },
    { new: true }
  );
}

async function findByValidResetToken(hashedToken) {
  return Client.findOne({
    reset_token: hashedToken,
    reset_token_expires: { $gt: new Date() },
  });
}

async function updatePasswordAndClearResetToken(clientId, passwordHash) {
  return Client.findByIdAndUpdate(
    clientId,
    {
      password_hash: passwordHash,
      reset_token: null,
      reset_token_expires: null,
    },
    { new: true }
  );
}

module.exports = {
  findByEmail,
  findById,
  create,
  saveResetToken,
  findByValidResetToken,
  updatePasswordAndClearResetToken,
};
