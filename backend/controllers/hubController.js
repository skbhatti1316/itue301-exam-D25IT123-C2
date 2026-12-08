const cache = require("../config/cache");
const Hub = require("../models/Hub");

const HUBS_CACHE_KEY = "hubs:all";

/**
 * Returns all courier hubs, using in-memory node-cache (TTL: 60s).
 * Sets X-Cache header to HIT or MISS.
 */
async function getHubs(req, res, next) {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);

    if (cachedHubs !== undefined) {
      res.set("X-Cache", "HIT");
      return res.status(200).json({
        success: true,
        count: cachedHubs.length,
        hubs: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(HUBS_CACHE_KEY, hubs, 60);

    res.set("X-Cache", "MISS");
    return res.status(200).json({
      success: true,
      count: hubs.length,
      hubs,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Toggles a hub's isOperational flag (agent-only)
 * and invalidates the hubs:all cache entry only after a successful save.
 */
async function toggleHubOperational(req, res, next) {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: "Hub not found.",
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      hub,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getHubs,
  toggleHubOperational,
};
