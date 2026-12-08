const NodeCache = require("node-cache");

// Shared in-memory cache instance with 60-second standard TTL
const cache = new NodeCache({ stdTTL: 60 });

module.exports = cache;
