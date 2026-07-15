require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());

console.log("DB Host from Env:", process.env.DB_HOST);

// Connection to Aiven
const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        // We added || 'ca.pem' so it won't be undefined anymore
        ca: fs.readFileSync(path.join(__dirname, process.env.AIVEN_CA_PATH || 'ca.pem')),
        rejectUnauthorized: false
    }
});
const SK = process.env.PAYSTACK_SECRET_KEY;

// Register
app.post('/api/register', async (req, res) => {
    const { gov_id, first_name, last_name, email, password, card_number } = req.body;
    const [u] = await db.execute("INSERT INTO user (gov_id, first_name, last_name, email, password) VALUES (?,?,?,?,?)", [gov_id, first_name, last_name, email, password]);
    await db.execute("INSERT INTO bus_card (user_id, card_number) VALUES (?,?)", [u.insertId, card_number]);
    res.send("Done");
});

// Login
app.post('/api/login', async (req, res) => {
    const [users] = await db.execute("SELECT * FROM user WHERE email = ? AND password = ?", [req.body.email, req.body.password]);
    if (users.length > 0) {
        const [cards] = await db.execute("SELECT * FROM bus_card WHERE user_id = ?", [users[0].id]);
        res.json({ user: users[0], card: cards[0] });
    } else { res.status(401).send("Fail"); }
});

// Paystack Initialize
app.post('/api/pay', async (req, res) => {
    const { email, amount, cardNumber } = req.body;
    const response = await axios.post('https://api.paystack.co/transaction/initialize', 
    { email, amount: amount * 100, callback_url: "http://localhost:5173", metadata: { cardNumber } },
    { headers: { Authorization: `Bearer ${SK}` } });
    res.json(response.data.data);
});

// Paystack Verify
app.get('/api/verify/:ref', async (req, res) => {
    const [exist] = await db.execute("SELECT * FROM transactions WHERE reference = ?", [req.params.ref]);
    if (exist.length > 0) return res.send("Already done");

    const response = await axios.get(`https://api.paystack.co/transaction/verify/${req.params.ref}`, 
    { headers: { Authorization: `Bearer ${SK}` } });

    if (response.data.data.status === 'success') {
        const { amount, metadata } = response.data.data;
        await db.execute("INSERT INTO transactions (reference, card_number, amount) VALUES (?,?,?)", [req.params.ref, metadata.cardNumber, amount / 100]);
        await db.execute("UPDATE bus_card SET balance = balance + ? WHERE card_number = ?", [amount / 100, metadata.cardNumber]);
        res.send("Success");
    }
});

app.get('/api/balance/:cardNumber', async (req, res) => {
    try {
        const [rows] = await db.execute("SELECT balance FROM bus_card WHERE card_number = ?", [req.params.cardNumber]);
        res.json(rows[0]);
    } catch (err) { res.status(500).send(err.message); }
});

app.listen(5000, () => console.log("Server on 5000"));