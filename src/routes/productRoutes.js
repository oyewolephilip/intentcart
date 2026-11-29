const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const { q, category, minPrice, maxPrice, sort } = req.query;

    let sql = `
      SELECT *
      FROM products
      WHERE is_active = 1
    `;

    const values = [];

    if (q) {
      sql += `
        AND (
          name LIKE ?
          OR brand LIKE ?
          OR description LIKE ?
        )
      `;

      const searchTerm = `%${q}%`;

      values.push(searchTerm, searchTerm, searchTerm);
    }

    if (category) {
      sql += " AND category = ?";
      values.push(category);
    }

    if (minPrice !== undefined && minPrice !== "") {
      sql += " AND price >= ?";
      values.push(Number(minPrice));
    }

    if (maxPrice !== undefined && maxPrice !== "") {
      sql += " AND price <= ?";
      values.push(Number(maxPrice));
    }

    const sortOptions = {
      price_asc: "price ASC",
      price_desc: "price DESC",
      newest: "created_at DESC",
      name: "name ASC",
    };

    sql += ` ORDER BY ${sortOptions[sort] || "id DESC"}`;

    const [products] = await db.execute(sql, values);

    res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
