Voxly — Frontend + Backend (Envio de arquivos por e-mail)
---------------------------------------------------------

Estrutura sugerida:
  /your-project
    /public
      index.html
      styles.css
      app.js
    server.js
    package.json
    README.md

1) Coloque os arquivos frontend (index.html, styles.css, app.js) dentro da pasta /public.

2) Instale dependências:
   npm install

3) Configure variáveis de ambiente (exemplo Linux/macOS):
   export EMAIL_USER="freeela977@gmail.com"
   export EMAIL_PASS="SUA_SENHA_DE_APP_DO_GOOGLE"
   export PORT=3000   # opcional

   No Windows PowerShell:
   $env:EMAIL_USER="freeela977@gmail.com"
   $env:EMAIL_PASS="SUA_SENHA_DE_APP"

   Obs: para Google Workspace use a senha de app que você já gerou.

4) Inicie o servidor:
   npm start

5) Acesse no navegador:
   http://localhost:3000

Funcionalidade:
 - Ao selecionar um arquivo (botão "Enviar arquivo" ou drag & drop), o frontend carrega o arquivo e mostra preview.
 - Clique em "Enviar por e-mail" dentro do card TTS para mandar o arquivo atual para o e-mail freela977@gmail.com.
 - O servidor envia o e-mail com o arquivo anexado.

Segurança & produção:
 - Em produção, rode o servidor com variáveis de ambiente seguras (não commit suas credenciais).
 - Para alta escala ou arquivos grandes, recomendo salvar no disco/objeto storage e enviar por fila (RabbitMQ / SQS) ou usar serviços que lidam com anexos maiores.

 # Voxly — Envio de arquivos e cadastros por e-mail

## Como rodar
```bash
npm install
$env:EMAIL_USER="freeela977@gmail.com"
$env:EMAIL_PASS="SENHA_DE_APP_DO_GOOGLE"
npm start

