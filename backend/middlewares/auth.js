const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "amsoft_jwt_secret_2026";

/**
 * Middleware to verify JWT and attach user to request
 */
exports.authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Accès non autorisé. Session expirée." });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Session invalide. Veuillez vous reconnecter." });
  }
};

/**
 * Middleware to restrict access to Admins only
 */
exports.adminMiddleware = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ message: "Accès réservé aux administrateurs." });
  }
  next();
};
