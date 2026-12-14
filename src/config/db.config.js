const mongoose = require('mongoose');
const { ATLAS_DB_URL } = require('./serverConfig');

async function connectToDB() {
  if (!ATLAS_DB_URL) throw new Error('ATLAS_DB_URL is required');
  await mongoose.connect(ATLAS_DB_URL);
}

module.exports = connectToDB;
