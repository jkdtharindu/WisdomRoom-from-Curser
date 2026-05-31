require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const { seedIfEmpty } = require('./db/seed');
seedIfEmpty();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const mealsRoutes = require('./routes/meals');
const groceryRoutes = require('./routes/grocery');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

const sessionsDir = path.dirname(process.env.SESSIONS_DB_PATH || './db/sessions.db');
if (!fs.existsSync(sessionsDir)) {
  fs.mkdirSync(sessionsDir, { recursive: true });
}

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(cors({ origin: true, credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(session({
  store: new SQLiteStore({ db: 'sessions.db', dir: sessionsDir }),
  secret: process.env.SESSION_SECRET || 'wisdomroot_secret_key_change_in_production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    sameSite: 'lax'
  }
}));

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api', userRoutes);
app.use('/api', mealsRoutes);
app.use('/api', groceryRoutes);
app.use('/api/admin', adminRoutes);

const spaPages = ['auth', 'onboarding', 'dashboard', 'grocery', 'admin'];

spaPages.forEach(page => {
  app.get(`/${page}`, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'pages', `${page}.html`));
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'pages', 'index.html'));
});

app.get('/{*path}', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  const ext = path.extname(req.path);
  if (ext) return next();
  res.sendFile(path.join(__dirname, 'public', 'pages', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`WisdomRoot server running on http://localhost:${PORT}`);
});

module.exports = app;
