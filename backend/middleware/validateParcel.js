const mongoose = require("mongoose");

/**
 * Validates POST /api/v1/parcels request body before any database call.
 */
function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};

  if (!originHubId || !mongoose.Types.ObjectId.isValid(originHubId)) {
    return res.status(400).json({
      success: false,
      message: "Valid originHubId is required.",
    });
  }

  if (typeof destinationCity !== "string" || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: "destinationCity must be a non-empty string.",
    });
  }

  const parsedWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === "" ||
    typeof weightKg === "boolean" ||
    !Number.isFinite(parsedWeight) ||
    parsedWeight <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "weightKg must be a valid positive number.",
    });
  }

  if (serviceType !== "standard" && serviceType !== "express") {
    return res.status(400).json({
      success: false,
      message: "serviceType must be either 'standard' or 'express'.",
    });
  }

  return next();
}

module.exports = validateParcel;
