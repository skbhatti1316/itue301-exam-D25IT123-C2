const mongoose = require("mongoose");
const Hub = require("../models/Hub");

/**
 * Returns all courier hubs from MongoDB.
 */
async function getHubs(req, res, next) {
  try {
    const hubs = await Hub.find().sort({ name: 1 });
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
 * Toggles a hub's isOperational flag (agent-only).
 */
async function toggleHubOperational(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid hub ID format.",
      });
    }

    const hub = await Hub.findById(id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: "Hub not found.",
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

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
