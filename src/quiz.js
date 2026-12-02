import * as THREE from 'three';

const QUESTIONS = [
  {
    q: 'Kuning, berlendir, bau pisang.\nApakah itu?',
    opts: ['A. Pisang busuk', 'B. Ingus habis makan pisang', 'C. Jus mangga'],
    ans: 1,
  },
  {
    q: 'Ayam, ayam apa yang paling\nbesar di dunia?',
    opts: ['A. Ayam kalkun', 'B. Ayam semesta', 'C. Ayam kampus'],
    ans: 1,
  },
  {
    q: 'Kenapa matahari tenggelam?',
    opts: ['A. Karena nggak bisa berenang', 'B. Karena sudah malam', 'C. Karena capek'],
    ans: 0,
  },
  {
    q: 'Hewan apa yang paling\nsopan di dunia?',
    opts: ['A. Kucing', 'B. Kutu (kutu-kan maaf)', 'C. Semut'],
    ans: 1,
  },
  {
    q: 'Gajah kalau naik motor\nkelihatan apanya?',
    opts: ['A. Belalainya', 'B. Kelihatan bohongnya', 'C. Kupingnya'],
    ans: 1,
  },
];

function drawPanel(canvas, text, bg = '#0f172a', border = '#38bdf8', textColor = '#f8fafc', fontSize = 28) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = text.split('\n');
  const lineHeight = fontSize * 1.3;
  const startY = h / 2 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, startY + i * lineHeight, w - 32);
  });
}

export function createQuizPanel(scene) {
  const group = new THREE.Group();
  group.position.set(1.55, 1.45, -1.05);
  group.rotation.y = -0.55;
  scene.add(group);

  // Question board
  const qCanvas = document.createElement('canvas');
  qCanvas.width = 640;
  qCanvas.height = 240;
  const qTex = new THREE.CanvasTexture(qCanvas);
  const qMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.52),
    new THREE.MeshBasicMaterial({ map: qTex })
  );
  qMesh.position.y = 0.42;
  group.add(qMesh);

  // Answer buttons
  const btnMeshes = [];
  const btnCanvases = [];
  const btnTexs = [];

  for (let i = 0; i < 3; i++) {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 90;
    const tex = new THREE.CanvasTexture(c);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.2),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    mesh.position.y = 0.02 - i * 0.24;
    mesh.userData = { quizIndex: i };
    group.add(mesh);
    btnMeshes.push(mesh);
    btnCanvases.push(c);
    btnTexs.push(tex);
  }

  let currentIdx = 0;
  let locked = false;

  function renderQuestion() {
    locked = false;
    const item = QUESTIONS[currentIdx];
    drawPanel(qCanvas, `TEBAK-TEBAKAN #${currentIdx + 1}\n${item.q}`, '#0f172a', '#38bdf8', '#e0f2fe', 28);
    qTex.needsUpdate = true;

    item.opts.forEach((opt, i) => {
      drawPanel(btnCanvases[i], opt, '#1e293b', '#64748b', '#f8fafc', 26);
      btnTexs[i].needsUpdate = true;
    });
  }

  function selectOption(optIdx) {
    if (locked) return;
    locked = true;
    const item = QUESTIONS[currentIdx];
    const isCorrect = optIdx === item.ans;

    drawPanel(
      btnCanvases[optIdx],
      item.opts[optIdx] + (isCorrect ? '  [BENAR!]' : '  [SALAH!]'),
      isCorrect ? '#065f46' : '#7f1d1d',
      isCorrect ? '#34d399' : '#f87171',
      '#ffffff',
      25
    );
    btnTexs[optIdx].needsUpdate = true;

    if (!isCorrect) {
      drawPanel(
        btnCanvases[item.ans],
        item.opts[item.ans] + '  [JAWABAN]',
        '#065f46',
        '#34d399',
        '#ffffff',
        25
      );
      btnTexs[item.ans].needsUpdate = true;
    }

    setTimeout(() => {
      currentIdx = (currentIdx + 1) % QUESTIONS.length;
      renderQuestion();
    }, 1800);
  }

  renderQuestion();
  return { group, btnMeshes, selectOption };
}
