/* app.js — Voxly frontend behavior (envia arquivos para /upload) */

document.addEventListener('DOMContentLoaded', () => {
  // elementos
  const yearEl = document.getElementById('year'); if(yearEl) yearEl.textContent = new Date().getFullYear();
  const menu = document.getElementById('mobileMenu');
  const menuToggle = document.getElementById('menuToggle');
  const dropArea = document.getElementById('dropArea');
  const fileInput = document.getElementById('fileInput');
  const transcribeBtn = document.getElementById('transcribeBtn');
  const generateSRTBtn = document.getElementById('generateSRT');
  const transcriptBox = document.getElementById('transcriptBox');
  const uploadProgress = document.getElementById('uploadProgress');
  const playPause = document.getElementById('playPause');
  const miniFile = document.getElementById('miniFile');
  const waveformContainer = document.getElementById('waveformContainer');
  const ttsText = document.getElementById('ttsText');
  const ttsBtn = document.getElementById('ttsBtn');
  const ttsVoiceSel = document.getElementById('ttsVoice');
  const ttsDownload = document.getElementById('ttsDownload');
  const recordBtn = document.getElementById('recordBtn');
  const stopBtn = document.getElementById('stopBtn');
  const downloadSRTBtn = document.getElementById('downloadSRT');
  const downloadVTTBtn = document.getElementById('downloadVTT');
  const downloadAudioBtn = document.getElementById('downloadAudio');
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const heroUpload = document.getElementById('heroUpload');
  const sendEmailBtn = document.getElementById('sendEmailBtn');

  // mobile menu
  if(menuToggle) menuToggle.addEventListener('click', ()=> {
    menu.classList.toggle('show');
    menu.setAttribute('aria-hidden', String(!menu.classList.contains('show')));
  });

  // theme
  let dark = true;
  function updateThemeIcon(){
    themeIcon.innerHTML = dark ? '<circle cx="12" cy="12" r="5"></circle>' : '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"></path>';
  }
  updateThemeIcon();
  themeToggle && themeToggle.addEventListener('click', () => {
    dark = !dark;
    if(!dark) document.documentElement.style.setProperty('--bg', '#f6f9fb');
    else document.documentElement.style.setProperty('--bg', '#071226');
    updateThemeIcon();
    showToast('Tema alternado');
  });

  // toast helper
  function showToast(text, ms=2200){
    const c = document.getElementById('toast-container');
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = text;
    c.appendChild(div);
    setTimeout(()=> { div.remove(); }, ms);
  }

  // drag & drop
  ;(function setupDrag(){
    if(!dropArea) return;
    ['dragenter','dragover'].forEach(ev => {
      dropArea.addEventListener(ev, (e)=> { e.preventDefault(); dropArea.classList.add('dragover'); }, false);
    });
    ['dragleave','drop'].forEach(ev => {
      dropArea.addEventListener(ev, (e)=> { e.preventDefault(); dropArea.classList.remove('dragover'); }, false);
    });
    dropArea.addEventListener('drop', (e)=> {
      const f = e.dataTransfer && e.dataTransfer.files[0];
      if(f) handleFile(f);
    });
    if(fileInput) fileInput.addEventListener('change', ()=> {
      if(fileInput.files[0]) handleFile(fileInput.files[0]);
    });
    if(miniFile) miniFile.addEventListener('change', ()=> { if(miniFile.files[0]) handleFile(miniFile.files[0])});
  })();

  // WaveSurfer for waveform (preview)
  let wavesurfer = null;
  function initWaveSurfer(){
    if(!waveformContainer) return;
    if(wavesurfer) try{ wavesurfer.destroy(); }catch(e){}
    wavesurfer = WaveSurfer.create({
      container: waveformContainer,
      waveColor: 'rgba(255,255,255,0.12)',
      progressColor: 'rgba(110,94,255,0.9)',
      height: 80,
      responsive: true
    });
    wavesurfer.on('finish', ()=> playPause.textContent = '▶');
    wavesurfer.on('play', ()=> playPause.textContent = '❚❚');
  }
  initWaveSurfer();

  // playback toggle
  playPause && playPause.addEventListener('click', ()=> {
    if(!wavesurfer || !wavesurfer.isReady) return;
    wavesurfer.playPause();
  });

  // file handling
  let currentFile = null;
  let currentObjectUrl = null;
  async function handleFile(file){
    currentFile = file;
    showToast(`Arquivo carregado: ${file.name}`);
    const sample = document.getElementById('sampleTranscript');
    if(sample) sample.textContent = `Arquivo carregado: ${file.name} — pronto para envio.`;

    const isAudio = file.type.startsWith('audio') || file.type.startsWith('video');
    if(isAudio && waveformContainer){
      initWaveSurfer();
      if(currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = URL.createObjectURL(file);
      wavesurfer.load(currentObjectUrl);
    }

    if(uploadProgress) uploadProgress.style.width = '0%';
  }

  // connect heroUpload input
  if(heroUpload){
    heroUpload.addEventListener('change', ()=> {
      if(heroUpload.files[0]) handleFile(heroUpload.files[0]);
    });
  }

  // simulate upload progress (demo)
  async function simulateUpload(file){
    return new Promise((res) => {
      let p = 0;
      const iv = setInterval(()=> {
        p += Math.random()*18;
        if(p>=100){ p=100; clearInterval(iv); uploadProgress.style.width='100%'; setTimeout(()=>res(true),400); }
        uploadProgress.style.width = `${Math.floor(p)}%`;
      }, 250);
    });
  }

  // send current file to backend /upload (with progress)
  async function sendFileToServer(file){
    if(!file){ showToast('Nenhum arquivo selecionado'); return; }
    const fd = new FormData();
    fd.append('file', file);
    // include selected voice (optional)
    if(ttsVoiceSel && ttsVoiceSel.value) fd.append('voice', ttsVoiceSel.value);

    // Use XMLHttpRequest so we can track upload progress
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/upload', true);
      xhr.upload.onprogress = (e) => {
        if(e.lengthComputable && uploadProgress) {
          const pct = Math.round((e.loaded / e.total) * 100);
          uploadProgress.style.width = pct + '%';
        }
      };
      xhr.onreadystatechange = () => {
        if(xhr.readyState === 4){
          if(xhr.status >= 200 && xhr.status < 300){
            try{ const json = JSON.parse(xhr.responseText); resolve(json); }
            catch(e){ resolve({ ok: true }); }
          } else {
            reject(new Error('Erro no envio: ' + xhr.status));
          }
        }
      };
      xhr.onerror = () => reject(new Error('Erro de rede.'));
      xhr.send(fd);
    });
  }

  // "Enviar por e-mail" botão (envia o arquivo atual para o backend)
  if(sendEmailBtn){
    sendEmailBtn.addEventListener('click', async () => {
      if(!currentFile){ showToast('Nenhum arquivo carregado para enviar'); return; }
      showToast('Enviando arquivo para o servidor...');
      try{
        const res = await sendFileToServer(currentFile);
        showToast('Arquivo enviado com sucesso!');
        console.log('Resposta /upload:', res);
      }catch(err){
        console.error(err);
        showToast('Erro ao enviar: ' + (err.message||err));
      }
    });
  }

  // também permita upload direto ao selecionar o mini/hero
  if(miniFile) miniFile.addEventListener('change', async ()=> {
    if(miniFile.files[0]){
      handleFile(miniFile.files[0]);
      // enviar automaticamente se quiser (opcional). Aqui NÃO envia automaticamente.
    }
  });

  // Transcribe button (demo)
  if(transcribeBtn) transcribeBtn.addEventListener('click', async ()=>{
    if(!currentFile){ showToast('Nenhum arquivo para transcrever'); return; }
    showToast('Simulando envio para transcrição...');
    await simulateUpload(currentFile);
    const simulated = {
      transcript: `Exemplo de texto transcrito do arquivo "${currentFile.name}".`,
      segments: [
        { start:0.0, end:3.2, text:'Olá, este é um exemplo de transcrição.' },
        { start:3.2, end:7.1, text:'Pode ser usado para gerar SRT e traduções.' }
      ]
    };
    displayTranscript(simulated);
    showToast('Transcrição (demo) pronta');
  });

  function displayTranscript(json){
    if(!transcriptBox) return;
    transcriptBox.innerHTML = '';
    const title = document.createElement('div'); title.className = 'muted'; title.textContent = 'Transcrição (demo)';
    transcriptBox.appendChild(title);
    const p = document.createElement('pre'); p.style.whiteSpace = 'pre-wrap'; p.textContent = json.transcript;
    transcriptBox.appendChild(p);
    transcriptBox.dataset.srt = JSON.stringify(json.segments);
  }

  // Generate SRT (demo)
  if(generateSRTBtn) generateSRTBtn.addEventListener('click', ()=> {
    const segs = transcriptBox && transcriptBox.dataset.srt;
    if(!segs){ showToast('Nenhuma transcrição disponível'); return; }
    const segments = JSON.parse(segs);
    const srt = segments.map((s,i)=> `${i+1}\n${toTimestamp(s.start)} --> ${toTimestamp(s.end)}\n${s.text}\n`).join('\n');
    downloadBlob(srt, 'transcricao.srt', 'text/plain;charset=utf-8');
    showToast('SRT gerado (demo)');
  });

  function toTimestamp(sec){
    const h = Math.floor(sec/3600);
    const m = Math.floor((sec%3600)/60);
    const s = Math.floor(sec%60);
    const ms = Math.floor((sec - Math.floor(sec))*1000);
    return `${pad(h)}:${pad(m)}:${pad(s)},${padMs(ms)}`;
  }
  function pad(n){ return String(n).padStart(2,'0'); }
  function padMs(n){ return String(n).padStart(3,'0'); }
  function downloadBlob(content, filename, mime){
    const blob = new Blob([content], { type: mime||'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    a.remove(); URL.revokeObjectURL(url);
  }

  // SRT / VTT download buttons
  if(downloadSRTBtn) downloadSRTBtn.addEventListener('click', ()=> { if(!transcriptBox.dataset.srt){ showToast('Gere a transcrição primeiro'); return; } generateSRTBtn.click(); });
  if(downloadVTTBtn) downloadVTTBtn.addEventListener('click', ()=> {
    if(!transcriptBox.dataset.srt){ showToast('Gere a transcrição primeiro'); return; }
    const segments = JSON.parse(transcriptBox.dataset.srt);
    const vtt = 'WEBVTT\n\n' + segments.map(s => `${toTimestamp(s.start).replace(',','.')} --> ${toTimestamp(s.end).replace(',','.')}\n${s.text}`).join('\n\n');
    downloadBlob(vtt, 'transcricao.vtt', 'text/vtt;charset=utf-8');
    showToast('VTT gerado (demo)');
  });

  // TTS voices population + demo playback
  function populateVoices(){
    const voices = speechSynthesis.getVoices();
    if(!ttsVoiceSel) return;
    ttsVoiceSel.innerHTML = '';
    voices.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v.name;
      opt.textContent = `${v.name} — ${v.lang}`;
      ttsVoiceSel.appendChild(opt);
    });
  }
  populateVoices();
  if (speechSynthesis.onvoiceschanged !== undefined) speechSynthesis.onvoiceschanged = populateVoices;

  if(ttsBtn) ttsBtn.addEventListener('click', ()=> {
    const text = (ttsText && ttsText.value) ? ttsText.value.trim() : '';
    if(!text){ showToast('Digite um texto para ouvir'); return; }
    const utter = new SpeechSynthesisUtterance(text);
    const name = ttsVoiceSel && ttsVoiceSel.value;
    const voices = speechSynthesis.getVoices();
    const v = voices.find(x=>x.name===name);
    if(v) utter.voice = v;
    speechSynthesis.speak(utter);
    showToast('Reproduzindo TTS (navegador)');
  });

  if(ttsDownload) ttsDownload.addEventListener('click', ()=> showToast('Salvar TTS requer backend - ver README.'));

  // Recorder: MediaRecorder (demo)
  let mediaRecorder, chunks = [];
  if(recordBtn) recordBtn.addEventListener('click', async () => {
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ showToast('Gravação não suportada'); return; }
    try{
      const stream = await navigator.mediaDevices.getUserMedia({ audio:true, video:false });
      mediaRecorder = new MediaRecorder(stream);
      chunks = [];
      mediaRecorder.ondataavailable = e => chunks.push(e.data);
      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        chunks = [];
        const f = new File([blob], `record_${Date.now()}.webm`, { type: blob.type });
        handleFile(f);
        try{ stream.getTracks().forEach(t=>t.stop()); }catch(e){}
      };
      mediaRecorder.start();
      recordBtn.disabled = true; stopBtn.disabled = false;
      showToast('Gravação iniciada');
    }catch(err){ console.error(err); showToast('Erro ao iniciar gravação: ' + (err.message||err)); }
  });
  if(stopBtn) stopBtn.addEventListener('click', ()=> {
    if(mediaRecorder && mediaRecorder.state !== 'inactive'){ mediaRecorder.stop(); recordBtn.disabled = false; stopBtn.disabled = true; showToast('Gravação parada'); }
  });

  // download current audio
  if(downloadAudioBtn) downloadAudioBtn.addEventListener('click', ()=> {
    if(!currentFile){ showToast('Nenhum arquivo carregado'); return; }
    downloadBlob(currentFile, currentFile.name, currentFile.type);
  });

  // animate sections into view
  const faders = document.querySelectorAll('.fade-up, .feature-card, .tool-card, .tier');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if(e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  faders.forEach(f => obs.observe(f));

  // keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if(e.key.toLowerCase() === 'p') {
      if(wavesurfer && wavesurfer.isReady) wavesurfer.playPause();
    }
    if((e.ctrlKey || e.metaKey) && e.key === 'Enter') { if(transcribeBtn) transcribeBtn.click(); }
  });

  // cleanup
  window.addEventListener('beforeunload', ()=> {
    if(currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
  });
});

  // === FORMULÁRIO DE CADASTRO ===
  const registerModal = document.getElementById('registerModal');
  const closeModal = document.getElementById('closeModal');
  const formRegister = document.getElementById('formRegister');
  const planField = document.getElementById('planField');

  document.querySelectorAll('.btn-register').forEach(btn => {
    btn.addEventListener('click', () => {
      const plan = btn.dataset.plan || 'Free';
      planField.value = plan;
      registerModal.classList.remove('hidden');
    });
  });

  closeModal && closeModal.addEventListener('click', () => {
    registerModal.classList.add('hidden');
  });

  formRegister && formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(formRegister);
    const data = Object.fromEntries(fd.entries());
    try {
      const res = await fetch('/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json();
      if (json.ok) {
        showToast('Cadastro enviado com sucesso!');
        registerModal.classList.add('hidden');
      } else {
        showToast('Erro ao enviar: ' + json.error);
      }
    } catch (err) {
      console.error(err);
      showToast('Erro no envio');
    }
  });

