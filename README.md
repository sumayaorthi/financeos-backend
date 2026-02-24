#  FinanceOS Backend

FinanceOS is a full-stack personal finance management system.  
This repository contains the backend API built with **Node.js, Express, and PostgreSQL**, implementing secure authentication, transactional balance updates, and financial analytics.


##  Features

###  Authentication
- User registration with password hashing (bcrypt)
- JWT-based login system
- Protected routes using middleware
- Environment-based secret management

###  Accounts
- Create multiple accounts per user
- Foreign key relationships
- Automatic cascade delete
- Account balance tracking

###  Transactions
- Income and expense tracking
- Atomic balance updates using database transactions (BEGIN / COMMIT / ROLLBACK)
- Prevent overdraft (insufficient balance protection)
- Transaction filtering (by account, type)
- Pagination support
- Summary analytics endpoint

###  Analytics
- Total income
- Total expense
- Net financial balance
- Aggregation using SQL CASE and COALESCE



##  Tech Stack

- **Node.js**
- **Express.js**
- **PostgreSQL (Neon Cloud)**
- **JWT Authentication**
- **bcrypt**
- **ES Modules**
- RESTful API Design



##  Project Structure