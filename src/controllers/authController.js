const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken } = require('../middleware/auth');

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

async function register(req, res) {
  try {
    const { name, email, password, phone = '' } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Full name is required' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await db.get('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const result = await db.run(
      'INSERT INTO users (name, email, password_hash, phone) VALUES (?, ?, ?, ?)',
      [String(name).trim(), normalizedEmail, passwordHash, String(phone).trim()]
    );

    const user = await db.get(
      'SELECT id, name, email, phone, created_at FROM users WHERE id = ?',
      [result.lastID]
    );
    const token = signToken({ id: user.id, email: user.email, name: user.name, role: 'user' });
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await db.get('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(String(password), user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken({ id: user.id, email: user.email, name: user.name, role: 'user' });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        created_at: user.created_at
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function logout(_req, res) {
  res.json({ message: 'Logged out successfully' });
}

async function getProfile(req, res) {
  try {
    const user = await db.get(
      'SELECT id, name, email, phone, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function updateProfile(req, res) {
  try {
    const { name, phone = '' } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }
    await db.run('UPDATE users SET name = ?, phone = ? WHERE id = ?', [
      String(name).trim(),
      String(phone).trim(),
      req.user.id
    ]);
    const user = await db.get(
      'SELECT id, name, email, phone, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Current password and new password (min 6 chars) are required' });
    }
    const user = await db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const valid = await bcrypt.compare(String(currentPassword), user.password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    const hash = await bcrypt.hash(String(newPassword), 10);
    await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function listAddresses(req, res) {
  try {
    const addresses = await db.query(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
      [req.user.id]
    );
    res.json({ addresses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createAddress(req, res) {
  try {
    const { label = 'Home', full_name, phone, street, city, state, postal_code, country = 'India', is_default = false } = req.body;
    if (!full_name || !phone || !street || !city || !state || !postal_code) {
      return res.status(400).json({ error: 'All address fields are required' });
    }
    if (is_default) {
      await db.run('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }
    const result = await db.run(
      `INSERT INTO addresses (user_id, label, full_name, phone, street, city, state, postal_code, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, label, full_name, phone, street, city, state, postal_code, country, is_default ? 1 : 0]
    );
    const address = await db.get('SELECT * FROM addresses WHERE id = ?', [result.lastID]);
    res.status(201).json({ address });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteAddress(req, res) {
  try {
    const id = Number(req.params.id);
    await db.run('DELETE FROM addresses WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ message: 'Address removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  changePassword,
  listAddresses,
  createAddress,
  deleteAddress
};
