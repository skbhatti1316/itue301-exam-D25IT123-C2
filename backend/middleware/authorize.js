/**
 * Role-based authorization middleware factory.
 * Allows access only if req.user.role is included in allowed roles.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Insufficient permissions.",
      });
    }

    return next();
  };
}

module.exports = authorize;
