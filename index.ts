import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import RateLimit from 'express-rate-limit';

const limiter = RateLimit({
  windowMs: parseInt(process.env.WINDOW_MS ?? '60000', 10),
  max: parseInt(process.env.MAX_IP_REQUESTS ?? '100', 10),
  standardHeaders: true,
});

export const app = express();
app.use(limiter);
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype === 'application/pdf'),
});
const password = process.env.APP_PASSWORD;
const privateKey = process.env.PRIVATE_KEY;

app.use(express.static('public'));

app.post('/upload', upload.single('pdf'), (req, res) => {
  if (!req.file) {
    return res.status(400).send('No file uploaded.');
  }
  res.type('text/plain').send(`File uploaded: ${req.file.filename}`);
});

app.get('/download/:filename', (req, res) => {
  const uploadsDir = path.resolve(__dirname, 'uploads');
  const filePath = path.resolve(uploadsDir, req.params.filename);
  if (!filePath.startsWith(uploadsDir + path.sep)) {
    return res.status(400).send('Invalid filename');
  }
  const fileStream = fs.createReadStream(filePath);
  fileStream.on('error', () => {
    res.status(404).send('File not found');
  });
  fileStream.pipe(res);
});

app.listen(3000, () => {
  console.log('Server listening on port 3000');
});
