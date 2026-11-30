const axios = require("axios");

const PAYSTACK_URL = "https://api.paystack.co";

async function initializePayment({ email, amount, reference }) {
  console.log(
    "Paystack secret key configured:",
    Boolean(process.env.PAYSTACK_SECRET_KEY),
  );

  if (!process.env.PAYSTACK_SECRET_KEY) {
    throw new Error("Paystack secret key is missing.");
  }

  console.log("Paystack callback URL:", process.env.PAYSTACK_CALLBACK_URL);

  const response = await axios.post(
    `${PAYSTACK_URL}/transaction/initialize`,
    {
      email,
      amount: Math.round(Number(amount) * 100),
      reference,
      callback_url: process.env.PAYSTACK_CALLBACK_URL,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
    },
  );

  if (!response.data.status) {
    throw new Error("Could not initialize payment.");
  }

  return response.data.data;
}

async function verifyPayment(reference) {
  const response = await axios.get(
    `${PAYSTACK_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      },
    },
  );

  if (!response.data.status) {
    throw new Error("Payment verification failed.");
  }

  return response.data.data;
}

module.exports = {
  initializePayment,
  verifyPayment,
};
