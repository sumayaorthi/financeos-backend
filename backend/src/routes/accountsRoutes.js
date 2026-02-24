import express from "express";
import pool from "../config/db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// CREATE ACCOUNT (Protected)
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { name, balance } = req.body;

    // Get user ID from token
    const userId = req.user.userId;

    const newAccount = await pool.query(
      "INSERT INTO accounts (user_id, name, balance) VALUES ($1, $2, $3) RETURNING *",
      [userId, name, balance || 0]
    );

    res.status(201).json({
      message: "Account created successfully",
      account: newAccount.rows[0]
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;

// GET ALL ACCOUNTS FOR LOGGED-IN USER (Protected)
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const accounts = await pool.query(
      "SELECT * FROM accounts WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );

    res.json({
      accounts: accounts.rows
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});