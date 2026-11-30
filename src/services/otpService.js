const crypto = require("crypto");
const db = require("../config/db");

const hashOtp = (email, purpose, otp) => {
  return crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`${email}:${purpose}:${otp}`)
    .digest("hex");
};

async function sendOtpEmail(email, otp, purpose) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_FROM_EMAIL;
  const senderName = process.env.BREVO_FROM_NAME || "IntentCart";

  if (!apiKey || !senderEmail) {
    throw new Error("Brevo API email settings are missing.");
  }

  const purposeText =
    purpose === "register"
      ? "complete your registration"
      : purpose === "login"
        ? "sign in to your account"
        : "verify your identity";

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: senderName,
        email: senderEmail,
      },
      to: [{ email }],
      subject: "Your IntentCart verification code",
      htmlContent: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px">
            <h2>IntentCart verification</h2>
            <p>Use this code to ${purposeText}:</p>
            <h1 style="letter-spacing:8px">${otp}</h1>
            <p>This code expires in 5 minutes.</p>
            <p>If you did not request this code, you can ignore this email.</p>
          </div>
        `,
      textContent: `Your IntentCart verification code is ${otp}. It expires in 5 minutes.`,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Brevo API error:", response.status, errorText);
    throw new Error("Brevo could not send the verification email.");
  }
}

async function issueOtp(email, purpose, payload = null) {
  if (!process.env.OTP_SECRET) {
    throw new Error("OTP_SECRET is missing.");
  }

  const [recentRequests] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM email_otps
     WHERE email = ?
       AND purpose = ?
       AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)`,
    [email, purpose],
  );

  if (recentRequests[0].total >= 3) {
    throw new Error("Too many OTP requests. Please try again later.");
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashOtp(email, purpose, otp);

  await db.execute(
    `UPDATE email_otps
     SET consumed_at = NOW()
     WHERE email = ?
       AND purpose = ?
       AND consumed_at IS NULL`,
    [email, purpose],
  );

  const [result] = await db.execute(
    `INSERT INTO email_otps
      (email, purpose, otp_hash, payload, expires_at, attempts, created_at)
     VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE), 0, NOW())`,
    [email, purpose, otpHash, payload ? JSON.stringify(payload) : null],
  );

  try {
    await sendOtpEmail(email, otp, purpose);
  } catch (error) {
    await db.execute("DELETE FROM email_otps WHERE id = ?", [result.insertId]);
    throw error;
  }
}

async function verifyOtp(email, purpose, submittedOtp) {
  if (!process.env.OTP_SECRET) {
    throw new Error("OTP_SECRET is missing.");
  }

  const [rows] = await db.execute(
    `SELECT *
     FROM email_otps
     WHERE email = ?
       AND purpose = ?
       AND consumed_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [email, purpose],
  );

  if (!rows.length) {
    throw new Error("Invalid or expired verification code.");
  }

  const record = rows[0];

  if (new Date(record.expires_at) < new Date()) {
    throw new Error("Verification code has expired.");
  }

  if (record.attempts >= 5) {
    throw new Error("Too many incorrect attempts. Request a new code.");
  }

  const expectedHash = hashOtp(email, purpose, submittedOtp);

  const expectedBuffer = Buffer.from(record.otp_hash, "hex");
  const submittedBuffer = Buffer.from(expectedHash, "hex");

  if (
    expectedBuffer.length !== submittedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, submittedBuffer)
  ) {
    await db.execute(
      "UPDATE email_otps SET attempts = attempts + 1 WHERE id = ?",
      [record.id],
    );

    throw new Error("Incorrect verification code.");
  }

  await db.execute("UPDATE email_otps SET consumed_at = NOW() WHERE id = ?", [
    record.id,
  ]);

  let payload = null;

  if (record.payload) {
    payload =
      typeof record.payload === "string"
        ? JSON.parse(record.payload)
        : record.payload;
  }

  return { success: true, payload };
}

module.exports = {
  issueOtp,
  verifyOtp,
};
