# IntentCart – System Architecture

## 1. Project Overview

IntentCart is a full-stack e-commerce application that allows customers to browse products, manage their shopping cart, create orders, make payments, and track their order activity through a customer dashboard.

The application uses a separate frontend and backend architecture in production. The frontend is hosted on Cloudflare Pages, the backend runs on Render, and application data is stored in a Railway MySQL database.

During local development, the Express backend also serves the frontend files from the `public` directory.

## 2. Technology Stack

### Frontend

- HTML5
- CSS3
- JavaScript
- Bootstrap 5

### Backend

- Node.js
- Express.js
- MySQL2
- Express Session
- Express MySQL Session

### Database

- MySQL

### External Services

- **Paystack:** Payment initialization and transaction verification.
- **Brevo:** OTP email delivery.
- **Google Identity Services:** Google Sign-In authentication.
- **Cloudflare Pages:** Frontend hosting and API proxy.
- **Render:** Backend hosting.
- **Railway:** MySQL database hosting.

## 3. High-Level Architecture

IntentCart follows a client-server architecture.

The frontend handles the user interface and sends HTTP requests to the backend. The backend processes requests, validates information, communicates with external services, and reads or writes data in MySQL.

### Production request flow

```text
                 CUSTOMER'S BROWSER
                         |
                         v
                CLOUDFLARE PAGES
                 Frontend Files
                         |
                         | /api/*
                         v
              CLOUDFLARE PAGES FUNCTION
                   API Proxy
                         |
                         v
                  RENDER SERVER
                  Express Backend
                         |
             +-----------+-----------+
             |           |           |
             v           v           v
          RAILWAY      BREVO      PAYSTACK
           MySQL       Email      Payments
             |
             v
       Application Data
```

Google authentication is another external service used by the backend when customers sign in with Google.

### Local development flow

During local development, Express serves the frontend files and handles API requests from the same application server.

```text
             CUSTOMER'S BROWSER
                     |
                     v
            EXPRESS SERVER
          localhost:3000
                     |
           +---------+---------+
           |                   |
           v                   v
      PUBLIC FILES        API ROUTES
           |                   |
           |                   v
           |              CONTROLLERS
           |                   |
           |                   v
           |               MYSQL DB
           |
           v
       FRONTEND
```

## 4. Project Folder Structure

