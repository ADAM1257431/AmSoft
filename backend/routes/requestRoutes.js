const express = require("express");
const router = express.Router();
const requestController = require("../controllers/requestController");
const { authMiddleware, adminMiddleware } = require("../middlewares/auth");

// All request routes require authentication
router.use(authMiddleware);

router.get("/", requestController.getRequests);
router.post("/", requestController.addRequest);
router.patch("/:id/status", adminMiddleware, requestController.updateStatus);
router.delete("/:id", requestController.deleteRequest);

module.exports = router;
