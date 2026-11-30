# IntentCart – API Documentation

## 1. Introduction

The IntentCart API is a REST-style backend built with Node.js and Express.js.

It handles customer authentication, product retrieval, order creation, payment verification, and customer dashboard data.

### Base URLs

**Local development**

```text
http://localhost:3000/api
```

**Production**

```text
https://intentcart.pages.dev/api
```

In production, Cloudflare Pages Functions forward API requests to the Render backend.

## 2. Authentication

IntentCart uses server-side sessions for authentication.

After successful authentication, the backend creates a session and sends a session cookie to the browser.

For authenticated requests, the frontend should include credentials:

```javascript
fetch("/api/dashboard", {
  method: "GET",
  credentials: "include",
});
```

The backend uses the `requireAuth` middleware to protect routes that require a signed-in customer.

If the customer is not authenticated, the API returns:

```json
{
  "success": false,
  "message": "Please sign in to continue."
}
```

HTTP status: `401 Unauthorized`.

## 3. Authentication Endpoints

Base path: `/api/auth`

| Method | Endpoint                | Description                                                                   | Authentication |
| ------ | ----------------------- | ----------------------------------------------------------------------------- | -------------- |
| GET    | `/config`               | Retrieves public authentication configuration, including the Google Client ID | No             |
| POST   | `/register/request-otp` | Requests an OTP during registration                                           | No             |
| POST   | `/register/verify-otp`  | Verifies the registration OTP and creates the account                         | No             |
| POST   | `/login`                | Authenticates a customer using email and password                             | No             |
| POST   | `/login/request-otp`    | Requests an OTP for OTP login                                                 | No             |
| POST   | `/login/verify-otp`     | Verifies the login OTP                                                        | No             |
| POST   | `/password/request-otp` | Requests an OTP for password recovery                                         | No             |
| POST   | `/password/set`         | Verifies the OTP and sets a new password                                      | No             |
| POST   | `/google`               | Authenticates a customer using a Google ID token                              | No             |
| GET    | `/me`                   | Retrieves the currently authenticated customer                                | Yes            |
| POST   | `/logout`               | Ends the current session                                                      | Yes            |

### Example: Get Current Customer

**Request**

```http
GET /api/auth/me
```

**Purpose**

Retrieves the currently authenticated customer's account information.

The request must include the session cookie.

### Example: Logout

**Request**

```http
POST /api/auth/logout
```

**Purpose**

Destroys the current server-side session and clears the session cookie.

## 4. Product Endpoints

Base path: `/api/products`

| Method | Endpoint | Description                                                   | Authentication |
| ------ | -------- | ------------------------------------------------------------- | -------------- |
| GET    | `/`      | Retrieves active products with optional filtering and sorting | No             |

### Supported Query Parameters

| Parameter  | Purpose                                          |
| ---------- | ------------------------------------------------ |
| `q`        | Searches product names, brands, and descriptions |
| `category` | Filters products by category                     |
| `minPrice` | Sets the minimum product price                   |
| `maxPrice` | Sets the maximum product price                   |
| `sort`     | Controls the sorting order                       |

### Supported Sorting Values

| Value        | Description                     |
| ------------ | ------------------------------- |
| `price_asc`  | Lowest price first              |
| `price_desc` | Highest price first             |
| `newest`     | Newest products first           |
| `name`       | Alphabetical product name order |

### Example Request

```http
GET /api/products?q=phone&sort=price_asc
```

### Example Response Structure

```json
{
  "success": true,
  "count": 2,
  "products": []
}
```

The `products` array contains the matching product records returned by the backend.

## 5. Order Endpoints

Base path: `/api/orders`

| Method | Endpoint      | Description                                                | Authentication |
| ------ | ------------- | ---------------------------------------------------------- | -------------- |
| POST   | `/`           | Creates a customer order and initializes its payment       | Yes            |
| GET    | `/:reference` | Retrieves an order belonging to the authenticated customer | Yes            |

### Create Order

**Request**

```http
POST /api/orders
```

**Purpose**

Creates an order using the customer's delivery information and selected products.

The backend:

1. Validates the submitted customer information.
2. Validates product IDs and quantities.
3. Retrieves product names and prices from MySQL.
4. Calculates the subtotal, delivery fee, and total.
5. Creates the order, order items, and pending payment record inside a database transaction.
6. Initializes payment through Paystack.

