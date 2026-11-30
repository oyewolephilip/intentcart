# IntentCart

**A modern e-commerce web application built to make online shopping simple, convenient, and secure.**

[Live Demo](https://intentcart.pages.dev/)

## Overview

IntentCart is a full-stack e-commerce application that allows customers to explore products, manage their shopping carts, place orders, and make online payments.

The application combines a responsive frontend with a Node.js and Express backend, a MySQL database, and integrated authentication and payment services.

## Features

### Authentication and Account Security

- Email and password registration.
- Email OTP verification.
- Password-based login.
- Passwordless OTP login.
- Google Sign-In.
- Password setup and reset.
- Session-based authentication.
- Account status verification.

### Shopping Experience

- Product catalogue.
- Product search and category filtering.
- Price filtering and sorting.
- Shopping cart.
- Checkout and delivery information.
- Order creation and order tracking.

### Payments

- Paystack payment integration.
- Payment verification.
- Payment status management.
- Order and payment reference generation.

### Accessibility

- Dedicated accessibility JavaScript module.
- Accessibility features designed to improve usability.
- Responsive interface for different screen sizes.

See [Accessibility Documentation](docs/ACCESSIBILITY.md).

## Technology Stack

| Area              | Technologies                  |
| ----------------- | ----------------------------- |
| Frontend          | HTML5, CSS3, JavaScript       |
| Backend           | Node.js, Express.js           |
| Database          | MySQL                         |
| Database Driver   | mysql2                        |
| Authentication    | Express Session, Google OAuth |
| Password Security | bcryptjs                      |
| Email             | Brevo                         |
| Payments          | Paystack                      |
| Frontend Hosting  | Cloudflare Pages              |
| Backend Hosting   | Render                        |
| Database Hosting  | Railway                       |
| Version Control   | Git and GitHub                |

## Project Structure

```text
intentCart/
├── database/
│   └── orders.sql
├── docs/
│   ├── ACCESSIBILITY.md
│   ├── API.md
│   ├── ARCHITECTURE.md
│   └── DEPLOYMENT.md
├── functions/
│   └── api/
│       └── [[path]].js
├── public/
│   ├── assets/
│   ├── css/
│   ├── images/
│   ├── js/
│   ├── cart.html
│   ├── checkout.html
│   ├── dashboard.html
│   ├── index.html
│   ├── login.html
│   ├── products.html
│   ├── register.html
│   ├── set-password.html
│   └── payment-status.html
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── app.js
│   └── server.js
├── .env.example
├── .gitignore
├── package.json
└── package-lock.json
```

## Getting Started

### Prerequisites

Install the following:

- Node.js
- npm
- MySQL
- Git

You will also need accounts and credentials for the external services you configure: Brevo, Google Cloud OAuth, and Paystack.

### 1. Clone the repository

```bash
git clone https://github.com/oyewolephilip-analytics/intentcart
cd intentCart
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as your template.

```bash
cp .env.example .env
```

On Windows PowerShell, you can use:

```powershell
Copy-Item .env.example .env
```

Add your own database credentials, session secrets, Google OAuth credentials, Brevo API credentials, and Paystack configuration.

Never commit your `.env` file.

### 4. Configure the database

Create a MySQL database matching your `DB_NAME` configuration.

Import the required database table definitions and product data. The `database/orders.sql` file provides the schema for orders, order items, and payments.

The application also requires the relevant users, products, email OTP, and session tables.

### 5. Start the application

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

The application runs on the configured port, defaulting to:

```text
http://localhost:3000
```

Health check:

```text
http://localhost:3000/api/health
```

## Deployment

IntentCart uses the following deployment architecture:

- **Frontend:** Cloudflare Pages
- **Backend:** Render
- **Database:** Railway MySQL

Cloudflare Pages uses a Functions proxy to forward API requests to the Render backend.

See [Deployment Documentation](docs/DEPLOYMENT.md).

## API Documentation

The backend exposes REST API endpoints for:

- Authentication
- Products
- Orders
- Payments
- Dashboard

See [API Documentation](docs/API.md).

## Architecture

See [Architecture Documentation](docs/ARCHITECTURE.md) for an explanation of how the frontend, backend, database, and external services work together.

## Security Considerations

- Passwords are hashed using bcrypt.
- Authentication uses server-side sessions.
- Session cookies are HTTP-only.
- OTP values are hashed before database storage.
- OTP expiration and verification-attempt limits are implemented.
- Sensitive credentials are stored in environment variables.
- Payment verification is handled through the backend.

## Project Status

IntentCart is an actively developed project. Features and documentation may evolve as development continues.

## Author

**Philip Oyewole**

GitHub: [oyewolephilip-analytics](https://github.com/oyewolephilip-analytics)

LinkedIn: [Philip Oyewole](https://www.linkedin.com/in/oyewole-philip-19b041329/)

---

_Built with a focus on practical full-stack development, security, accessibility, and user experience._
