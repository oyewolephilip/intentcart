const cartItemsContainer = document.getElementById("cartItems");
const emptyCart = document.getElementById("emptyCart");
const cartContent = document.getElementById("cartContent");

function getCart() {
  try {
    const cart = JSON.parse(localStorage.getItem("intentcart_cart") || "[]");
    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem("intentcart_cart", JSON.stringify(cart));
  updateCartCount();
}

function formatPrice(price) {
  return Number(price).toLocaleString("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function safeImageUrl(value) {
  try {
    const url = new URL(String(value || ""), window.location.origin);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function updateCartCount() {
  const count = getCart().reduce(
    (total, item) => total + Math.max(0, Number(item.quantity) || 0),
    0,
  );
  const counter = document.getElementById("cartCount");
  if (counter) counter.textContent = count;
}

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  if (!container || !window.bootstrap) return;
  const allowedTypes = ["success", "danger", "warning", "info", "primary"];
  const safeType = allowedTypes.includes(type) ? type : "success";
  const toastElement = document.createElement("div");
  toastElement.className = `toast align-items-center text-bg-${safeType} border-0`;
  toastElement.setAttribute("role", "status");
  toastElement.setAttribute("aria-live", "polite");

  const body = document.createElement("div");
  body.className = "toast-body";
  body.textContent = message;
  const wrapper = document.createElement("div");
  wrapper.className = "d-flex";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "btn-close btn-close-white me-2 m-auto";
  close.dataset.bsDismiss = "toast";
  close.setAttribute("aria-label", "Close");
  wrapper.append(body, close);
  toastElement.append(wrapper);
  container.append(toastElement);

  const toast = new bootstrap.Toast(toastElement, { delay: 2500 });
  toast.show();
  toastElement.addEventListener("hidden.bs.toast", () => toastElement.remove());
}

function updateQuantity(productId, change) {
  const cart = getCart();
  const item = cart.find((product) => Number(product.id) === productId);
  if (!item) return;
  const nextQuantity = Number(item.quantity) + change;
  if (nextQuantity < 1) {
    showToast("Use Remove to delete this product.", "warning");
    return;
  }
  item.quantity = nextQuantity;
  saveCart(cart);
  renderCart();
}

function removeItem(productId) {
  const cart = getCart().filter((item) => Number(item.id) !== productId);
  saveCart(cart);
  renderCart();
  showToast("Product removed from cart", "warning");
}

function renderCart() {
  const cart = getCart();
  updateCartCount();

  if (!cart.length) {
    cartContent.classList.add("d-none");
    emptyCart.classList.remove("d-none");
    document.getElementById("itemCount").textContent = "0 items";
    return;
  }

  emptyCart.classList.add("d-none");
  cartContent.classList.remove("d-none");

  let subtotal = 0;
  let totalQuantity = 0;

  cartItemsContainer.innerHTML = cart
    .map((item) => {
      const price = Math.max(0, Number(item.price) || 0);
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const itemTotal = price * quantity;
      const productId = Number(item.id);
      subtotal += itemTotal;
      totalQuantity += quantity;
      const imageUrl = safeImageUrl(item.image_url);
      const image = imageUrl
        ? `<img src="${escapeHTML(imageUrl)}" class="cart-item-image" alt="${escapeHTML(item.name)}" loading="lazy">`
        : `<div class="cart-item-image" role="img" aria-label="Product image unavailable">IC</div>`;

      return `
      <article class="cart-item">
        <div>${image}</div>
        <div class="ic-cart-item-details">
          <h3>${escapeHTML(item.name)}</h3>
          <div class="cart-item-price">${formatPrice(price)}</div>
          <div class="quantity-control" aria-label="Quantity for ${escapeHTML(item.name)}">
            <button type="button" data-action="decrease" data-id="${productId}" aria-label="Decrease quantity" ${quantity <= 1 ? "disabled" : ""}>−</button>
            <span aria-live="polite">${quantity}</span>
            <button type="button" data-action="increase" data-id="${productId}" aria-label="Increase quantity">+</button>
          </div>
          <button class="remove-item" type="button" data-action="remove" data-id="${productId}">Remove</button>
        </div>
        <div class="cart-item-total">${formatPrice(itemTotal)}</div>
      </article>
    `;
    })
    .join("");

  document.getElementById("subtotal").textContent = formatPrice(subtotal);
  document.getElementById("total").textContent = formatPrice(subtotal);
  document.getElementById("itemCount").textContent =
    `${totalQuantity} item${totalQuantity === 1 ? "" : "s"}`;
}

cartItemsContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const productId = Number(button.dataset.id);
  const action = button.dataset.action;
  if (action === "increase") updateQuantity(productId, 1);
  if (action === "decrease") updateQuantity(productId, -1);
  if (action === "remove") removeItem(productId);
});

document.getElementById("clearCart").addEventListener("click", async () => {
  if (!getCart().length) {
    Swal.fire({
      title: "Your cart is already empty",
      text: "There are no products to clear.",
      icon: "info",
      confirmButtonColor: "#35551b",
    });
    return;
  }

  const result = await Swal.fire({
    title: "Clear your cart?",
    text: "All products will be removed from your cart.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, clear cart",
    cancelButtonText: "Keep shopping",
    confirmButtonColor: "#dc3545",
    cancelButtonColor: "#6c757d",
    reverseButtons: true,
  });

  if (!result.isConfirmed) return;

  saveCart([]);
  renderCart();

  Swal.fire({
    title: "Cart cleared!",
    text: "Your cart is now empty.",
    icon: "success",
    confirmButtonColor: "#35551b",
  });
});

document.getElementById("checkoutButton").addEventListener("click", () => {
  if (!getCart().length) {
    showToast("Your cart is empty", "warning");
    return;
  }
  window.location.href = "/checkout.html";
});

renderCart();
