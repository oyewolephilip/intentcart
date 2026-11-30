# IntentCart – Deployment Guide

## 1. Introduction

This guide explains how to install, configure, run, and deploy IntentCart.

IntentCart uses the following services in production:

| Service                  | Purpose                             |
| ------------------------ | ----------------------------------- |
| Cloudflare Pages         | Frontend hosting and API proxy      |
| Render                   | Node.js and Express backend hosting |
| Railway                  | MySQL database hosting              |
| Paystack                 | Payment processing                  |
| Brevo                    | OTP email delivery                  |
| Google Identity Services | Google Sign-In                      |

## 2. Prerequisites

Before setting up IntentCart locally, install:

- Node.js and npm.
- Git.
- MySQL Server or XAMPP.
- A code editor such as Visual Studio Code.
- A web browser.

You should also have access to the external services if you want to test their integrations:

- Paystack account.
- Brevo account.
- Google Cloud project with OAuth credentials.

## 3. Clone the Repository

Clone the project from GitHub:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate into the project directory:

```bash
cd intentCart
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with the actual repository URL.

## 4. Install Dependencies

Run:

```bash
npm install
```

This installs the dependencies listed in `package.json`.

## 5. Configure Environment Variables

Create a `.env` file in the project root.

Use `.env.example` as your configuration reference.

```dotenv
# Server
PORT=3000
NODE_ENV=development

# MySQL Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=intentcart

# Session Security
SESSION_SECRET=replace_with_a_long_random_secret
SESSION_COOKIE_NAME=intentcart.sid

# OTP Security
OTP_SECRET=replace_with_a_different_long_random_secret

# Google Sign-In
GOOGLE_CLIENT_ID=your_google_oauth_client_id

# Brevo Email Service
BREVO_API_KEY=your_brevo_api_key
BREVO_FROM_EMAIL=your_verified_sender_email
BREVO_FROM_NAME=IntentCart

