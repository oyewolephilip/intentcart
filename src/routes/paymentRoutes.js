const express = require("express");
const router = express.Router();

const { verifyOrderPayment } = require("../controllers/paymentController");

router.get("/verify/:reference", verifyOrderPayment);

module.exports = router;
