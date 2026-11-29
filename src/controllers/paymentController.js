const db = require("../config/db");
const { verifyPayment } = require("../services/paymentService");

async function verifyOrderPayment(req, res) {
  try {
    const { reference } = req.params;

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: "Payment reference is required.",
      });
    }

    const [orders] = await db.execute(
      `SELECT id, reference, total, payment_status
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

    // Already verified: don't unnecessarily verify again
    if (order.payment_status === "paid") {
      return res.json({
        success: true,
        paid: true,
        message: "Payment already confirmed.",
        reference,
      });
    }

    const transaction = await verifyPayment(reference);

    const expectedAmount = Math.round(Number(order.total) * 100);

    const paymentIsValid =
      transaction.status === "success" &&
      transaction.reference === reference &&
      Number(transaction.amount) === expectedAmount &&
      transaction.currency === "NGN";

    if (!paymentIsValid) {
      if (
        transaction.status === "failed" ||
        transaction.status === "abandoned"
      ) {
        await db.execute(
          `UPDATE orders SET payment_status = 'failed'
                     WHERE id = ? AND payment_status = 'pending'`,
          [order.id],
        );

        await db.execute(
          `UPDATE payments SET status = 'failed'
                     WHERE reference = ? AND status = 'pending'`,
          [reference],
        );
      }

      return res.status(400).json({
        success: false,
        paid: false,
        message: "Payment has not been confirmed.",
      });
    }

    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      await connection.execute(
        `UPDATE orders
                 SET payment_status = 'paid'
                 WHERE id = ? AND payment_status = 'pending'`,
        [order.id],
      );

      await connection.execute(
        `UPDATE payments
                 SET status = 'success'
                 WHERE reference = ? AND status = 'pending'`,
        [reference],
      );

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    return res.json({
      success: true,
      paid: true,
      message: "Payment successfully verified.",
      reference,
    });
  } catch (error) {
    console.error("Payment verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify payment right now.",
    });
  }
}

module.exports = {
  verifyOrderPayment,
};
