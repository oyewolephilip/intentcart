const CART_KEY = "intentcart_cart";

const checkoutForm = document.getElementById("checkoutForm");
const payButton = document.getElementById("payButton");
const errorBox = document.getElementById("checkoutError");

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  } catch {
    return [];
  }
}

checkoutForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  errorBox.textContent = "";

  const cart = getCart();

  if (!cart.length) {
    errorBox.textContent = "Your cart is empty.";
    return;
  }

  const customer = {
    customerName: document.getElementById("customerName").value.trim(),
    customerEmail: document.getElementById("customerEmail").value.trim(),
    customerPhone: document.getElementById("customerPhone").value.trim(),
    deliveryAddress: document.getElementById("deliveryAddress").value.trim(),
    deliveryState: document.getElementById("deliveryState").value.trim(),
    deliveryNote: document.getElementById("deliveryNote").value.trim(),
  };

  const items = cart.map((item) => ({
    id: Number(item.id),
    quantity: Number(item.quantity),
  }));

  payButton.disabled = true;
  payButton.textContent = "Preparing payment...";

  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...customer,
        items,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to create order.");
    }

    // Save reference for the payment confirmation page
    localStorage.setItem("intentcart_pending_reference", data.reference);

    // Redirect to Paystack's hosted checkout
    window.location.href = data.authorizationUrl;
  } catch (error) {
    errorBox.textContent = error.message;
    payButton.disabled = false;
    payButton.textContent = "Pay securely →";
  }
});
