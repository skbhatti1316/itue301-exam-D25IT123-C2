/**
 * 404 handler for unmatched routes.
 */
function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Global error handler registered last in server.js.
 * Maps Mongoose and request errors to structured JSON without stack traces.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Handle malformed JSON request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload.",
    });
  }

  // Handle MongoDB duplicate key errors (code 11000)
  if (err.code === 11000) {
    const duplicateField = err.keyPattern
      ? Object.keys(err.keyPattern)[0]
      : null;

    let message = "Duplicate resource already exists.";
    if (duplicateField === "email") {
      message = "Email already exists.";
    } else if (duplicateField === "trackingId") {
      message = "Tracking ID already exists.";
    } else if (duplicateField) {
      message = `${duplicateField} already exists.`;
    }

    return res.status(409).json({
      success: false,
      message,
    });
  }

  // Handle Mongoose schema validation errors
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors,
    });
  }

  // Handle Mongoose invalid ObjectId CastError
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid MongoDB ID supplied.",
    });
  }

  // Handle JWT errors
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode < 500 && err.message ? err.message : "Internal server error.";

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
