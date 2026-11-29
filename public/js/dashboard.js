document.addEventListener("DOMContentLoaded", async () => {
  const response = await fetch("/api/auth/me", {
    credentials: "same-origin",
  });

  if (!response.ok) {
    window.location.href = "/login.html";
    return;
  }

  const data = await response.json();

  document.getElementById("customerName").textContent = data.user.full_name;

  document.getElementById("customerEmail").textContent = data.user.email;

  document
    .getElementById("logoutButton")
    .addEventListener("click", async () => {
      const button = document.getElementById("logoutButton");

      button.disabled = true;
      button.textContent = "Signing out...";

      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          credentials: "same-origin",
        });

        window.location.href = "/login.html";
      } catch (error) {
        button.disabled = false;
        button.textContent = "Sign out";
        alert("Unable to sign out. Please try again.");
      }
    });
});
