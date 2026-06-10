const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "amsoft_jwt_secret_2026";
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
const ADMIN_PASS = process.env.ADMIN_PASS || "admin123";

/**
 * Normalizes phone numbers to Moroccan format (+212)
 */
const normalizePhone = (p) => {
  if (!p) return "";
  let digits = p.replace(/\D/g, "");
  if (digits.startsWith("212") && digits.length > 9) return "+" + digits;
  if (digits.startsWith("0")) return "+212" + digits.substring(1);
  return "+212" + digits;
};

/**
 * Signs a JWT token
 */
const signToken = (payload) => jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });

// ── REGISTER ──
exports.register = async (req, res) => {
  console.log("-> Register Request:", req.body);
  try {
    const { firstname, lastname, email, phone, password } = req.body;

    if (!firstname || !lastname || !email || !phone || !password) {
      return res.status(400).json({ message: "Veuillez remplir tous les champs." });
    }

    const nEmail = email.toLowerCase();
    const nPhone = normalizePhone(phone);

    const exists = await User.findOne({ $or: [{ email: nEmail }, { phone: nPhone }] });
    if (exists) {
      return res.status(400).json({ message: "Compte déjà existant avec cet e-mail ou téléphone." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      firstname, lastname, email: nEmail, phone: nPhone,
      password: hashedPassword,
      verified: true,
    });

    const token = signToken({ id: user._id, username: `${user.firstname} ${user.lastname}`, isAdmin: false });
    res.json({ success: true, token, user: { id: user._id, username: `${user.firstname} ${user.lastname}`, isAdmin: false } });
  } catch (err) {
    console.error("Register Error:", err);
    res.status(500).json({ message: "Erreur serveur lors de l'inscription." });
  }
};

// ── LOGIN ──
exports.login = async (req, res) => {
  console.log("-> Login Request:", req.body);
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ message: "Identifiants manquants." });
    }

    let query = {};
    if (identifier.includes("@")) {
      query.email = identifier.toLowerCase();
    } else {
      query.phone = normalizePhone(identifier);
    }

    const user = await User.findOne(query);
    if (!user) {
      return res.status(401).json({ message: "Identifiants incorrects." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Identifiants incorrects." });
    }

    const token = signToken({ id: user._id, username: `${user.firstname} ${user.lastname}`, isAdmin: false });
    res.json({ success: true, token, user: { id: user._id, username: `${user.firstname} ${user.lastname}`, isAdmin: false } });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Erreur serveur lors de la connexion." });
  }
};

// ── ADMIN LOGIN ──
exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (email && email.toLowerCase() === ADMIN_EMAIL && password === ADMIN_PASS) {
      const token = signToken({ id: "admin", username: "Administrateur", isAdmin: true });
      return res.json({ success: true, token, user: { id: "admin", username: "Administrateur", isAdmin: true } });
    }
    res.status(401).json({ message: "Accès administration refusé." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur admin." });
  }
};

// ── GET ME ──
exports.getMe = (req, res) => {
  res.json({ success: true, user: req.user });
};
