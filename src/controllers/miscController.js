const db = require('../db');

async function subscribeNewsletter(req, res) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    const existing = await db.get('SELECT id FROM newsletter_subscribers WHERE email = ?', [email]);
    if (existing) {
      return res.json({ message: 'You are already subscribed to AB updates!' });
    }
    await db.run('INSERT INTO newsletter_subscribers (email) VALUES (?)', [email]);
    res.status(201).json({ message: 'Subscribed successfully! Welcome to AB.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function submitContact(req, res) {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'All contact form fields are required' });
    }
    await db.run(
      'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
      [name.trim(), email.trim(), subject.trim(), message.trim()]
    );
    res.status(201).json({ message: 'Thank you! Our AB support team will respond within 24 hours.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  subscribeNewsletter,
  submitContact
};
