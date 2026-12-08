const parcelEvents = require("../events/parcelEvents");

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Simulates an asynchronous 2-second SMS notification when a parcel is booked.
 * Errors are caught and logged so background failures never crash the server.
 */
async function handleParcelBooked(payload) {
  try {
    const { trackingId, destinationCity, email } = payload || {};

    if (!trackingId) {
      throw new Error("Missing trackingId in parcel-booked event payload.");
    }

    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | trackingId=${trackingId} | destination=${destinationCity} | email=${email}`
    );

    await delay(2000);

    console.log(
      `[NOTIFY] done | ${new Date().toISOString()} | trackingId=${trackingId} | SMS sent to ${email}`
    );
  } catch (error) {
    console.error(
      `[NOTIFY] error | ${new Date().toISOString()} | ${error.message}`
    );
  }
}

parcelEvents.on("parcel-booked", handleParcelBooked);

parcelEvents.on("error", (error) => {
  console.error(
    `[NOTIFY] emitter error | ${new Date().toISOString()} | ${error.message}`
  );
});

module.exports = { handleParcelBooked };
