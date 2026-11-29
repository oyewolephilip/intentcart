const db = require("../config/db");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const { issueOtp, verifyOtp } = require("../services/otpService");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function createSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);

      req.session.user = {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        profile_image: user.profile_image,
      };

      req.session.save((error) => {
        if (error) return reject(error);
        resolve();
      });
    });
  });
}

function publicUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    profile_image: user.profile_image,
    email_verified: Boolean(user.email_verified),
  };
}

function validEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validOtp(otp) {
  return typeof otp === "string" && /^\d{6}$/.test(otp);
}

function validPassword(password) {
  return typeof password === "string" && password.length >= 8;
}

exports.getConfig = (req, res) => {
  res.json({
    success: true,
    googleClientId: process.env.GOOGLE_CLIENT_ID || null,
  });
};

// 1. Request an OTP to register.
exports.requestRegistrationOtp = async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    if (
      typeof full_name !== "string" ||
      !full_name.trim() ||
      !validEmail(email) ||
      !validPassword(password)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Enter your name, a valid email and a password of at least 8 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [existing] = await db.execute(
      "SELECT id, google_id FROM users WHERE email = ?",
      [normalizedEmail],
    );

    if (existing.length) {
      return res.status(409).json({
        success: false,
        message: existing[0].google_id
          ? "This email already has a Google account. Sign in with Google or use Set Password."
          : "An account already exists with this email. Please sign in.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await issueOtp(normalizedEmail, "register", {
      full_name: full_name.trim(),
      password_hash: passwordHash,
    });

    res.json({
      success: true,
      message: "Verification code sent to your email.",
    });
  } catch (error) {
    console.error("Registration OTP error:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to send your verification code.",
    });
  }
};

// 2. Verify registration OTP and create the account.
exports.verifyRegistrationOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    const otp = String(req.body.otp || "");

    if (!validEmail(email) || !validOtp(otp)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email and six-digit code.",
      });
    }

    const { payload } = await verifyOtp(email, "register", otp);

    if (!payload || !payload.full_name || !payload.password_hash) {
      throw new Error(
        "Registration information is missing. Please register again.",
      );
    }

    const [result] = await db.execute(
      `INSERT INTO users
             (full_name, email, password_hash, email_verified)
             VALUES (?, ?, ?, TRUE)`,
      [payload.full_name, email, payload.password_hash],
    );

    const user = {
      id: result.insertId,
      full_name: payload.full_name,
      email,
      role: "customer",
      profile_image: null,
      email_verified: true,
    };

    await createSession(req, user);

    res.status(201).json({
      success: true,
      message: "Your email is verified and your account is ready.",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Registration verification error:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to verify your account.",
    });
  }
};

// 3. Traditional email/password login.
exports.login = async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    const password = req.body.password;

    if (!validEmail(email) || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "Enter your email and password.",
      });
    }

    const [users] = await db.execute(
      "SELECT * FROM users WHERE email = ? LIMIT 1",
      [email],
    );

    if (!users.length) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const user = users[0];

    if (user.account_status !== "active") {
      return res.status(403).json({
        success: false,
        message: "This account is currently suspended.",
      });
    }

    if (!user.password_hash) {
      return res.status(400).json({
        success: false,
        message:
          "This account uses Google Sign-In. Use Google or choose Set Password to create an email password.",
      });
    }

    if (!user.email_verified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before signing in.",
      });
    }

    const matches = await bcrypt.compare(password, user.password_hash);

    if (!matches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    await createSession(req, user);

    res.json({
      success: true,
      message: "Login successful.",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to sign in.",
    });
  }
};

// 4. Request an OTP for passwordless sign-in.
exports.requestLoginOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    if (!validEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address.",
      });
    }

    const [users] = await db.execute(
      `SELECT id FROM users
             WHERE email = ?
               AND email_verified = TRUE
               AND account_status = 'active'
             LIMIT 1`,
      [email],
    );

    if (users.length) {
      await issueOtp(email, "login");
    }

    res.json({
      success: true,
      message:
        "If an eligible account exists, a verification code has been sent.",
    });
  } catch (error) {
    console.error("Login OTP request error:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to request a verification code.",
    });
  }
};

// 5. Verify OTP and sign in.
exports.verifyLoginOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    const otp = String(req.body.otp || "");

    if (!validEmail(email) || !validOtp(otp)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email and six-digit code.",
      });
    }

    await verifyOtp(email, "login", otp);

    const [users] = await db.execute(
      `SELECT * FROM users
             WHERE email = ?
               AND email_verified = TRUE
               AND account_status = 'active'
             LIMIT 1`,
      [email],
    );

    if (!users.length) {
      return res.status(401).json({
        success: false,
        message: "This account cannot sign in.",
      });
    }

    await createSession(req, users[0]);

    res.json({
      success: true,
      message: "OTP sign-in successful.",
      user: publicUser(users[0]),
    });
  } catch (error) {
    console.error("OTP login error:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to verify your code.",
    });
  }
};

