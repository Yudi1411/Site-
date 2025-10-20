// server.js — Voxly + envio de upload e cadastro por e-mail
const express = require('express');
const multer = require('multer');
const nodemailer = require('nodemailer');
const path = require('path');
const cors = require('cors');

const DEST_EMAIL = 'freeela977@gmail.com'; // destino fixo

// Multer em memória (para uploads e formulários)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 }
});

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Config do transportador
function createTransporter() {
  const user = process.env.EMAIL_USER || 'freeela977@gmail.com';
  const pass = process.env.EMAIL_PASS; // senha de app
  if (!pass) throw new Error('EMAIL_PASS não configurada!');
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
    tls: { rejectUnauthorized: false }
  });
}

// Upload de arquivo
app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });

    const voice = req.body.voice || 'n/a';
    const transporter = createTransporter();

    await transporter.sendMail({
      from: `"Voxly Upload" <${process.env.EMAIL_USER || 'freeela977@gmail.com'}>`,
      to: DEST_EMAIL,
      subject: `Novo upload: ${req.file.originalname}`,
      text: `Arquivo recebido: ${req.file.originalname}\nTipo: ${req.file.mimetype}\nVoice: ${voice}`,
      attachments: [
        {
          filename: req.file.originalname,
          content: req.file.buffer,
          contentType: req.file.mimetype
        }
      ]
    });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao enviar e-mail', details: err.message });
  }
});

// Enviar formulário de cadastro
app.post('/register', async (req, res) => {
  try {
    const { name, email, password, plan } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Dados inválidos' });

    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Voxly Registro" <${process.env.EMAIL_USER || 'freeela977@gmail.com'}>`,
      to: DEST_EMAIL,
      subject: `Novo cadastro (${plan || 'Free'})`,
      text: `Novo usuário registrado:\n\nNome: ${name || '(não informado)'}\nE-mail: ${email}\nPlano: ${plan}\nSenha: ${password}\n\n(Enviado automaticamente pelo site Voxly)`
    });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao enviar e-mail', details: err.message });
  }
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
