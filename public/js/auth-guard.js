(() => {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";

  const publicPages = [
    "/login",
    "/login.html",
    "/register",
    "/register.html",
    "/verify-otp",
    "/verify-otp.html",
    "/otp-login",
    "/otp-login.html",
    "/set-password",
    "/set-password.html",
  ];

  async function checkSession() {
    const isPublicPage = publicPages.includes(path);

    // Let authentication pages load without redirecting.
    try {
      const response = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });

      const signedIn = response.ok;

      if (path === "/" || path === "/index.html") {
        window.location.replace(signedIn ? "/dashboard.html" : "/login.html");
        return;
      }

      if (isPublicPage) {
        if (signedIn) {
          window.location.replace("/dashboard.html");
        }
        return;
      }

      if (!signedIn) {
        window.location.replace("/login.html");
      }
    } catch (error) {
      console.error("Authentication check failed:", error);

      if (!isPublicPage) {
        window.location.replace("/login.html");
      }
    }
  }

  checkSession();
})();
