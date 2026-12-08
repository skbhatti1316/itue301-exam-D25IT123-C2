const crypto = require("crypto");
const mongoose = require("mongoose");
const Hub = require("../models/Hub");
const Parcel = require("../models/Parcel");

const NEXT_VALID_STATUS = {
  booked: "in-transit",
  "in-transit": "out-for-delivery",
  "out-for-delivery": "delivered",
};

function generateTrackingId() {
  const timePart = Date.now().toString(36).toUpperCase();
  const randomPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `SWP-${timePart}-${randomPart}`;
}

/**
 * Books a new parcel for the authenticated customer.
 * Calculates delivery charge and generates trackingId on the server.
 */
async function createParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: "Origin hub not found.",
      });
    }

    const parsedWeight = Number(weightKg);
    const baseCharge = 50 + 20 * parsedWeight;
    const calculatedCharge = Math.round(
      serviceType === "express" ? baseCharge * 1.5 : baseCharge
    );

    const parcel = await Parcel.create({
      trackingId: generateTrackingId(),
      customer: req.user.id,
      originHub: originHubId,
      destinationCity: destinationCity.trim(),
      weightKg: parsedWeight,
      serviceType,
      charge: calculatedCharge,
      status: "booked",
    });

    return res.status(201).json({
      success: true,
      trackingId: parcel.trackingId,
      parcel,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Lists parcels belonging to the authenticated customer, newest first,
 * with populated origin hub details.
 */
async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customer: req.user.id })
      .populate("originHub", "name city isOperational")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Cancels a booked parcel owned by the authenticated customer.
 */
async function cancelParcel(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid parcel ID format.",
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: "Parcel not found.",
      });
    }

    if (parcel.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this parcel.",
      });
    }

    if (parcel.status !== "booked") {
      return res.status(400).json({
        success: false,
        message: "Only parcels with 'booked' status can be cancelled.",
      });
    }

    parcel.status = "cancelled";
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Advances a parcel's status to the next valid checkpoint (agent-only).
 * Allowed sequence: booked -> in-transit -> out-for-delivery -> delivered
 */
async function updateParcelStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid parcel ID format.",
      });
    }

    if (typeof status !== "string" || !status.trim()) {
      return res.status(400).json({
        success: false,
        message: "Target status is required.",
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: "Parcel not found.",
      });
    }

    const expectedNext = NEXT_VALID_STATUS[parcel.status];
    if (!expectedNext || status !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${status}'.`,
      });
    }

    parcel.status = status;
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
