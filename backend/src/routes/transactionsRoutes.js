import express from "express";
import pool from "../config/db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

/* =========================================================
   CREATE TRANSACTION (Protected)
========================================================= */
router.post("/", authMiddleware, async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.userId;
    const {
      account_id,
      amount,
      type,
      category,
      description,
      transaction_date
    } = req.body;

    /* -------------------------
       1️. Basic Validation
    -------------------------- */
    if (!account_id || !amount || !type || !transaction_date) {
      return res.status(400).json({
        message: "account_id, amount, type, and transaction_date are required"
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        message: "Amount must be greater than 0"
      });
    }

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({
        message: "Type must be either 'income' or 'expense'"
      });
    }

    /* -------------------------
       2️. Verify Account Ownership
    -------------------------- */
    const accountResult = await client.query(
      "SELECT * FROM accounts WHERE id = $1 AND user_id = $2",
      [account_id, userId]
    );

    if (accountResult.rows.length === 0) {
      return res.status(404).json({ message: "Account not found" });
    }

    const currentBalance = parseFloat(accountResult.rows[0].balance);

    /* -------------------------
       3️. Prevent Negative Balance
    -------------------------- */
    if (type === "expense" && currentBalance < amount) {
      return res.status(400).json({
        message: "Insufficient balance"
      });
    }

    /* -------------------------
       4️. Start DB Transaction
    -------------------------- */
    await client.query("BEGIN");

    const newTransaction = await client.query(
      `INSERT INTO transactions 
      (user_id, account_id, amount, type, category, description, transaction_date)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [userId, account_id, amount, type, category || null, description || null, transaction_date]
    );

    /* -------------------------
       5️. Update Account Balance
    -------------------------- */
    const balanceUpdateQuery =
      type === "income"
        ? `UPDATE accounts SET balance = balance + $1 WHERE id = $2`
        : `UPDATE accounts SET balance = balance - $1 WHERE id = $2`;

    await client.query(balanceUpdateQuery, [amount, account_id]);

    /* -------------------------
       6️. Commit
    -------------------------- */
    await client.query("COMMIT");

    res.status(201).json({
      message: "Transaction created successfully",
      transaction: newTransaction.rows[0]
    });

  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    res.status(500).json({ message: "Server error" });
  } finally {
    client.release();
  }
});

/* =========================================================
   TRANSACTION SUMMARY (Protected)
========================================================= */
router.get("/summary", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const summaryQuery = `
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense
      FROM transactions
      WHERE user_id = $1
    `;

    const result = await pool.query(summaryQuery, [userId]);

    const totalIncome = parseFloat(result.rows[0].total_income);
    const totalExpense = parseFloat(result.rows[0].total_expense);

    res.json({
      totalIncome,
      totalExpense,
      net: totalIncome - totalExpense
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================================================
   GET TRANSACTIONS WITH PAGINATION (Protected)
   Filters: account_id, type
   Pagination: page, limit
========================================================= */
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const { account_id, type } = req.query;

    // Pagination defaults
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const offset = (page - 1) * limit;

    let baseQuery = `
      FROM transactions
      WHERE user_id = $1
    `;

    const values = [userId];
    let paramIndex = 2;

    // Filter by account
    if (account_id) {
      baseQuery += ` AND account_id = $${paramIndex}`;
      values.push(account_id);
      paramIndex++;
    }

    // Filter by type
    if (type) {
      if (!["income", "expense"].includes(type)) {
        return res.status(400).json({
          message: "Invalid transaction type filter"
        });
      }

      baseQuery += ` AND type = $${paramIndex}`;
      values.push(type);
      paramIndex++;
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) ${baseQuery}`;
    const countResult = await pool.query(countQuery, values);
    const total = parseInt(countResult.rows[0].count);

    // Add pagination to query
    const dataQuery = `
      SELECT * ${baseQuery}
      ORDER BY transaction_date DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const dataValues = [...values, limit, offset];

    const transactions = await pool.query(dataQuery, dataValues);

    res.json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      transactions: transactions.rows
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;