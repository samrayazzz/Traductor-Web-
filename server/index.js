// server/index.js
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Ruta de la base de datos local
const DB_PATH = path.join(__dirname, 'words.db');

// Conexión a SQLite
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('❌ Error abriendo base de datos:', err.message);
    process.exit(1);
  } else {
    console.log('✅ Conectado a la base de datos SQLite');
  }
});

// Crear tabla si no existe
db.run(
  `CREATE TABLE IF NOT EXISTS words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    spanish TEXT NOT NULL,
    english TEXT NOT NULL,
    context TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  (err) => {
    if (err) {
      console.error('❌ Error creando tabla:', err.message);
    } else {
      console.log('✅ Tabla "words" lista');
    }
  }
);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Obtener todas las palabras
app.get('/api/words', (req, res) => {
  db.all('SELECT * FROM words ORDER BY id DESC', (err, rows) => {
    if (err) {
      console.error('Error al obtener palabras:', err.message);
      return res.status(500).json({ error: 'Error al obtener palabras' });
    }
    res.json(rows);
  });
});

// Agregar nueva palabra
app.post('/api/words', (req, res) => {
  const { spanish, english, context } = req.body;
  if (!spanish || !english) {
    return res.status(400).json({ error: 'spanish y english requeridos' });
  }

  db.run(
    'INSERT INTO words (spanish, english, context) VALUES (?, ?, ?)',
    [spanish, english, context || null],
    function (err) {
      if (err) {
        console.error('Error al crear palabra:', err.message);
        return res.status(500).json({ error: 'Error al crear palabra' });
      }

      db.get('SELECT * FROM words WHERE id = ?', [this.lastID], (err2, row) => {
        if (err2) {
          console.error('Error al recuperar palabra:', err2.message);
          return res.status(500).json({ error: 'Error al recuperar palabra' });
        }
        res.status(201).json(row);
      });
    }
  );
});

// Eliminar palabra por ID
app.delete('/api/words/:id', (req, res) => {
  db.run('DELETE FROM words WHERE id = ?', [req.params.id], function (err) {
    if (err) {
      console.error('Error al eliminar palabra:', err.message);
      return res.status(500).json({ error: 'Error al eliminar palabra' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'No encontrado' });
    }
    res.json({ success: true });
  });
});

// Traducir texto básico (español ⇄ inglés)
app.get('/api/translate', (req, res) => {
  const { text, from = 'es', to = 'en' } = req.query;
  if (!text) return res.status(400).json({ error: 'text requerido' });

  const words = text.split(/\s+/).filter(Boolean);
  const translated = [];
  let pending = words.length;

  if (pending === 0) return res.json({ original: text, translated: '' });

  words.forEach((w, idx) => {
    const term = w.trim().toLowerCase();

    if (from === 'es' && to === 'en') {
      db.get('SELECT english FROM words WHERE LOWER(spanish) = ?', [term], (err, row) => {
        translated[idx] = row ? row.english : w;
        if (--pending === 0) res.json({ original: text, translated: translated.join(' ') });
      });
    } else if (from === 'en' && to === 'es') {
      db.get('SELECT spanish FROM words WHERE LOWER(english) = ?', [term], (err, row) => {
        translated[idx] = row ? row.spanish : w;
        if (--pending === 0) res.json({ original: text, translated: translated.join(' ') });
      });
    } else {
      translated[idx] = w;
      if (--pending === 0) res.json({ original: text, translated: translated.join(' ') });
    }
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});
