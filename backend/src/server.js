import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import pool from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import accountsRoutes from "./routes/accountsRoutes.js";
import transactionsRoutes from "./routes/transactionsRoutes.js";

dotenv.config();

const app = express();

// Middlewares
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
//app.use(helmet());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/accounts", accountsRoutes);
app.use("/api/transactions", transactionsRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("FinanceOS API is running...");
});

const PORT = process.env.PORT || 5000;

// Test database connection
//pool.query("SELECT NOW()")
 // .then(res => {
  //  console.log("Database connected at:", res.rows[0].now);
 // })
  //.catch(err => {
   // console.error("Database connection error:", err);
 // });


app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