```text
intentCart/
│
├── database/
│   └── orders.sql
│
├── docs/
│   ├── ACCESSIBILITY.md
│   ├── API.md
│   ├── ARCHITECTURE.md
│   └── DEPLOYMENT.md
│
├── functions/
│   └── api/
│       └── [[path]].js
│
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
│   ├── otp-login.html
│   ├── payment-status.html
│   ├── products.html
│   ├── register.html
│   ├── set-password.html
│   └── verify-otp.html
│
├── src/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── orderController.js
│   │   └── paymentController.js
│   │
│   ├── middleware/
│   │   └── authMiddleware.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── orderRoutes.js
│   │   ├── paymentRoutes.js
│   │   └── productRoutes.js
│   │
│   ├── services/
│   │   ├── otpService.js
│   │   └── paymentService.js
│   │
│   ├── utils/
│   │   └── generateReference.js
│   │
│   ├── app.js
│   └── server.js
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## 5. Backend Architecture

The backend is organized into routes, controllers, middleware, services, configuration, and utility functions.

### Routes

Routes define the API endpoints and connect incoming requests to the appropriate controller functions.

Examples:

- `authRoutes.js` handles authentication endpoints.
- `productRoutes.js` handles product retrieval and filtering.
- `orderRoutes.js` handles order creation and retrieval.
- `paymentRoutes.js` handles payment verification.
- `dashboardRoutes.js` handles customer dashboard requests.

### Controllers

Controllers contain the main application logic.

For example, `orderController.js` validates customer order information, retrieves product prices from the database, calculates the order total, and creates the order records.

### Middleware

Middleware executes before the controller when a request passes through a protected route.

The `requireAuth` middleware checks whether a valid user session exists.

```javascript
exports.requireAuth = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({
      success: false,
      message: "Please sign in to continue.",
    });
  }

  next();
};
```

If the user is not authenticated, the backend returns HTTP 401. Otherwise, the request continues to the controller.

### Services

Services handle operations that involve external systems or reusable application processes.

- `otpService.js` generates, stores, emails, and verifies OTPs.
- `paymentService.js` communicates with Paystack to initialize and verify transactions.

### Database Configuration

`src/config/db.js` creates a MySQL connection pool using environment variables.

Connection pooling allows the application to reuse database connections instead of creating a new connection for every request.

## 6. Authentication Flow

IntentCart supports password-based authentication, OTP authentication, password recovery, and Google Sign-In.

### Registration

1. The customer submits their name, email, and password.
2. The backend validates the information.
3. The password is hashed using bcryptjs.
4. An OTP is generated and sent through Brevo.
5. The customer submits the OTP.
6. The backend verifies the OTP.
7. The customer's account is created in MySQL.
8. A server-side session is created.

### Password Login

1. The customer submits their email and password.
2. The backend retrieves the matching account.
3. It checks whether the account is active and the email is verified.
4. bcryptjs compares the submitted password with the stored password hash.
5. If authentication succeeds, the backend creates a session.
6. The browser receives the session cookie.

### OTP Login

1. The customer requests an OTP.
2. The backend generates and emails the OTP.
3. The customer submits the OTP.
4. The backend verifies the OTP and checks the account.
5. A session is created after successful verification.

### Google Sign-In

1. The customer selects Google Sign-In.
2. Google authentication provides an ID token.
3. The frontend sends the token to the backend.
4. The backend verifies the token using Google's OAuth client.
5. The backend creates or links the customer account.
6. A session is created.

### Session Management

IntentCart uses `express-session` and `express-mysql-session`.

Session information is stored in MySQL rather than relying only on browser storage.

The session cookie is configured with:

- `httpOnly: true` – prevents JavaScript from reading the cookie.
- `secure: true` in production – sends the cookie over secure HTTPS connections.
- `sameSite: "lax"` – applies a browser restriction to some cross-site cookie requests.
- A 24-hour maximum age.

The MySQL session store is configured to clear expired sessions periodically.

## 7. Product Browsing Flow

1. The customer opens the products page.
2. The frontend requests products from `GET /api/products`.
3. The backend retrieves active products from MySQL.
4. Optional query parameters allow filtering by search term, category, minimum price, maximum price, and sorting preference.
5. The backend returns the matching products as JSON.
6. The frontend displays the results.

The backend performs product filtering and sorting using database queries.

## 8. Order Creation Flow

1. The customer selects products and quantities.
2. The customer proceeds to checkout and submits delivery information.
3. The frontend sends the order details to `POST /api/orders`.
4. The backend checks the customer's session.
5. The backend validates the delivery information and product quantities.
6. Product names and prices are retrieved from MySQL.
7. The backend calculates the subtotal, delivery fee, and total.
8. A database transaction creates the order, its order items, and a pending payment record.
9. The backend requests payment initialization from Paystack.
10. The customer receives the Paystack checkout URL.

The backend does not rely on prices submitted by the browser. It retrieves the actual product prices from the database before calculating the order total.

## 9. Payment Processing Flow

IntentCart integrates Paystack for online payments.

### Payment Initialization

The backend sends the customer's email, order amount, reference, and callback URL to Paystack.

The amount is converted from naira to kobo before being sent to the payment provider.

Paystack returns an authorization URL that allows the customer to complete payment.

### Payment Verification

After checkout, the application verifies the transaction using the payment reference.

The backend checks:

- Whether the Paystack transaction was successful.
- Whether the transaction reference matches the order reference.
- Whether the amount matches the expected order total.
- Whether the currency is NGN.

If the transaction passes verification, the order is marked as paid and the payment record is updated.

If verification fails, the application does not mark the order as paid.

## 10. Customer Dashboard Flow

The dashboard endpoint is:

`GET /api/dashboard`

The route is protected by the authentication middleware.

The dashboard controller retrieves information belonging to the currently authenticated customer, including:

- Total orders.
- Paid orders.
- Pending orders.
- Total amount spent on paid orders.
- Five most recent orders.

The backend uses the customer ID stored in the session to ensure that dashboard queries are scoped to the signed-in customer.

## 11. Database Architecture

IntentCart uses MySQL to store application data.

The current database includes the following tables:

| Table         | Purpose                                                |
| ------------- | ------------------------------------------------------ |
| `users`       | Customer account information                           |
| `products`    | Product details and prices                             |
| `orders`      | Customer order records                                 |
| `order_items` | Products and quantities belonging to each order        |
| `payments`    | Payment references and payment statuses                |
| `email_otps`  | OTP hashes, expiry times, and verification information |
| `sessions`    | Server-side login sessions                             |

The `orders.sql` file contains the SQL definitions for the order-related tables.

## 12. Security Measures

IntentCart implements several security measures to protect customer accounts and transactions.

### Password Hashing

Passwords are hashed using bcryptjs before being stored in the database. Plain-text passwords are not stored.

### OTP Protection

OTP values are generated using Node.js cryptographic random number generation.

The application stores an HMAC-SHA256 hash of each OTP rather than the original OTP.

OTP verification also includes:

- Five-minute expiration.
- A maximum of five verification attempts.
- A limit of three OTP requests for the same email and purpose within 15 minutes.
- Secure comparison of OTP hashes.

### Session Security

Authentication uses server-side sessions stored in MySQL.

The session cookie is configured with HTTP-only and production HTTPS security settings.

### Protected Routes

Routes that require authentication use the `requireAuth` middleware.

### Server-Side Order Calculation

The backend retrieves product prices from the database and calculates order totals. This prevents the frontend from determining the final payment amount.

### Payment Verification

The backend verifies transaction status, reference, amount, and currency with Paystack before marking an order as paid.

### Environment Variables

Sensitive configuration values, including database credentials, session secrets, OTP secrets, and payment API keys, are stored in environment variables rather than hardcoded into application source files.

## 13. Deployment Architecture

The production application uses three main hosting services:

| Service          | Responsibility           |
| ---------------- | ------------------------ |
| Cloudflare Pages | Hosts the frontend       |
| Render           | Runs the Express backend |
| Railway          | Hosts the MySQL database |

The Cloudflare Pages Function in `functions/api/[[path]].js` forwards API requests to the Render backend.

The backend connects to Railway MySQL using environment variables configured in the hosting environment.

The local development environment uses XAMPP MySQL and the Express server running on port 3000.

## 14. Conclusion

IntentCart uses a modular backend architecture that separates frontend presentation, request handling, business logic, database operations, and external service integrations.

The architecture supports customer authentication, product browsing, order processing, payment verification, and customer dashboard functionality.

Separating the production frontend, backend, and database makes the application easier to deploy and maintain while allowing each service to handle its specific responsibility.
