const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Customer = require("../models/Customer");

function generateAgentId() {
  const timePart = Date.now().toString(36).toUpperCase().slice(-4);
  const randomDigits = crypto.randomInt(1000, 10000);
  return `AGT-${timePart}${randomDigits}`;
}

/**
 * Registers a new customer account.
 * Always forces role = "customer" and ignores any role sent by the client.
 */
async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password ||
      typeof phone !== "string" ||
      !phone.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, and phone are required.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingCustomer = await Customer.findOne({ email: normalizedEmail });

    if (existingCustomer) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    const customer = await Customer.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone.trim(),
      role: "customer",
    });

    return res.status(201).json({
      success: true,
      customer: {
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
        createdAt: customer.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Authenticates an existing customer and issues a 1-hour JWT containing { id, role }.
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const customer = await Customer.findOne({ email: normalizedEmail }).select(
      "+password"
    );

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, customer.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      { id: customer._id.toString(), role: customer.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
    );

    return res.status(200).json({
      success: true,
      token,
      customer: {
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Registers a new delivery agent account.
 * Always forces role = "agent" on the backend and validates duplicate email and agentId.
 */
async function registerAgent(req, res, next) {
  try {
    const { name, email, phone, password, confirmPassword, agentId } =
      req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof phone !== "string" ||
      !phone.trim() ||
      typeof password !== "string" ||
      !password ||
      typeof confirmPassword !== "string" ||
      !confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Full name, email, phone number, password, and confirm password are required.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters.",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Password and confirm password do not match.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingEmail = await Customer.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    let finalAgentId =
      typeof agentId === "string" && agentId.trim()
        ? agentId.trim().toUpperCase()
        : generateAgentId();

    const existingAgentId = await Customer.findOne({ agentId: finalAgentId });
    if (existingAgentId) {
      if (typeof agentId === "string" && agentId.trim()) {
        return res.status(409).json({
          success: false,
          message: "Agent ID is already registered.",
        });
      }
      finalAgentId = generateAgentId();
    }

    const agent = await Customer.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password,
      role: "agent",
      agentId: finalAgentId,
    });

    return res.status(201).json({
      success: true,
      agent: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        role: agent.role,
        agentId: agent.agentId,
        createdAt: agent.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Authenticates a delivery agent account only.
 * Rejects customer accounts with HTTP 403.
 */
async function loginAgent(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const account = await Customer.findOne({ email: normalizedEmail }).select(
      "+password"
    );

    if (!account) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, account.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (account.role !== "agent") {
      return res.status(403).json({
        success: false,
        message:
          "Customer accounts cannot use Agent Login. Please sign in as a Customer.",
      });
    }

    const token = jwt.sign(
      { id: account._id.toString(), role: account.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
    );

    return res.status(200).json({
      success: true,
      token,
      agent: {
        _id: account._id,
        name: account.name,
        email: account.email,
        phone: account.phone,
        role: account.role,
        agentId: account.agentId,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  registerAgent,
  loginAgent,
};
