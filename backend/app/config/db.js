const dns = require('node:dns');

// Fix MongoDB Atlas SRV DNS resolution issue
dns.setServers(['8.8.8.8', '8.8.4.4']);

const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the URI from environment variables.
 * Supports local MongoDB and MongoDB Atlas.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error(
      'MONGO_URI is not defined in environment variables'
    );
  }

  const conn = await mongoose.connect(mongoUri);

  console.log(
    `MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
  );

  return conn;
};

module.exports = connectDB;