document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  async function api(url, body) {
    const response = await fetch(url, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  }

  function message(id, text, success = false) {
    const element = $(id);
    if (!element) return;

    element.textContent = text;
    element.classList.toggle("success", success);
  }

  function busy(id, busy, normalText, busyText) {
    const button = $(id);
    if (!button) return;

    button.disabled = busy;
    button.textContent = busy ? busyText : normalText;
  }

  // Google Sign-In
  async function setupGoogle() {
    const container = $("googleButton");
    if (!container) return;

    const response = await fetch("/api/auth/config");
    const config = await response.json();

    if (!config.googleClientId) {
      message("authMessage", "Google Sign-In is not configured.");
      return;
    }

    function render() {
      if (!window.google?.accounts?.id) {
        setTimeout(render, 200);
        return;
      }

      google.accounts.id.initialize({
        client_id: config.googleClientId,
        callback: async (credentialResponse) => {
          try {
            await api("/api/auth/google", {
              credential: credentialResponse.credential,
            });

            window.location.href = "/dashboard.html";
          } catch (error) {
            message("authMessage", error.message);
          }
        },
      });

      google.accounts.id.renderButton(container, {
        theme: "outline",
        size: "large",
        shape: "rectangular",
        text: "continue_with",
        width: 350,
      });
    }

    render();
  }

  setupGoogle().catch((error) => {
    console.error("Google setup error:", error);
    message("authMessage", "Unable to load Google Sign-In.");
  });

  // Registration: request OTP.
  $("registerForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    busy("submitButton", true, "Continue", "Sending code...");
    message("authMessage", "");

    try {
      const email = $("email").value.trim().toLowerCase();

      await api("/api/auth/register/request-otp", {
        full_name: $("full_name").value.trim(),
        email,
        password: $("password").value,
      });

      window.location.href =
        "/verify-otp.html?email=" + encodeURIComponent(email);
    } catch (error) {
      message("authMessage", error.message);
      busy("submitButton", false, "Continue", "Sending code...");
    }
  });

  // Registration: verify OTP.
  const verifyRegistrationForm = $("verifyRegistrationForm");

  if (verifyRegistrationForm) {
    const email = new URLSearchParams(location.search).get("email") || "";
    $("email").value = email;

    verifyRegistrationForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      busy("submitButton", true, "Verify and create account", "Verifying...");

      message("authMessage", "");

      try {
        await api("/api/auth/register/verify-otp", {
          email,
          otp: $("otp").value.trim(),
        });

        window.location.href = "/dashboard.html";
      } catch (error) {
        message("authMessage", error.message);
        busy(
          "submitButton",
          false,
          "Verify and create account",
          "Verifying...",
        );
      }
    });
  }

  // Password login.
  $("loginForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    busy("submitButton", true, "Sign in", "Signing in...");
    message("authMessage", "");

    try {
      await api("/api/auth/login", {
        email: $("email").value.trim().toLowerCase(),
        password: $("password").value,
      });

      window.location.href = "/dashboard.html";
    } catch (error) {
      message("authMessage", error.message);
      busy("submitButton", false, "Sign in", "Signing in...");
    }
  });

  // Passwordless login: request OTP.
  $("otpLoginRequestForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    busy("submitButton", true, "Send verification code", "Sending code...");

    message("authMessage", "");

    try {
      const email = $("email").value.trim().toLowerCase();

      await api("/api/auth/login/request-otp", { email });

      $("otpLoginRequestForm").hidden = true;
      $("otpLoginVerifyForm").hidden = false;
      message(
        "verifyMessage",
        "If your account is eligible, a code has been sent. Check your inbox.",
        true,
      );
    } catch (error) {
      message("authMessage", error.message);
      busy("submitButton", false, "Send verification code", "Sending code...");
    }
  });

  // Passwordless login: verify OTP.
  $("otpLoginVerifyForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    busy("verifyButton", true, "Verify and sign in", "Verifying...");
    message("verifyMessage", "");

    try {
      await api("/api/auth/login/verify-otp", {
        email: $("email").value.trim().toLowerCase(),
        otp: $("otp").value.trim(),
      });

      window.location.href = "/dashboard.html";
    } catch (error) {
      message("verifyMessage", error.message);
      busy("verifyButton", false, "Verify and sign in", "Verifying...");
    }
  });

  // Request OTP to set or reset a password.
  $("passwordOtpRequestForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    busy("submitButton", true, "Send verification code", "Sending code...");

    message("authMessage", "");

    try {
      const email = $("email").value.trim().toLowerCase();

      await api("/api/auth/password/request-otp", { email });

      $("passwordOtpRequestForm").hidden = true;
      $("passwordSetForm").hidden = false;

      message(
        "passwordMessage",
        "If your account is eligible, a code has been sent to your email.",
        true,
      );
    } catch (error) {
      message("authMessage", error.message);
      busy("submitButton", false, "Send verification code", "Sending code...");
    }
  });

  // Verify OTP and save new password.
  $("passwordSetForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    busy("passwordButton", true, "Save new password", "Saving password...");

    message("passwordMessage", "");

    try {
      await api("/api/auth/password/set", {
        email: $("email").value.trim().toLowerCase(),
        otp: $("otp").value.trim(),
        password: $("newPassword").value,
      });

      message(
        "passwordMessage",
        "Password saved. You can now sign in using your email and password.",
        true,
      );

      setTimeout(() => {
        window.location.href = "/login.html";
      }, 1500);
    } catch (error) {
      message("passwordMessage", error.message);
      busy("passwordButton", false, "Save new password", "Saving password...");
    }
  });
});
