const EventEmitter = require("events");

class ParcelEvents extends EventEmitter {}

// Export one shared EventEmitter instance for the backend process
const parcelEvents = new ParcelEvents();

module.exports = parcelEvents;