// 6. Request an OTP to set or reset a password.
exports.requestPasswordOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    if (!validEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address.",
      });
    }

    const [users] = await db.execute(
      `SELECT id FROM users
             WHERE email = ?
               AND email_verified = TRUE
               AND account_status = 'active'
             LIMIT 1`,
      [email],
    );

    if (users.length) {
      await issueOtp(email, "password");
    }

    res.json({
      success: true,
      message:
        "If an eligible account exists, a password setup code has been sent.",
    });
  } catch (error) {
    console.error("Password OTP request error:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to send your password setup code.",
    });
  }
};

// 7. Verify OTP and set a new password.
exports.setPassword = async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    const otp = String(req.body.otp || "");
    const password = req.body.password;

    if (!validEmail(email) || !validOtp(otp) || !validPassword(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Enter a valid email, six-digit code and password of at least 8 characters.",
      });
    }

    await verifyOtp(email, "password", otp);

    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await db.execute(
      `UPDATE users
             SET password_hash = ?,
                 email_verified = TRUE
             WHERE email = ?
               AND account_status = 'active'`,
      [passwordHash, email],
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    res.json({
      success: true,
      message:
        "Password created successfully. You can now sign in with your email and password.",
    });
  } catch (error) {
    console.error("Set password error:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to set your password.",
    });
  }
};

// 8. Google Sign-In.
exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential || !process.env.GOOGLE_CLIENT_ID) {
      return res.status(400).json({
        success: false,
        message: "Google authentication is not configured.",
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
      return res.status(401).json({
        success: false,
        message: "Google account verification failed.",
      });
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase();

    const [matches] = await db.execute(
      `SELECT * FROM users
             WHERE google_id = ? OR email = ?
             LIMIT 1`,
      [googleId, email],
    );

    let user;

    if (matches.length) {
      user = matches[0];

      if (user.google_id && user.google_id !== googleId) {
        return res.status(409).json({
          success: false,
          message: "This email is linked to another Google account.",
        });
      }

      if (user.account_status !== "active") {
        return res.status(403).json({
          success: false,
          message: "This account is currently suspended.",
        });
      }

      if (!user.google_id) {
        await db.execute(
          `UPDATE users
                     SET google_id = ?,
                         email_verified = TRUE,
                         profile_image = COALESCE(profile_image, ?)
                     WHERE id = ?`,
          [googleId, payload.picture || null, user.id],
        );
      }

      user.google_id = googleId;
      user.email_verified = true;
      user.profile_image = user.profile_image || payload.picture || null;
    } else {
      const [result] = await db.execute(
        `INSERT INTO users
                 (full_name, email, google_id, email_verified, profile_image)
                 VALUES (?, ?, ?, TRUE, ?)`,
        [
          payload.name || "IntentCart Customer",
          email,
          googleId,
          payload.picture || null,
        ],
      );

      user = {
        id: result.insertId,
        full_name: payload.name || "IntentCart Customer",
        email,
        role: "customer",
        profile_image: payload.picture || null,
        email_verified: true,
        account_status: "active",
      };
    }

    await createSession(req, user);

    res.json({
      success: true,
      message: "Google Sign-In successful.",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Google authentication error:", error);

    res.status(401).json({
      success: false,
      message: "Google Sign-In failed. Please try again.",
    });
  }
};

exports.getMe = async (req, res) => {
  try {
    const [users] = await db.execute(
      `SELECT id, full_name, email, role,
                    profile_image, email_verified, account_status
             FROM users WHERE id = ? LIMIT 1`,
      [req.session.user.id],
    );

    if (!users.length || users[0].account_status !== "active") {
      return req.session.destroy(() => {
        res.status(401).json({
          success: false,
          message: "Your session is no longer valid.",
        });
      });
    }

    res.json({
      success: true,
      user: publicUser(users[0]),
    });
  } catch (error) {
    console.error("Get user error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your account.",
    });
  }
};

exports.logout = (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        success: false,
        message: "Unable to log out.",
      });
    }

    res.clearCookie(process.env.SESSION_COOKIE_NAME || "intentcart.sid");

    res.json({
      success: true,
      message: "Logged out successfully.",
    });
  });
};
