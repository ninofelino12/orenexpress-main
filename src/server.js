import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

// 1. Ganti require('dotenv') dengan import dan panggil config()
// Modul dotenv digunakan untuk memuat variabel lingkungan (seperti DATABASE_URL) dari file .env
import dotenv from 'dotenv';
dotenv.config();

// 2. Ganti require('pg') dengan import
// Pool adalah cara yang efisien untuk mengelola koneksi ke database PostgreSQL
import { Pool } from 'pg'; 

// Mendapatkan __filename dan __dirname untuk environment ES Module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json()); // Middleware untuk parsing body JSON

// Konfigurasi Pool Koneksi ke Neon DB
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Pastikan Anda telah mengatur variabel lingkungan DATABASE_URL di file .env Anda
  ssl: {
    // Neon memerlukan SSL untuk koneksi yang aman
    rejectUnauthorized: false
  }
});

// Tes Koneksi (Opsional, tapi disarankan)
pool.connect((err, client, release) => {
  if (err) {
    // Jika koneksi gagal, periksa .env dan setting SSL Anda
    console.error('❌ Error saat mengambil klien koneksi saat startup:', err.stack);
    // Kita tetap release klien jika berhasil diambil tapi ada error di tengah
    if(client) release(); 
  } else {
    console.log('✅ Koneksi ke Neon DB berhasil saat startup!');
    release(); // Melepaskan klien kembali ke pool
  }
});

// Home route - HTML
app.get('/', (req, res) => {
  res.type('html').send(`
    <!doctype html>
    <html lang="id">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Express Neon DB Starter</title>
        <style>
            body { font-family: sans-serif; padding: 20px; background-color: #f4f4f4; }
            nav { margin-bottom: 20px; padding: 10px; background-color: #fff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            nav a { margin-right: 15px; text-decoration: none; color: #007bff; font-weight: bold; }
            h1 { color: #333; }
            code { background-color: #eee; padding: 2px 4px; border-radius: 3px; }
            pre { background-color: #333; color: #fff; padding: 15px; border-radius: 8px; overflow-x: auto; }
            /* PERBAIKAN STYLING DI SINI */
            .db-note { 
                margin-top: 30px; 
                padding: 15px; 
                background-color: #fff3cd; /* Warna Latar Kuning Pucat/Warning */
                border: 1px solid #ffc107; /* Batas Kuning */
                border-left: 5px solid #ffc107; /* Garis samping kuning tebal */
                color: #856404; /* Teks cokelat gelap agar kontras */
                border-radius: 8px;
            }
            .db-note h2 {
                color: #856404;
                margin-top: 0;
            }
        </style>
      </head>
      <body>
        <nav>
          <a href="/">Home</a>
          <a href="/about">About</a>
          <a href="/test-connection">Test Connection</a>
          <a href="/api-data">Items API</a>
          <a href="/users">Users API</a>
          <a href="/db-tables">Check Tables</a>
          <a href="/healthz">Health</a>
        </nav>
        <h1>Welcome to Express on Vercel 🚀</h1>
        <p>Aplikasi ini sekarang terhubung ke <code>Neon DB</code>.</p>
        <p>Gunakan <code>/db-tables</code> untuk memverifikasi tabel yang ada di database publik Anda.</p>
        <div class="db-note">
            <h2>Langkah Selanjutnya:</h2>
            <p>Jalankan perintah SQL berikut di database Neon Anda untuk membuat tabel contoh:</p>
            <pre><code>-- Tabel untuk '/api-data'
CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY, 
    name VARCHAR(255) NOT NULL, 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO items (name) VALUES 
    ('Apel dari DB'), 
    ('Pisang dari DB'), 
    ('Ceri dari DB');

-- Tabel untuk '/users'
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY, 
    username VARCHAR(50) UNIQUE NOT NULL, 
    email VARCHAR(100) UNIQUE NOT NULL
);
INSERT INTO users (username, email) VALUES 
    ('john_doe', 'john@example.com'), 
    ('jane_smith', 'jane@example.com');
</code></pre>
        </div>
      </body>
    </html>
  `);
});

