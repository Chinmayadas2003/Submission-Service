const Redis = require("ioredis");
const ServerConfig = require("./serverConfig");

const redisConfig = {
  port: ServerConfig.REDIS_PORT,
  host: ServerConfig.REDIS_HOST,
  ...(ServerConfig.REDIS_PASSWORD ? { password: ServerConfig.REDIS_PASSWORD } : {}),
  ...(ServerConfig.REDIS_TLS ? { tls: {} } : {}),
  maxRetriesPerRequest: null,
};

const redisConnection = ServerConfig.REDIS_URL
  ? new Redis(ServerConfig.REDIS_URL, { maxRetriesPerRequest: null })
  : new Redis(redisConfig);

module.exports = redisConnection;
