const crypto = require("crypto");
const parcelEvents = require("../events/parcelEvents");
const Customer = require("../models/Customer");
const Hub = require("../models/Hub");
const Parcel = require("../models/Parcel");

const FLOW = ["booked", "in-transit", "out-for-delivery", "delivered"];

function generateTrackingId() {
  const randomDigits = crypto.randomInt(1000, 10000);
  return `SP${Date.now()}${randomDigits}`;
}

/**
 * Books a new parcel for the authenticated customer.
 * Validates origin hub existence and operational status, calculates charge
 * on the server, and generates a unique trackingId.
 */
async function createParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(400).json({
        success: false,
        message: "Origin hub does not exist.",
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: "Selected origin hub is currently inactive.",
      });
    }

    const parsedWeight = Number(weightKg);
    const baseCharge = 50 + 20 * parsedWeight;
    const calculatedCharge = Math.round(
      serviceType === "express" ? baseCharge * 1.5 : baseCharge
    );

    let parcel = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        parcel = await Parcel.create({
          trackingId: generateTrackingId(),
          customerId: req.user.id,
          originHubId: hub._id,
          destinationCity: destinationCity.trim(),
          weightKg: parsedWeight,
          serviceType,
          charge: calculatedCharge,
          status: "booked",
        });
        break;
      } catch (err) {
        const isTrackingCollision =
          err.code === 11000 && err.keyPattern && err.keyPattern.trackingId;
        if (!isTrackingCollision || attempt === 2) {
          throw err;
        }
      }
    }

    const customer = await Customer.findById(req.user.id).select("email");

    // Emit asynchronously without blocking the HTTP 201 response
    parcelEvents.emit("parcel-booked", {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : "",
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
 * Lists all parcels for agents, newest first, with optional trackingId search
 * and populated customer + originHub details (no password fields).
 */
async function getAllParcels(req, res, next) {
  try {
    const filter = {};
    if (
      typeof req.query.trackingId === "string" &&
      req.query.trackingId.trim()
    ) {
      const escaped = req.query.trackingId
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.trackingId = { $regex: escaped, $options: "i" };
    }

    const parcels = await Parcel.find(filter)
      .populate("customerId", "name email phone")
      .populate("originHubId", "name city")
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
 * Lists parcels belonging to the authenticated customer, newest first,
 * with originHubId populated (name and city only).
 */
async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .populate("originHubId", "name city")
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
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: "Parcel not found.",
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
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
 * Advances a parcel's status forward by exactly one step (agent-only).
 * Allowed sequence: booked -> in-transit -> out-for-delivery -> delivered
 */
async function updateParcelStatus(req, res, next) {
  try {
    const { status } = req.body || {};

    if (typeof status !== "string" || !status.trim()) {
      return res.status(400).json({
        success: false,
        message: "Target status is required.",
      });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: "Parcel not found.",
      });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    const requestedIndex = FLOW.indexOf(status);

    if (
      currentIndex === -1 ||
      currentIndex === FLOW.length - 1 ||
      requestedIndex !== currentIndex + 1
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${status}'.`,
      });
    }

    parcel.status = status;
    await parcel.save();
    await parcel.populate("customerId", "name email phone");
    await parcel.populate("originHubId", "name city");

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
  getAllParcels,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
