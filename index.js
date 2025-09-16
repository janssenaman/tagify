import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const __dirname = path.resolve();
const app = express();
const PORT = process.env.PORT || 3000;

// Folders
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

// Metadata file
const META_FILE = path.join(__dirname, 'metadata.json');
let METADATA = {};
if (fs.existsSync(META_FILE)) {
  try { METADATA = JSON.parse(fs.readFileSync(META_FILE, 'utf8')); } catch(e){ METADATA = {}; }
}

// Save metadata
function saveMeta() {
  fs.writeFileSync(META_FILE, JSON.stringify(METADATA, null, 2));
}

// Serve static frontend
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const id = crypto.randomUUID();
    cb(null, id + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Upload route
app.post('/upload', upload.single('file'), (req, res) => {
  try {
    const file = req.file;
    const { password, textMessage } = req.body;

    if (!file && !textMessage) return res.status(400).json({ error: 'No file or text provided' });

    const id = file ? path.parse(file.filename).name : crypto.randomUUID();

    METADATA[id] = {
      id,
      filename: file ? file.filename : null,
      textMessage: textMessage || null,
      passwordProtected: password ? true : false,
      password: password || null,
      createdAt: new Date().toISOString()
    };
    saveMeta();

    res.json({ ok: true, id, passwordProtected: !!password });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// View route
app.get('/view/:id', (req, res) => {
  const id = req.params.id;
  const meta = METADATA[id];
  if (!meta) return res.status(404).send('Not found');

  // Password check
  const entered = req.query.password;
  if (meta.passwordProtected && entered !== meta.password) {
    return res.send(`
      <form method="GET">
        <label>Enter password to view:</label>
        <input type="password" name="password" />
        <button type="submit">Submit</button>
      </form>
    `);
  }

  // Build HTML page showing text and/or file
  let html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Message</title></head><body>';

  if (meta.textMessage) html += `<h3>Text Message:</h3><p>${meta.textMessage}</p>`;

  if (meta.filename) {
    const ext = path.extname(meta.filename).toLowerCase();
    const filePath = `/view-file/${id}?password=${encodeURIComponent(entered || '')}`;
    if (['.jpg', '.jpeg', '.png', '.gif'].includes(ext)) {
      html += `<img src="${filePath}" style="max-width:100%;"/>`;
    } else if (['.mp4', '.webm', '.ogg'].includes(ext)) {
      html += `<video controls style="max-width:100%;"><source src="${filePath}" type="video/mp4"></video>`;
    } else if (['.mp3', '.wav', '.ogg'].includes(ext)) {
      html += `<audio controls><source src="${filePath}" type="audio/mpeg"></audio>`;
    }
  }

  html += '</body></html>';
  res.send(html);
});

// Serve media file
app.get('/view-file/:id', (req, res) => {
  const id = req.params.id;
  const meta = METADATA[id];
  if (!meta || !meta.filename) return res.status(404).send('File not found');

  const entered = req.query.password;
  if (meta.passwordProtected && entered !== meta.password) {
    return res.status(403).send('Password required or incorrect');
  }

  res.sendFile(path.join(UPLOAD_DIR, meta.filename));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
