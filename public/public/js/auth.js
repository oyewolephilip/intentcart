document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  async function api(url, body) {
    const response = await fetch(url, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error("The server returned an invalid response.");
    }

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  }

  function message(id, text, success = false) {
    const element = $(id);
    if (!element) {
      console.error(text);
      return;
    }

    element.textContent = text;
    element.classList.toggle("success", success);
  }

  function showAlert(title, text, icon = "info") {
    if (!window.Swal) {
      console.error("SweetAlert2 is not loaded:", text);
      return;
    }

    return Swal.fire({
      title,
      text,
      icon,
      confirmButtonText: "Okay",
      confirmButtonColor: "#35551b",
      customClass: {
        popup: "intentcart-alert",
      },
    });
  }

  function busy(id, isBusy, normalText, busyText) {
    const button = $(id);
    if (!button) return;

    button.disabled = isBusy;
    button.textContent = isBusy ? busyText : normalText;
  }

  // Load Google Identity Services only when the Google button exists.
  function loadGoogleScript() {
    return new Promise((resolve, reject) => {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }

      const existingScript = document.querySelector(
        'script[src="https://accounts.google.com/gsi/client"]',
      );

      if (existingScript) {
        existingScript.addEventListener("load", resolve, { once: true });
        existingScript.addEventListener(
          "error",
          () => reject(new Error("Google Sign-In could not load.")),
          { once: true },
        );

        if (window.google?.accounts?.id) resolve();
        return;
      }

      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;

      script.onload = resolve;
      script.onerror = () =>
        reject(
          new Error("Google Sign-In could not load. Check your connection."),
        );

      document.head.appendChild(script);
    });
  }

  // Google Sign-In.
  async function setupGoogle() {
    const container = $("googleButton");
    if (!container) return;

    try {
      const configResponse = await fetch("/api/auth/config", {
        credentials: "same-origin",
        cache: "no-store",
      });

      if (!configResponse.ok) {
        throw new Error("Unable to load Google Sign-In configuration.");
      }

      const config = await configResponse.json();

      if (!config.googleClientId) {
        throw new Error("Google Sign-In is not configured on the server.");
      }

      await loadGoogleScript();

      window.google.accounts.id.initialize({
        client_id: config.googleClientId,
        callback: async (googleResponse) => {
          if (!googleResponse.credential) {
            message(
              "authMessage",
              "Google did not return an authentication token.",
            );
            return;
          }

          container.style.pointerEvents = "none";
          container.style.opacity = "0.5";
          message("authMessage", "Signing in with Google...");

          try {
            await api("/api/auth/google", {
              credential: googleResponse.credential,
            });

            window.location.replace("/dashboard.html");
          } catch (error) {
            message("authMessage", error.message);
            container.style.pointerEvents = "";
            container.style.opacity = "";
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      window.google.accounts.id.renderButton(container, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rect",
        logo_alignment: "left",
        width: Math.min(container.clientWidth || 320, 400),
      });
    } catch (error) {
      console.error("Google Sign-In initialization error:", error);
      message("authMessage", error.message);
    }
  }

  setupGoogle();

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

      showAlert("Login unsuccessful", error.message, "error");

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