The backend calculates the final amount using database prices rather than trusting prices submitted by the browser.

**Successful response structure**

```json
{
  "success": true,
  "authorizationUrl": "PAYSTACK_CHECKOUT_URL",
  "accessCode": "PAYSTACK_ACCESS_CODE",
  "reference": "ORDER_REFERENCE",
  "total": 0
}
```

The values shown above are illustrative placeholders.

### Retrieve Order

**Request**

```http
GET /api/orders/ORDER_REFERENCE
```

**Purpose**

Retrieves an order and its associated items.

The backend checks both the order reference and the authenticated customer's user ID before returning the order.

## 6. Payment Endpoints

Base path: `/api/payments`

| Method | Endpoint             | Description                                  | Authentication                           |
| ------ | -------------------- | -------------------------------------------- | ---------------------------------------- |
| GET    | `/verify/:reference` | Verifies a payment transaction with Paystack | No route-level authentication middleware |

### Verify Payment

**Request**

```http
GET /api/payments/verify/ORDER_REFERENCE
```

**Purpose**

Verifies a transaction using its payment reference.

The backend communicates with Paystack and checks:

- Transaction status.
- Transaction reference.
- Transaction amount.
- Transaction currency.

The expected currency is NGN, and the transaction amount must match the order total converted to kobo.

If verification succeeds, the backend updates the order payment status to `paid` and the payment status to `success`.

If verification fails, the order is not marked as paid.

**Important:** This endpoint does not currently use the `requireAuth` middleware at the route level. Payment verification is performed against the stored order reference and Paystack transaction details.

## 7. Customer Dashboard Endpoint

Base path: `/api/dashboard`

| Method | Endpoint | Description                              | Authentication |
| ------ | -------- | ---------------------------------------- | -------------- |
| GET    | `/`      | Retrieves customer dashboard information | Yes            |

### Retrieve Dashboard

**Request**

```http
GET /api/dashboard
```

**Purpose**

Retrieves dashboard information for the currently authenticated customer.

The response includes:

- Total number of orders.
- Number of paid orders.
- Number of pending orders.
- Total amount spent on paid orders.
- Five most recent orders.

The backend uses the authenticated customer's session ID to retrieve only that customer's order information.

## 8. Health Check Endpoints

These endpoints help confirm that the backend is running.

| Method | Endpoint      | Description                                      |
| ------ | ------------- | ------------------------------------------------ |
| GET    | `/health`     | Checks backend availability                      |
| GET    | `/api/health` | Checks backend availability through the API path |

### Example Request

```http
GET /api/health
```

### Example Response

```json
{
  "success": true,
  "message": "IntentCart API is running"
}
```

## 9. HTTP Status Codes

The API uses standard HTTP response status codes.

| Status Code | Meaning                                          |
| ----------- | ------------------------------------------------ |
| 200         | Request completed successfully                   |
| 201         | Resource created successfully                    |
| 400         | Invalid request or validation failure            |
| 401         | Authentication required or authentication failed |
| 404         | Requested resource not found                     |
| 500         | Internal server error                            |

The exact status code depends on the endpoint and the result of the operation.

## 10. External API Integrations

### Paystack

Used for:

- Initializing customer payments.
- Redirecting customers to the payment checkout page.
- Verifying completed transactions.

### Brevo

Used for:

- Sending registration OTPs.
- Sending login OTPs.
- Sending password recovery OTPs.

### Google Authentication

Used for:

- Google Sign-In.
- Verifying Google ID tokens on the backend.
- Creating or linking customer accounts.

## 11. API Security

The API uses several security measures:

- Server-side session authentication.
- Protected customer routes.
- bcryptjs password hashing.
- HMAC-SHA256 OTP hashing.
- OTP expiration and verification-attempt limits.
- CORS origin restrictions.
- Environment variables for sensitive credentials.
- Backend-side product price retrieval and order calculations.
- Paystack transaction verification.

## 12. Conclusion

The IntentCart API provides the communication layer between the frontend, backend, database, and external services.

Its endpoints support the core e-commerce operations, including customer authentication, product browsing, order management, payment verification, and dashboard reporting.
