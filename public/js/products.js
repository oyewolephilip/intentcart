const productList = document.getElementById("productList");
const productCount = document.getElementById("productCount");
const productMessage = document.getElementById("productMessage");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const minPriceInput = document.getElementById("minPrice");
const maxPriceInput = document.getElementById("maxPrice");
const sortFilter = document.getElementById("sortFilter");
const clearFilters = document.getElementById("clearFilters");
const navSearch = document.getElementById("navSearch");
const navSearchForm = document.getElementById("navSearchForm");

let searchTimer;
let requestNumber = 0;
let currentProducts = [];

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

function formatPrice(price) {
  return Number(price).toLocaleString("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  });
}

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  if (!container || !window.bootstrap) return;

  const toastElement = document.createElement("div");
  const allowedTypes = ["success", "danger", "warning", "info", "primary"];
  const safeType = allowedTypes.includes(type) ? type : "success";
  toastElement.className = `toast ic-toast align-items-center text-bg-${safeType} border-0`;
  toastElement.setAttribute("role", "status");
  toastElement.setAttribute("aria-live", "polite");

  const wrapper = document.createElement("div");
  wrapper.className = "d-flex";
  const body = document.createElement("div");
  body.className = "toast-body";
  body.textContent = message;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "btn-close btn-close-white me-2 m-auto";
  close.dataset.bsDismiss = "toast";
  close.setAttribute("aria-label", "Close");
  wrapper.append(body, close);
  toastElement.append(wrapper);
  container.append(toastElement);

  const toast = new bootstrap.Toast(toastElement, { delay: 2600 });
  toast.show();
  toastElement.addEventListener("hidden.bs.toast", () => toastElement.remove());
}

function showSkeletons() {
  productList.innerHTML = Array.from(
    { length: 8 },
    () => `
    <article class="ic-product-card ic-product-skeleton" aria-hidden="true">
      <div class="ic-product-media"><div class="ic-skeleton-block"></div></div>
      <div class="ic-product-card-body"><div class="ic-skeleton-line short"></div><div class="ic-skeleton-line"></div><div class="ic-skeleton-line price"></div><div class="ic-skeleton-button"></div></div>
    </article>
  `,
  ).join("");
}

async function loadProducts() {
  const thisRequest = ++requestNumber;
  const params = new URLSearchParams();
  const search = searchInput.value.trim();
  const category = categoryFilter.value;
  const minPrice = minPriceInput.value.trim();
  const maxPrice = maxPriceInput.value.trim();
  const sort = sortFilter.value;

  if (
    (minPrice !== "" && Number(minPrice) < 0) ||
    (maxPrice !== "" && Number(maxPrice) < 0)
  ) {
    showToast("Prices cannot be negative.", "warning");
    return;
  }
  if (
    minPrice !== "" &&
    maxPrice !== "" &&
    Number(minPrice) > Number(maxPrice)
  ) {
    showToast("Minimum price cannot exceed maximum price.", "warning");
    return;
  }

  if (search) params.set("q", search);
  if (category) params.set("category", category);
  if (minPrice !== "") params.set("minPrice", minPrice);
  if (maxPrice !== "") params.set("maxPrice", maxPrice);
  if (sort) params.set("sort", sort);

  productMessage.classList.add("d-none");
  productCount.textContent = "Finding products…";
  showSkeletons();

  try {
    const response = await fetch(`/api/products?${params.toString()}`);
    if (!response.ok) throw new Error("Product request failed");
    const data = await response.json();
    if (thisRequest !== requestNumber) return;

    currentProducts = Array.isArray(data.products) ? data.products : [];
    productCount.textContent = `${Number(data.count ?? currentProducts.length)} products found`;

    if (!currentProducts.length) {
      productList.innerHTML = "";
      productMessage.innerHTML = `<div class="ic-empty-symbol">⌕</div><h3>No products match just yet.</h3><p>Try a different search or loosen one of your filters.</p>`;
      productMessage.classList.remove("d-none");
      return;
    }
    displayProducts(currentProducts);
  } catch (error) {
    if (thisRequest !== requestNumber) return;
    productList.innerHTML = "";
    productCount.textContent = "Products unavailable";
    productMessage.textContent =
      "We couldn't load the collection. Check your connection and try again.";
    productMessage.classList.remove("d-none");
    console.error(error);
  }
}

function displayProducts(products) {
  productList.innerHTML = products
    .map((product, index) => {
      const name = escapeHTML(product.name);
      const brand = escapeHTML(product.brand || "IntentCart pick");
      const description = escapeHTML(
        product.description || "A useful find for your everyday.",
      );
      const imageUrl = safeImageUrl(product.image_url);
      const imageContent = imageUrl
        ? `<img src="${escapeHTML(imageUrl)}" class="ic-product-image" alt="${name}" loading="lazy" />`
        : `<div class="ic-product-placeholder"><span>IC</span><small>Image unavailable</small></div>`;

      return `
      <article class="ic-product-card">
        <div class="ic-product-media">
          <span class="ic-product-index">${String(index + 1).padStart(2, "0")}</span>
          ${imageContent}
          <button type="button" class="ic-quick-add" data-product-id="${Number(product.id)}" aria-label="Add ${name} to cart">+</button>
        </div>
        <div class="ic-product-card-body">
          <p class="ic-product-brand">${brand}</p>
          <h3 class="ic-product-name">${name}</h3>
          <p class="ic-product-description">${description}</p>
          <div class="ic-product-bottom">
            <strong class="ic-product-price">${formatPrice(product.price)}</strong>
            <button type="button" class="ic-add-button" data-product-id="${Number(product.id)}">Add to cart <span aria-hidden="true">↗</span></button>
          </div>
        </div>
      </article>
    `;
    })
    .join("");

  productList.querySelectorAll("[data-product-id]").forEach((button) => {
    button.addEventListener("click", () =>
      addToCart(Number(button.dataset.productId)),
    );
  });
}

function getCart() {
  try {
    const cart = JSON.parse(localStorage.getItem("intentcart_cart") || "[]");
    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

function addToCart(productId) {
  const product = currentProducts.find((item) => Number(item.id) === productId);
  if (!product) return;

  const cart = getCart();
  const existing = cart.find((item) => Number(item.id) === productId);
  if (existing) {
    existing.quantity = Math.max(1, Number(existing.quantity) || 1) + 1;
  } else {
    cart.push({
      id: productId,
      name: product.name,
      price: Number(product.price),
      image_url: product.image_url,
      quantity: 1,
    });
  }

  localStorage.setItem("intentcart_cart", JSON.stringify(cart));
  updateCartCount();
  showToast(`${product.name} added to your cart`);
}

function updateCartCount() {
  const count = getCart().reduce(
    (total, item) => total + Math.max(0, Number(item.quantity) || 0),
    0,
  );
  const counter = document.getElementById("cartCount");
  if (counter) counter.textContent = count;
}

function debounceSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadProducts, 320);
}

searchInput.addEventListener("input", debounceSearch);
categoryFilter.addEventListener("change", loadProducts);
minPriceInput.addEventListener("change", loadProducts);
maxPriceInput.addEventListener("change", loadProducts);
sortFilter.addEventListener("change", loadProducts);

navSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchInput.value = navSearch.value.trim();
  loadProducts();
  document
    .getElementById("catalog")
    .scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
});

clearFilters.addEventListener("click", () => {
  searchInput.value = "";
  navSearch.value = "";
  categoryFilter.value = "";
  minPriceInput.value = "";
  maxPriceInput.value = "";
  sortFilter.value = "";
  loadProducts();
});

updateCartCount();
loadProducts();
