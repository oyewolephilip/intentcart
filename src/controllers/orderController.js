const db = require("../config/db");
const generateReference = require("../utils/generateReference");
const { initializePayment } = require("../services/paymentService");

const DELIVERY_FEE = 2000;

async function createOrder(req, res) {
  let connection;

  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      deliveryState,
      deliveryNote,
      items,
    } = req.body;

    // Validate customer details
    if (
      !customerName ||
      !customerEmail ||
      !customerPhone ||
      !deliveryAddress ||
      !deliveryState
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required delivery details.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address.",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    if (items.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Too many different products in one order.",
      });
    }

    // Validate and combine duplicate product IDs
    const quantities = new Map();

    for (const item of items) {
      const id = Number(item.id);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(id) ||
        id < 1 ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 20
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity.",
        });
      }

      quantities.set(id, (quantities.get(id) || 0) + quantity);
    }

    for (const quantity of quantities.values()) {
      if (quantity > 20) {
        return res.status(400).json({
          success: false,
          message: "Maximum quantity per product is 20.",
        });
      }
    }

    connection = await db.getConnection();

    const productIds = [...quantities.keys()];
    const placeholders = productIds.map(() => "?").join(",");

    // Never trust prices sent by the browser
    const [products] = await connection.execute(
      `SELECT id, name, price FROM products
             WHERE id IN (${placeholders})`,
      productIds,
    );

    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more products are unavailable.",
      });
    }

    let subtotal = 0;

    const verifiedItems = products.map((product) => {
      const price = Number(product.price);
      const quantity = quantities.get(Number(product.id));

      if (!Number.isFinite(price) || price < 0) {
        throw new Error("A product has an invalid price.");
      }

      subtotal += price * quantity;

      return {
        id: product.id,
        name: product.name,
        price,
        quantity,
      };
    });

    subtotal = Number(subtotal.toFixed(2));
    const total = Number((subtotal + DELIVERY_FEE).toFixed(2));
    const reference = generateReference();

    await connection.beginTransaction();

    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
                reference,
                customer_name,
                customer_email,
                customer_phone,
                delivery_address,
                delivery_state,
                delivery_note,
                subtotal,
                delivery_fee,
                total
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        reference,
        customerName.trim(),
        customerEmail.trim().toLowerCase(),
        customerPhone.trim(),
        deliveryAddress.trim(),
        deliveryState.trim(),
        deliveryNote?.trim() || null,
        subtotal,
        DELIVERY_FEE,
        total,
      ],
    );

    const orderId = orderResult.insertId;

    for (const item of verifiedItems) {
      await connection.execute(
        `INSERT INTO order_items (
                    order_id,
                    product_id,
                    product_name,
                    unit_price,
                    quantity
                ) VALUES (?, ?, ?, ?, ?)`,
        [orderId, item.id, item.name, item.price, item.quantity],
      );
    }

    await connection.execute(
      `INSERT INTO payments (
                order_id,
                reference,
                amount,
                provider,
                status
            ) VALUES (?, ?, ?, 'paystack', 'pending')`,
      [orderId, reference, total],
    );

    await connection.commit();

    // Initialize payment only after saving the order
    let payment;

    try {
      payment = await initializePayment({
        email: customerEmail.trim().toLowerCase(),
        amount: total,
        reference,
      });
    } catch (paymentError) {
      await db.execute(
        `UPDATE orders SET payment_status = 'failed'
                 WHERE reference = ?`,
        [reference],
      );

      await db.execute(
        `UPDATE payments SET status = 'failed'
                 WHERE reference = ?`,
        [reference],
      );

      throw paymentError;
    }

    return res.status(201).json({
      success: true,
      message: "Order created. Continue to payment.",
      reference,
      authorizationUrl: payment.authorization_url,
      accessCode: payment.access_code,
      total,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (_) {}
    }

    console.error("Create order error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create your order. Please try again.",
    });
  } finally {
    if (connection) connection.release();
  }
}

async function getOrder(req, res) {
  try {
    const { reference } = req.params;

    const [orders] = await db.execute(
      `SELECT
                id,
                reference,
                customer_name,
                customer_email,
                customer_phone,
                delivery_address,
                delivery_state,
                subtotal,
                delivery_fee,
                total,
                payment_status,
                created_at
             FROM orders
             WHERE reference = ?`,
      [reference],
    );

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orders[0];

    const [items] = await db.execute(
      `SELECT product_id, product_name, unit_price, quantity
             FROM order_items
             WHERE order_id = ?`,
      [order.id],
    );

    return res.json({
      success: true,
      order: {
        ...order,
        items,
      },
    });
  } catch (error) {
    console.error("Get order error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve order.",
    });
  }
}

module.exports = {
  createOrder,
  getOrder,
};
