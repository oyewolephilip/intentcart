document.addEventListener("DOMContentLoaded", async () => {
  const $ = (id) => document.getElementById(id);

  const formatMoney = (amount) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);

  const formatDate = (date) =>
    new Intl.DateTimeFormat("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(date));

  // Load authenticated customer
  try {
    const response = await fetch("/api/auth/me", {
      credentials: "same-origin",
    });

    if (!response.ok) {
      window.location.href = "/login.html";
      return;
    }

    const data = await response.json();
    const user = data.user;

    $("customerName").textContent = user.full_name;
    $("topbarCustomerName").textContent = user.full_name;
    $("profileCustomerName").textContent = user.full_name;
    $("customerEmail").textContent = user.email;
    $("userAvatar").textContent = user.full_name.charAt(0).toUpperCase();

    // Welcome notification
    const toast = document.createElement("div");

    toast.textContent = `Welcome to IntentCart, ${user.full_name}!`;
    toast.setAttribute("role", "status");

    Object.assign(toast.style, {
      position: "fixed",
      top: "20px",
      right: "20px",
      zIndex: "99999",
      background: "#17210f",
      color: "#ffffff",
      padding: "16px 22px",
      borderRadius: "12px",
      boxShadow: "0 6px 24px rgba(0,0,0,.18)",
      fontSize: "14px",
      maxWidth: "calc(100vw - 40px)",
    });

    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);

    // Load dashboard information
    await loadDashboard();
  } catch (error) {
    console.error("Dashboard initialization error:", error);
  }

  // Dashboard data
  async function loadDashboard() {
    const container = $("recentOrdersList");

    try {
      const response = await fetch("/api/dashboard", {
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Unable to retrieve dashboard information.");
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || "Dashboard loading failed.");
      }

      const stats = data.stats;

      $("totalOrdersStat").textContent = stats.totalOrders;
      $("successfulOrdersStat").textContent = stats.successfulOrders;
      $("pendingOrdersStat").textContent = stats.pendingOrders;
      $("totalSpentStat").textContent = formatMoney(stats.totalSpent);

      renderRecentOrders(data.recentOrders);
    } catch (error) {
      console.error("Dashboard data error:", error);

      container.textContent =
        "Unable to load your orders. Please refresh the page.";
    }
  }

  // Display recent orders
  function renderRecentOrders(orders) {
    const container = $("recentOrdersList");

    container.replaceChildren();

    if (!orders || orders.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";

      const icon = document.createElement("i");
      icon.className = "bi bi-bag-x";

      const heading = document.createElement("h6");
      heading.textContent = "No orders yet";

      const paragraph = document.createElement("p");
      paragraph.textContent = "Your recent purchases will appear here.";

      const link = document.createElement("a");
      link.href = "/products.html";
      link.className = "dashboard-link";
      link.textContent = "Start shopping ";

      const arrow = document.createElement("i");
      arrow.className = "bi bi-arrow-right";
      link.appendChild(arrow);

      empty.append(icon, heading, paragraph, link);
      container.appendChild(empty);

      return;
    }

    orders.forEach((order) => {
      const item = document.createElement("div");
      item.className =
        "d-flex flex-wrap justify-content-between align-items-center gap-3 py-3 border-bottom";

      const details = document.createElement("div");

      const reference = document.createElement("h6");
      reference.className = "fw-bold mb-1";
      reference.textContent = `Order ${order.reference}`;

      const date = document.createElement("small");
      date.className = "text-muted d-block";
      date.textContent = `${formatDate(order.created_at)} · ${order.itemCount} products`;

      details.append(reference, date);

      const summary = document.createElement("div");
      summary.className = "text-md-end";

      const amount = document.createElement("div");
      amount.className = "fw-bold mb-1";
      amount.textContent = formatMoney(order.total);

      const status = document.createElement("span");

      const paymentStatus = String(
        order.payment_status || "pending",
      ).toLowerCase();

      const statusLabels = {
        paid: "Paid",
        pending: "Pending",
        failed: "Failed",
      };

      const statusClasses = {
        paid: "bg-success-subtle text-success",
        pending: "bg-warning-subtle text-warning-emphasis",
        failed: "bg-danger-subtle text-danger",
      };

      status.className = `badge ${statusClasses[paymentStatus] || "bg-secondary-subtle text-secondary"}`;

      status.textContent = statusLabels[paymentStatus] || paymentStatus;

      summary.append(amount, status);
      item.append(details, summary);

      container.appendChild(item);
    });
  }

  // Logout
  $("logoutButton").addEventListener("click", async () => {
    const button = $("logoutButton");

    button.disabled = true;
    button.textContent = "Signing out...";

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Logout failed.");
      }

      window.location.href = "/login.html";
    } catch (error) {
      button.disabled = false;
      button.textContent = "Sign out";

      if (window.Swal) {
        Swal.fire({
          title: "Sign out unsuccessful",
          text: "Unable to sign out. Please try again.",
          icon: "error",
          confirmButtonText: "Okay",
          confirmButtonColor: "#35551b",
        });
      } else {
        console.error("Unable to sign out. Please try again.");
      }
    }
  });
});
