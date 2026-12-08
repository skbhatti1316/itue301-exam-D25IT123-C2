require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const requestLogger = require("./middleware/requestLogger");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const authRoutes = require("./routes/authRoutes");
const hubRoutes = require("./routes/hubRoutes");
const parcelRoutes = require("./routes/parcelRoutes");

// Register background event listeners once at server startup
require("./listeners/notificationListener");

const app = express();

// 1. Global request logger
app.use(requestLogger);

// 2. CORS and JSON body parser
app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "SwiftParcel API is running!",
  });
});

// 3-5. Register API v1 routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/hubs", hubRoutes);
app.use("/api/v1/parcels", parcelRoutes);

// 6. 404 handler for unknown routes
app.use(notFoundHandler);

// 7. Global error handler (must be registered last)
app.use(errorHandler);

const startServer = async () => {
  await connectDB();

  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
};

startServer();
