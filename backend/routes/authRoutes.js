const express = require("express");
const {
  register,
  login,
  registerAgent,
  loginAgent,
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/agent/register", registerAgent);
router.post("/agent/login", loginAgent);

module.exports = router;
