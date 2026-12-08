const mongoose = require("mongoose");

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    originHub: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hub",
      required: true,
    },
    destinationCity: {
      type: String,
      required: [true, "Destination city is required"],
      trim: true,
    },
    weightKg: {
      type: Number,
      required: [true, "Weight in kg is required"],
      min: [0.1, "Weight must be greater than 0"],
    },
    serviceType: {
      type: String,
      enum: ["standard", "express"],
      required: [true, "Service type is required"],
    },
    charge: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: [
        "booked",
        "in-transit",
        "out-for-delivery",
        "delivered",
        "cancelled",
      ],
      default: "booked",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Parcel", parcelSchema);
