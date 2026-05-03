require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

const gachaLimiter = rateLimit({
  windowMs: 10 * 1000, 
  max: 10,
  message: { error: 'Sabar! Jangan spam tombol gacha, tunggu 10 detik.' }
});

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

app.post('/api/register', async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id, username, balance',
      [username, password]
    );
    res.json({ success: true, user: result.rows[0] });
  } catch (err) {
    res.status(400).json({ error: 'Username sudah terpakai' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await pool.query('SELECT id, username, balance FROM users WHERE username = $1 AND password = $2', [username, password]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Username atau password salah' });
    res.json({ success: true, user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/topup', async (req, res) => {
  const { userId, amount } = req.body;
  try {
    const result = await pool.query(
      'UPDATE users SET balance = balance + $1 WHERE id = $2 RETURNING balance',
      [amount, userId]
    );
    res.json({ success: true, balance: result.rows[0].balance });
  } catch (err) {
    res.status(500).json({ error: 'Gagal top up' });
  }
});

app.post('/api/roll', gachaLimiter, async (req, res) => {
  const { userId } = req.body;
  const GACHA_PRICE = 100;

  try {
    const userRes = await pool.query('SELECT balance FROM users WHERE id = $1', [userId]);
    if (userRes.rows[0].balance < GACHA_PRICE) {
      return res.status(400).json({ error: 'Koin tidak cukup! Silakan Top Up.' });
    }

    await pool.query('UPDATE users SET balance = balance - $1 WHERE id = $2', [GACHA_PRICE, userId]);

    const rand = Math.random() * 100;
    let selectedRarity;

    if (rand < 1) { 
      selectedRarity = 'UR'; // 1% chance
    } else if (rand < 5) {
      selectedRarity = "SSR" // 5% chance
    } else if (rand < 25) { 
      selectedRarity = 'SR';  // 20% chance
    } else { 
      selectedRarity = 'R';   // 75% chance
    }

    const itemPools = {
      'UR': [
        { name: 'Star of Calvaria', img: 'https://placehold.co/200x200/000000/FFF?text=Star+of+Calvaria' },
        { name: 'Black Hole Creator', img: 'https://placehold.co/200x200/000000/FFF?text=Black+Hole+Creator' },
        { name: 'Genesis', img: 'https://placehold.co/200x200/000000/FFF?text=Genesis' }
      ],
      'SSR': [
        { name: 'Pedang Excalibur', img: 'https://placehold.co/200x200/FFD700/000?text=Excalibur' },
        { name: 'Tongkat Sihir Merlin', img: 'https://placehold.co/200x200/FFD700/000?text=Merlin+Staff' },
        { name: 'Busur Apollo', img: 'https://placehold.co/200x200/FFD700/000?text=Apollo+Bow' }
      ],
      'SR': [
        { name: 'Tameng Baja', img: 'https://placehold.co/200x200/8A2BE2/FFF?text=Tameng+Baja' },
        { name: 'Pedang Perak', img: 'https://placehold.co/200x200/8A2BE2/FFF?text=Pedang+Perak' },
        { name: 'Jubah Assassin', img: 'https://placehold.co/200x200/8A2BE2/FFF?text=Jubah+Assassin' }
      ],
      'R': [
        { name: 'Ranting Kayu', img: 'https://placehold.co/200x200/8B4513/FFF?text=Ranting' },
        { name: 'Batu Kerikil', img: 'https://placehold.co/200x200/8B4513/FFF?text=Kerikil' },
        { name: 'Sepatu Bolong', img: 'https://placehold.co/200x200/8B4513/FFF?text=Sepatu+Bolong' },
        { name: 'Baju Lusuh', img: 'https://placehold.co/200x200/8B4513/FFF?text=Baju+Lusuh' }
      ]
    };

    const availableItems = itemPools[selectedRarity];
    const randomIndex = Math.floor(Math.random() * availableItems.length);
    const wonItem = availableItems[randomIndex];

    const itemRes = await pool.query(
      'INSERT INTO gacha_inventory (user_id, item_name, rarity, image_url) VALUES ($1, $2, $3, $4) RETURNING *',
      [userId, wonItem.name, selectedRarity, wonItem.img]
    );

    res.json({ success: true, item: itemRes.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Gagal roll gacha' });
  }
});

app.get('/api/inventory/:userId', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM gacha_inventory WHERE user_id = $1 ORDER BY pulled_at DESC', [req.params.userId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil inventory' });
  }
});

app.delete('/api/inventory/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;

    const itemRes = await pool.query('SELECT user_id, rarity FROM gacha_inventory WHERE id = $1', [itemId]);
    
    if (itemRes.rows.length === 0) {
      return res.status(404).json({ error: 'Item tidak ditemukan' });
    }

    const item = itemRes.rows[0];
    const userId = item.user_id;

    let refundAmount = 0;
    if (item.rarity === 'UR') refundAmount = 500;
    else if (item.rarity === 'SSR') refundAmount = 100;
    else if (item.rarity === 'SR') refundAmount = 50;
    else refundAmount = 10;

    await pool.query('DELETE FROM gacha_inventory WHERE id = $1', [itemId]);

    const userRes = await pool.query(
      'UPDATE users SET balance = balance + $1 WHERE id = $2 RETURNING balance',
      [refundAmount, userId]
    );

    res.json({ 
      success: true, 
      message: `Item terjual seharga ${refundAmount} Crystal`,
      refundedAmount: refundAmount,
      newBalance: userRes.rows[0].balance 
    });
    
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menjual item' });
  }
});

app.listen(process.env.PORT || 5000, () => console.log('Backend Running!'));