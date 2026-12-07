const featuredContainer = document.getElementById("featuredProducts");

function landingPrice(value) {
  return Number(value).toLocaleString("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  });
}

async function loadFeaturedProducts() {
  try {
    const response = await fetch("/api/products?sort=newest");

    if (!response.ok) {
      throw new Error("Unable to load featured products");
    }

    const data = await response.json();
    const products = data.products.slice(0, 4);

    if (!products.length) {
      featuredContainer.textContent = "No featured products available.";
      return;
    }

    featuredContainer.innerHTML = products
      .map((product) => {
        const image =
          product.image_url && product.image_url.startsWith("https://")
            ? product.image_url
            : "";

        return `
        <article class="featured-product">
          ${
            image
              ? `<img src="${image}" alt="${product.name}" loading="lazy">`
              : `<div style="height:210px;background:#edf1e9"></div>`
          }

          <div class="featured-product-info">
            <small>${product.brand}</small>
            <h3>${product.name}</h3>
            <strong>${landingPrice(product.price)}</strong>

            <button
              type="button"
              data-product-id="${Number(product.id)}"
            >
              Add to cart
            </button>
          </div>
        </article>
      `;
      })
      .join("");

    featuredContainer.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => {
        addLandingProduct(Number(button.dataset.productId), products);
      });
    });
  } catch (error) {
    featuredContainer.textContent =
      "Featured products are temporarily unavailable.";

    console.error(error);
  }
}

function addLandingProduct(id, products) {
  const product = products.find((item) => Number(item.id) === id);

  if (!product) return;

  let cart = [];

  try {
    cart = JSON.parse(localStorage.getItem("intentcart_cart") || "[]");
    if (!Array.isArray(cart)) cart = [];
  } catch {
    cart = [];
  }

  const existing = cart.find((item) => Number(item.id) === id);

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({
      id,
      name: product.name,
      price: Number(product.price),
      image_url: product.image_url,
      quantity: 1,
    });
  }

  localStorage.setItem("intentcart_cart", JSON.stringify(cart));

  updateLandingCartCount();

  if (window.Swal) {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: "Product added to your cart",
      showConfirmButton: false,
      timer: 2200,
      timerProgressBar: true,
    });
  } else {
    console.info("Product added to your cart.");
  }
}

function updateLandingCartCount() {
  let cart = [];

  try {
    cart = JSON.parse(localStorage.getItem("intentcart_cart") || "[]");
  } catch {
    cart = [];
  }

  const count = cart.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  document.getElementById("landingCartCount").textContent = count;
}

updateLandingCartCount();
loadFeaturedProducts();
