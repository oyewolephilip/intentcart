const express = require("express");
const router = express.Router();

const { createOrder, getOrder } = require("../controllers/orderController");
const { requireAuth } = require("../middleware/authMiddleware");

router.post("/", requireAuth, createOrder);
router.get("/:reference", requireAuth, getOrder);

module.exports = router;