app.get('/about', function (req, res) {
  // Mengirimkan konten About sederhana
  res.send('<h1>About Page</h1><p>This is the about page content.</p>'); 
});

// Example API endpoint 0 - Kueri Sederhana untuk Test Koneksi Saat Runtime
app.get('/test-connection', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.json({
            status: 'ok',
            message: 'Koneksi runtime ke database berhasil!',
        });
    } catch (err) {
        console.error('Error saat tes koneksi:', err.stack);
        res.status(500).json({ 
            status: 'error',
            error: 'Koneksi runtime gagal',
            details: err.message
        });
    }
});


// Example API endpoint 1 - Mengambil data dari tabel 'items'
app.get('/api-data', async (req, res) => {
  try {
    // Ganti 'items' dengan nama tabel yang Anda gunakan
    const result = await pool.query('SELECT name FROM items ORDER BY id ASC');
    
    // Mengekstrak nama item
    const items = result.rows.map(row => row.name);
    
    res.json({
      message: 'Data diambil dari tabel ITEMS (Neon DB)',
      items: items,
      count: items.length
    });
  } catch (err) {
    console.error('Error saat menjalankan kueri ke DB (ITEMS):', err.stack);
    res.status(500).json({ 
        error: 'Gagal mengambil data dari database',
        details: 'Pastikan tabel "items" ada dan skema koneksi (DATABASE_URL) sudah benar. (Lihat console log untuk detail error)'
    });
  }
});

// Example API endpoint 2 - Mengambil data dari tabel 'users' (SELECT *)
app.get('/users', async (req, res) => {
    try {
        // Kueri: SELECT * FROM users (Mengambil semua kolom dari tabel users)
        const result = await pool.query('SELECT * FROM users ORDER BY id ASC');
        
        res.json({
            message: 'Data diambil dari tabel USERS (Neon DB) menggunakan SELECT *',
            users: result.rows,
            count: result.rows.length
        });
    } catch (err) {
        console.error('Error saat menjalankan kueri ke DB (USERS):', err.stack);
        res.status(500).json({ 
            error: 'Gagal mengambil data pengguna dari database',
            details: 'Pastikan tabel "users" ada dan skema koneksi (DATABASE_URL) sudah benar.'
        });
    }
});

// Example API endpoint 3 - Verifikasi Tabel yang Ada (information_schema)
app.get('/db-tables', async (req, res) => {
    const queryText = "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name";
    try {
        const result = await pool.query(queryText);
        
        // Mengekstrak nama tabel
        const tableNames = result.rows.map(row => row.table_name);

        res.json({
            message: 'Daftar tabel yang ditemukan di skema publik Neon DB',
            tables: tableNames,
            count: tableNames.length,
            note: 'Ini adalah kueri yang berguna untuk memverifikasi skema database.'
        });
    } catch (err) {
        // Output error yang lebih detail, termasuk pesan error dari Postgres
        console.error('Error saat menjalankan kueri informasi skema:', err.stack);
        res.status(500).json({ 
            error: 'Gagal menjalankan kueri information_schema',
            details: 'Kemungkinan masalah izin (Permission Denied). Periksa izin role pengguna DB Anda.',
            postgres_error: err.message // Menambahkan pesan error spesifik dari database
        });
    }
});

// Health check
app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Export default untuk Vercel Serverless Function
export default app;

// Kode ini hanya dieksekusi saat dijalankan secara lokal (misalnya: node server.js)
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    const LOCAL_PORT = process.env.PORT || 3000;
    app.listen(LOCAL_PORT, () => {
        console.log(`\n\n======================================================`);
        console.log(`Server Express Lokal Berjalan: http://localhost:${LOCAL_PORT}`);
        console.log(`======================================================\n`);
    });
}