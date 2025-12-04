// server.js
const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const cors    = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Allow CORS from anywhere (simpler for now)
app.use(cors());
app.use(express.json());

// Ensure upload dir exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    const timestamp = Date.now();
    cb(null, timestamp + '-' + file.originalname);
  }
});

const upload = multer({ storage });

// Simple in-memory command store: { deviceId: [commands] }
const commandStore = {};

// Route: upload media from phone
app.post('/upload', upload.single('file'), (req, res) => {
  console.log('File uploaded:', req.file.path);
  res.json({ status: 'ok', path: req.file.path });
});

// Route: add command for device (from your laptop or any client)
app.post('/command', (req, res) => {
  const { deviceId, command } = req.body;
  if (!deviceId || !command) {
    return res.status(400).json({ error: 'deviceId and command required' });
  }

  if (!commandStore[deviceId]) commandStore[deviceId] = [];
  commandStore[deviceId].push(command);

  console.log(`Added command "${command}" for device ${deviceId}`);
  res.json({ status: 'queued' });
});

// Route: device consumes next command
app.get('/command/consume', (req, res) => {
  const deviceId = req.query.deviceId;
  if (!deviceId) {
    return res.status(400).send('');
  }

  const queue = commandStore[deviceId] || [];
  const next = queue.shift();
  if (!next) {
    return res.send(''); // no command
  }

  console.log(`Device ${deviceId} consumed command: ${next}`);
  res.send(next); // e.g., "capture_photo"
});

app.get('/', (req, res) => {
  res.send('RemoteBackup server is running');
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});