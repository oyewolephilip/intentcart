const express = require("express");
const router = express.Router();

const auth = require("../controllers/authController");
const { requireAuth } = require("../middleware/authMiddleware");

router.get("/config", auth.getConfig);

router.post("/register/request-otp", auth.requestRegistrationOtp);
router.post("/register/verify-otp", auth.verifyRegistrationOtp);

router.post("/login", auth.login);
router.post("/login/request-otp", auth.requestLoginOtp);
router.post("/login/verify-otp", auth.verifyLoginOtp);

router.post("/password/request-otp", auth.requestPasswordOtp);
router.post("/password/set", auth.setPassword);

router.post("/google", auth.googleLogin);

router.get("/me", requireAuth, auth.getMe);
router.post("/logout", requireAuth, auth.logout);

module.exports = router;
