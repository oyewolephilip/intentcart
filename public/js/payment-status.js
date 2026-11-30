const params = new URLSearchParams(window.location.search);

const reference =
  params.get("reference") ||
  params.get("trxref") ||
  localStorage.getItem("intentcart_pending_reference");

const title = document.getElementById("statusTitle");
const message = document.getElementById("statusMessage");
const orderReference = document.getElementById("orderReference");
const orderDetails = document.getElementById("orderDetails");
const statusIcon = document.getElementById("statusIcon");
const action = document.getElementById("primaryAction");

async function verifyPayment() {
  if (!reference) {
    title.textContent = "No payment reference";
    message.textContent = "We couldn't find a recent payment to verify.";
    statusIcon.textContent = "!";
    action.href = "/products.html";
    action.textContent = "Continue shopping →";
    return;
  }

  orderReference.textContent = reference;
  title.textContent = "Verifying payment...";
  message.textContent = "Please wait while we confirm your transaction.";
  statusIcon.textContent = "…";
  action.hidden = true;

  try {
    const response = await fetch(
      `/api/payments/verify/${encodeURIComponent(reference)}`,
      {
        credentials: "same-origin",
      },
    );

    const data = await response.json();

    if (!response.ok || !data.paid) {
      throw new Error(data.message || "Payment is not confirmed.");
    }

    title.textContent = "Payment successful!";
    message.textContent =
      "Your payment has been verified and your order is confirmed.";
    statusIcon.textContent = "✓";

    localStorage.removeItem("intentcart_cart");
    localStorage.removeItem("intentcart_pending_reference");

    action.hidden = false;
    action.href = "/dashboard.html";
    action.textContent = "View dashboard →";

    orderDetails.textContent = "Your order reference is " + reference;

    message.textContent =
      "Payment verified successfully. Redirecting to your dashboard...";

    setTimeout(() => {
      window.location.replace("/dashboard.html");
    }, 2500);
  } catch (error) {
    title.textContent = "Payment not confirmed yet";
    message.textContent = error.message;
    statusIcon.textContent = "!";

    action.hidden = false;
    action.href = "/cart.html";
    action.textContent = "Return to cart →";
  }
}

verifyPayment();
