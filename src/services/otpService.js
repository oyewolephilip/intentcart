const crypto = require("crypto");
const nodemailer = require("nodemailer");
const db = require("../config/db");

const transporter = nodemailer.createTransport({
  host: process.env.BREVO_SMTP_HOST,
  port: 587,
  secure: false,
  requireTLS: true,
  auth: {
    user: process.env.BREVO_SMTP_USER,
    pass: process.env.BREVO_SMTP_KEY,
  },
  connectionTimeout: 30000,
  greetingTimeout: 30000,
  socketTimeout: 60000,
});

function hashOtp(otp) {
  return crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(otp)
    .digest("hex");
}

async function issueOtp(email, purpose, payload = null) {
  if (!process.env.OTP_SECRET) {
    throw new Error("OTP_SECRET is missing.");
  }

  const [recent] = await db.execute(
    `SELECT COUNT(*) AS total
         FROM email_otps
         WHERE email = ?
           AND purpose = ?
           AND created_at >= NOW() - INTERVAL 15 MINUTE`,
    [email, purpose],
  );

  if (recent[0].total >= 3) {
    throw new Error(
      "Too many verification requests. Please try again in 15 minutes.",
    );
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashOtp(otp);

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
         (email, purpose, otp_hash, payload, expires_at)
         VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
    [email, purpose, otpHash, payload ? JSON.stringify(payload) : null],
  );

  try {
    await transporter.sendMail({
      from: {
        name: process.env.BREVO_FROM_NAME || "IntentCart",
        address: process.env.BREVO_FROM_EMAIL,
      },
      to: email,
      subject: "Your IntentCart verification code",
      text: `Your IntentCart verification code is ${otp}. It expires in 5 minutes. If you did not request this code, you can ignore this email.`,
      html: `
                <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:30px;color:#17210f">
                    <h2 style="color:#315114">IntentCart</h2>
                    <h3>Your verification code</h3>
                    <p>Use this code to continue:</p>
                    <div style="font-size:32px;font-weight:bold;letter-spacing:8px;padding:18px;background:#e8ede2;text-align:center;border-radius:8px">
                        ${otp}
                    </div>
                    <p>This code expires in <strong>5 minutes</strong>.</p>
                    <p style="color:#777b6c;font-size:12px">
                        If you did not request this code, you can ignore this email.
                    </p>
                </div>
            `,
    });

    return { success: true };
  } catch (error) {
    await db.execute("DELETE FROM email_otps WHERE id = ?", [result.insertId]);

    console.error("OTP email delivery error:", error.message);
    throw new Error(
      "We could not send your verification email. Please check the email service settings.",
    );
  }
}

async function verifyOtp(email, purpose, submittedOtp) {
  const [rows] = await db.execute(
    `SELECT *
         FROM email_otps
         WHERE email = ?
           AND purpose = ?
           AND consumed_at IS NULL
         ORDER BY id DESC
         LIMIT 1`,
    [email, purpose],
  );

  if (!rows.length) {
    throw new Error(
      "No active verification code was found. Request a new one.",
    );
  }

  const record = rows[0];

  if (new Date(record.expires_at).getTime() <= Date.now()) {
    await db.execute("UPDATE email_otps SET consumed_at = NOW() WHERE id = ?", [
      record.id,
    ]);

    throw new Error("Your verification code has expired. Request another one.");
  }

  if (record.attempts >= 5) {
    await db.execute("UPDATE email_otps SET consumed_at = NOW() WHERE id = ?", [
      record.id,
    ]);

    throw new Error("Too many incorrect attempts. Request a new code.");
  }

  const expected = Buffer.from(record.otp_hash, "hex");
  const actual = Buffer.from(hashOtp(submittedOtp), "hex");

  if (
    expected.length !== actual.length ||
    !crypto.timingSafeEqual(expected, actual)
  ) {
    await db.execute(
      "UPDATE email_otps SET attempts = attempts + 1 WHERE id = ?",
      [record.id],
    );

    throw new Error("The verification code is incorrect.");
  }

  const [updated] = await db.execute(
    `UPDATE email_otps
         SET consumed_at = NOW()
         WHERE id = ?
           AND consumed_at IS NULL
           AND attempts < 5`,
    [record.id],
  );

  if (updated.affectedRows !== 1) {
    throw new Error("This verification code has already been used.");
  }

  let payload = record.payload;

  if (typeof payload === "string") {
    payload = JSON.parse(payload);
  }

  return { payload };
}

module.exports = {
  issueOtp,
  verifyOtp,
};
