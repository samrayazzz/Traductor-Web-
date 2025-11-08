const API = 'http://localhost:3000/api';

// --- Traductor ---
document.getElementById('translateBtn').addEventListener('click', async () => {
  const text = document.getElementById('inputText').value;
  const from = document.getElementById('fromLang').value;
  const to = from === 'es' ? 'en' : 'es';

  if (!text) return alert('Escribe algo para traducir');

  const res = await fetch(`${API}/translate?text=${encodeURIComponent(text)}&from=${from}&to=${to}`);
  const data = await res.json();

  document.getElementById('outputText').value = data.translated || '(sin traducción)';
});

// --- CRUD de palabras ---
async function cargarPalabras() {
  const res = await fetch(`${API}/words`);
  const words = await res.json();

  const tbody = document.getElementById('wordsTable');
  tbody.innerHTML = words.map(w => `
    <tr>
      <td>${w.id}</td>
      <td>${w.spanish}</td>
      <td>${w.english}</td>
      <td>
        <button onclick="eliminar(${w.id})">🗑️</button>
      </td>
    </tr>
  `).join('');
}

document.getElementById('addWordForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const spanish = document.getElementById('spanish').value;
  const english = document.getElementById('english').value;
  const context = document.getElementById('context').value;

  const res = await fetch(`${API}/words`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ spanish, english, context })
  });

  if (res.ok) {
    alert('✅ Palabra agregada');
    e.target.reset();
    cargarPalabras();
  } else {
    alert('❌ Error al agregar palabra');
  }
});

async function eliminar(id) {
  if (!confirm('¿Seguro que deseas eliminar esta palabra?')) return;
  const res = await fetch(`${API}/words/${id}`, { method: 'DELETE' });
  if (res.ok) cargarPalabras();
}

cargarPalabras();