# Paystack Payments
PAYSTACK_SECRET_KEY=your_paystack_secret_key
PAYSTACK_CALLBACK_URL=http://localhost:3000/payment-status.html
```

Replace the placeholder values with your own credentials.

**Important security rules:**

- Never upload `.env` to GitHub.
- Never share your database password or API secret keys.
- Use strong, different values for `SESSION_SECRET` and `OTP_SECRET`.
- Configure production credentials through the hosting provider's environment-variable settings.

## 6. Database Setup

### Local MySQL Setup

1. Start Apache and MySQL from XAMPP.
2. Open phpMyAdmin.
3. Create a database named `intentcart`.
4. Create or import the required database tables.
5. Update the database credentials in `.env`.

The application currently uses these tables:

| Table         | Purpose                      |
| ------------- | ---------------------------- |
| `users`       | Customer accounts            |
| `products`    | Product information          |
| `orders`      | Customer orders              |
| `order_items` | Items associated with orders |
| `payments`    | Payment records              |
| `email_otps`  | OTP verification records     |
| `sessions`    | Customer sessions            |

The `database/orders.sql` file contains the SQL definitions for the order-related tables.

The remaining required tables must also be created or imported before the application can operate fully. The session store is configured to create its session table automatically.

## 7. Run the Application Locally

After configuring the environment and database, run:

```bash
npm run dev
```

This starts the development server using Nodemon.

Alternatively:

```bash
npm start
```

This starts the application using Node.js.

The application runs at:

```text
http://localhost:3000
```

The backend health endpoint is:

```text
http://localhost:3000/api/health
```

A successful response should look like:

```json
{
  "success": true,
  "message": "IntentCart API is running"
}
```

## 8. Configure External Services

### 8.1 Paystack

Paystack handles customer payments.

To configure it:

1. Create or access a Paystack account.
2. Obtain the appropriate API secret key.
3. Add the secret key to `PAYSTACK_SECRET_KEY`.
4. Configure `PAYSTACK_CALLBACK_URL`.
5. Test payment initialization and verification.

Use test credentials and test payment flows during development. Use live credentials only when the application is ready for real transactions.

### 8.2 Brevo

Brevo handles OTP email delivery.

To configure it:

1. Create or access a Brevo account.
2. Generate an API key.
3. Verify the sender email address.
4. Configure `BREVO_API_KEY`, `BREVO_FROM_EMAIL`, and `BREVO_FROM_NAME`.

The application uses Brevo's transactional email API to deliver OTP messages.

### 8.3 Google Sign-In

Google authentication is integrated through Google's identity services.

To configure it:

1. Create or access a Google Cloud project.
2. Configure the OAuth consent screen as required.
3. Create an OAuth client ID for a web application.
4. Configure the authorized JavaScript origins for your local and production frontend.
5. Add the client ID to `GOOGLE_CLIENT_ID`.

The backend uses the configured client ID to verify Google ID tokens.

## 9. Production Deployment

IntentCart separates frontend hosting, backend hosting, and database hosting.

### 9.1 Database – Railway

The production MySQL database is hosted on Railway.

Deployment configuration requires:

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

These values must match the Railway database connection details.

The backend must use the correct externally accessible database connection details when connecting from Render.

### 9.2 Backend – Render

The Express backend is deployed to Render.

The service runs:

```bash
npm start
```

The production environment must contain all required environment variables, including:

- Database credentials.
- `SESSION_SECRET`.
- `OTP_SECRET`.
- Google OAuth client ID.
- Brevo API credentials.
- Paystack credentials.
- `NODE_ENV=production`.

Render provides the `PORT` environment variable, which the application uses when starting the server.

The backend health endpoint is:

```text
https://intentcart-backend.onrender.com/api/health
```

**Free-tier consideration:** Render Free web services may spin down after periods of inactivity. The first request after inactivity can experience a cold start.

### 9.3 Frontend – Cloudflare Pages

The frontend is hosted on Cloudflare Pages.

The project serves the contents of the `public` directory.

The production deployment command is:

```bash
npx wrangler pages deploy public --project-name=intentcart --branch=master
```

The production frontend is available at:

```text
https://intentcart.pages.dev/
```

### 9.4 API Proxy – Cloudflare Pages Functions

The project includes:

```text
functions/api/[[path]].js
```

This function forwards incoming API requests to the Render backend.

It uses the `API_ORIGIN` environment variable to determine the backend origin.

For production, configure:

```text
API_ORIGIN=https://intentcart-backend.onrender.com
```

This allows frontend requests to use paths such as:

```text
/api/auth/login
/api/products
/api/orders
/api/payments/verify/REFERENCE
/api/dashboard
```

The Cloudflare Pages Function forwards these requests to Render.

## 10. Deployment Verification

After deployment, verify the following:

### Frontend

Open:

```text
https://intentcart.pages.dev/
```

Confirm that the landing page and static assets load correctly.

### Backend

Open:

```text
https://intentcart-backend.onrender.com/api/health
```

Confirm that the health endpoint returns a successful response.

### API Proxy

Open:

```text
https://intentcart.pages.dev/api/health
```

Confirm that Cloudflare successfully forwards the request to Render.

### Database

Confirm that the backend connects successfully to Railway MySQL.

### Authentication

Test:

- Customer registration.
- OTP email delivery.
- Password login.
- OTP login.
- Google Sign-In.
- Logout.
- Access to protected routes.

### Payments

Test payment initialization and transaction verification using Paystack's test environment.

## 11. Deployment Troubleshooting

### Backend Does Not Start

Check:

- Whether all required environment variables are configured.
- Whether the database credentials are correct.
- Whether the database is accessible.
- Whether the dependencies have been installed.

### API Returns 502

Check:

- Whether the Render backend is running.
- Whether the backend health endpoint responds.
- Whether `API_ORIGIN` is configured correctly in Cloudflare Pages.
- Whether the latest backend deployment completed successfully.

### Authentication Does Not Persist

Check:

- Whether the frontend sends requests with credentials.
- Whether CORS allows the frontend origin.
- Whether the session cookie is configured correctly.
- Whether `SESSION_SECRET` is present.
- Whether the MySQL session store is working.

### OTP Emails Are Not Received

Check:

- Brevo API configuration.
- Sender email verification.
- Brevo transactional email logs.
- Spam and junk folders.
- The OTP service logs.

### Payment Verification Fails

Check:

- Paystack secret key configuration.
- Payment reference.
- Transaction amount.
- Currency.
- Paystack transaction status.

## 12. Important Production Security Practices

Before deploying changes to production:

- Keep secret credentials out of source code.
- Use HTTPS for production communication.
- Keep database credentials private.
- Use production environment variables.
- Test authentication and payment flows.
- Avoid exposing sensitive customer information in API responses.
- Review database access permissions.
- Back up important production data.

## 13. Conclusion

IntentCart's deployment architecture separates the frontend, backend, and database into independently hosted services.

This allows the frontend to be delivered through Cloudflare Pages, application logic to run on Render, and persistent data to be managed through Railway MySQL.

The deployment process also integrates Paystack, Brevo, and Google authentication to support the application's core e-commerce functionality.
