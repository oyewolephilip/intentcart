const db = require("../config/db");

async function getDashboard(req, res) {
  try {
    const userId = req.session.user.id;

    // Retrieve the customer's order statistics
    const [stats] = await db.execute(
      `SELECT
          COUNT(*) AS totalOrders,
          SUM(payment_status = 'paid') AS successfulOrders,
          SUM(payment_status = 'pending') AS pendingOrders,
          COALESCE(
            SUM(CASE
              WHEN payment_status = 'paid' THEN total
              ELSE 0
            END),
            0
          ) AS totalSpent
       FROM orders
       WHERE user_id = ?`,
      [userId],
    );

    // Retrieve the customer's five most recent orders
    const [recentOrders] = await db.execute(
      `SELECT
          o.reference,
          o.subtotal,
          o.delivery_fee,
          o.total,
          o.payment_status,
          o.created_at,
          COUNT(oi.id) AS itemCount
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = ?
       GROUP BY
          o.id,
          o.reference,
          o.subtotal,
          o.delivery_fee,
          o.total,
          o.payment_status,
          o.created_at
       ORDER BY o.created_at DESC
       LIMIT 5`,
      [userId],
    );

    return res.status(200).json({
      success: true,
      stats: {
        totalOrders: Number(stats[0].totalOrders || 0),
        successfulOrders: Number(stats[0].successfulOrders || 0),
        pendingOrders: Number(stats[0].pendingOrders || 0),
        totalSpent: Number(stats[0].totalSpent || 0),
      },
      recentOrders,
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard information.",
    });
  }
}

module.exports = { getDashboard };
