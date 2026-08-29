const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const WORDS = ["i love you", "I LOVE YOU", "love you"];
const COLORS = [
  [255, 70, 35],
  [255, 130, 45],
  [255, 45, 45],
  [255, 190, 90],
  [255, 95, 60]
];

const CENTER_TEXT = "I Love you";
let W, H, SCALE, Y_OFFSET;
let particles = [];
let frame = 0;
let centerStart = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + "px";
  canvas.style.height = H + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  SCALE = Math.min(W / 1900, H / 1000) * 24;
  // Dịch lên một chút để trái tim nằm chính giữa màn hình
  Y_OFFSET = -40 * Math.min(W / 1900, H / 1000);

  buildParticles();
}
window.addEventListener("resize", resize);

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function heartXY(t) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t)
          - 5 * Math.cos(2 * t)
          - 2 * Math.cos(3 * t)
          - Math.cos(4 * t);
  return [x, -y];
}

function toScreen(x, y) {
  return [
    x * SCALE + W / 2,
    y * SCALE + H / 2 + Y_OFFSET
  ];
}

function makeParticle(x, y, order, kind) {
  return {
    x, y, order, kind,
    word: WORDS[Math.floor(Math.random() * WORDS.length)],
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    alpha: 0,
    flicker: rand(0, Math.PI * 2),
    delay: 0,
    sizeMult: rand(.85, 1.15),
    fontSize: kind === "outline" ? 20 : 17
  };
}

function buildOutlineParticles(n, minGap = 34) {
  const result = [];
  const placed = [];

  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const [bx, by] = heartXY(t);
    const [sx, sy] = toScreen(bx, by);

    let ok = true;
    for (const [px, py] of placed) {
      if (Math.hypot(sx - px, sy - py) < minGap * (SCALE / 24)) {
        ok = false;
        break;
      }
    }

    if (ok) {
      placed.push([sx, sy]);
      result.push(makeParticle(sx, sy, i, "outline"));
    }
  }
  return result;
}

function buildFillParticles(n, minGap = 46) {
  const result = [];
  const placed = [];
  let attempts = 0;
  const maxAttempts = n * 80;
  const gap = minGap * (SCALE / 24);

  while (result.length < n && attempts < maxAttempts) {
    attempts++;
    const t = rand(0, Math.PI * 2);
    const r = rand(0, .86);
    const [bx, by] = heartXY(t);
    const [sx, sy] = toScreen(bx * r, by * r);

    let ok = true;
    for (const [qx, qy] of placed) {
      if (Math.hypot(sx - qx, sy - qy) < gap) {
        ok = false;
        break;
      }
    }

    if (ok) {
      placed.push([sx, sy]);
      result.push(makeParticle(sx, sy, Math.floor(rand(0, 321)), "fill"));
    }
  }
  return result;
}

function buildParticles() {
  const outline = buildOutlineParticles(160);
  const fill = buildFillParticles(130);

  const outlineSpan = outline.length
    ? Math.max(...outline.map(p => p.order))
    : 0;

  const framesPerStep = 1.6;
  const fillStart = Math.floor(outlineSpan * framesPerStep) + 30;

  outline.forEach(p => p.delay = Math.floor(p.order * framesPerStep));
  fill.forEach(p => p.delay = fillStart + p.order);

  particles = [...outline, ...fill];
  centerStart = fillStart + 200;
}

function roundedText(text, x, y, size, color, alpha, scaleMult = 1) {
  ctx.save();
  ctx.font = `bold ${Math.max(8, size * scaleMult)}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Glow
  if (alpha > 10) {
    ctx.shadowColor = `rgba(${color[0]},${color[1]},${color[2]},${alpha / 255})`;
    ctx.shadowBlur = 14 * scaleMult;
  }

  ctx.globalAlpha = alpha / 255;
  ctx.fillStyle = `rgb(${color[0]},${color[1]},${color[2]})`;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawParticle(p) {
  if (frame <= p.delay && p.alpha <= 0) return;

  if (frame > p.delay && p.alpha < 255) {
    p.alpha = Math.min(255, p.alpha + 14 + Math.floor(Math.random() * 5));
  }

  const flick = p.alpha >= 255
    ? .75 + .25 * Math.sin(frame * .04 + p.flicker)
    : 1;

  const alpha = Math.floor(p.alpha * flick);
  if (alpha <= 0) return;

  roundedText(
    p.word,
    p.x,
    p.y,
    p.fontSize,
    p.color,
    alpha,
    p.sizeMult
  );
}

function draw() {
  frame++;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#0a0508";
  ctx.fillRect(0, 0, W, H);

  for (const p of particles) drawParticle(p);

  if (frame > centerStart) {
    const progress = Math.min(1, (frame - centerStart) / 60);
    const centerAlpha = Math.floor(255 * (1 - Math.exp(-progress * 8)));
    const pulse = 1 + .025 * Math.sin(frame * .05);

    ctx.save();
    ctx.font = `bold ${54 * pulse}px Georgia`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.shadowColor = `rgba(255, 150, 130, ${centerAlpha / 255})`;
    ctx.shadowBlur = 25;

    ctx.globalAlpha = centerAlpha / 255;
    ctx.fillStyle = "rgb(255,250,245)";
    ctx.fillText(CENTER_TEXT, W / 2, H / 2 + Y_OFFSET); // Dịch chữ lên theo Y_OFFSET
    ctx.restore();
  }

  requestAnimationFrame(draw);
}

// ====== KHAI BÁO DOM (Đặt ở đây để tránh lỗi thứ tự) ======
const music = document.getElementById("music");
const playBtn = document.getElementById("playBtn");
const muteBtn = document.getElementById("muteBtn");
const seekSlider = document.getElementById("seekSlider");
const loveBtn = document.getElementById("loveBtn");
const lovePopup = document.getElementById("lovePopup");
const closeLove = document.getElementById("closeLove");
const fallingHearts = document.getElementById("fallingHearts");
const photoHearts = document.getElementById("photoHearts");

// ====== XỬ LÝ NÚT & TỰ ĐỘNG PHÁT ======
playBtn.addEventListener("click", async () => {
  if (music.paused) {
    try {
      await music.play();
      playBtn.textContent = "⏸ Tạm dừng";
    } catch (e) {
      playBtn.textContent = "▶ Bấm lại để phát";
    }
  } else {
    music.pause();
    playBtn.textContent = "▶ Phát nhạc";
  }
});

muteBtn.addEventListener("click", () => {
  music.muted = !music.muted;
  muteBtn.textContent = music.muted ? "🔇" : "🔊";
});

// ====== THANH TUA NHẠC ======
music.addEventListener('loadedmetadata', () => {
  seekSlider.max = music.duration;
});

music.addEventListener('timeupdate', () => {
  seekSlider.value = music.currentTime;
});

seekSlider.addEventListener('input', () => {
  music.currentTime = parseFloat(seekSlider.value);
});

async function autoPlayMusic() {
    music.muted = true;
    music.volume = 1;

    try {
        await music.play();
        playBtn.textContent = "🔊 Bấm vào màn hình để bật nhạc";
    } catch (e) {
        console.log("Autoplay bị chặn");
    }

    const enableSound = async () => {
        music.muted = false;
        await music.play();

        playBtn.textContent = "⏸ Tạm dừng";
        muteBtn.textContent = "🔊";

        document.removeEventListener("click", enableSound);
        document.removeEventListener("touchstart", enableSound);
    };

    document.addEventListener("click", enableSound, { once: true });
    document.addEventListener("touchstart", enableSound, { once: true });
}

autoPlayMusic();
// ====== HIỆU ỨNG POPUP ======
function openPopup() {
  lovePopup.classList.add("show");
  createPhotoBorderHearts();
  if (!rainTimer) {
    createFallingHeart();
    rainTimer = setInterval(createFallingHeart, 140);
  }
}

function closePopup() {
  lovePopup.classList.remove("show");
  if (rainTimer) {
    clearInterval(rainTimer);
    rainTimer = null;
  }
}

canvas.addEventListener("click", (e) => {
  if (frame > centerStart + 50) {
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const dist = Math.hypot(clickX - W / 2, clickY - H / 2);
    if (dist < 100) {
      openPopup();
    }
  }
});

loveBtn.addEventListener("click", openPopup);
closeLove.addEventListener("click", closePopup);
lovePopup.addEventListener("click", (e) => {
  if (e.target === lovePopup) closePopup();
});

// ====== HIỆU ỨNG TRÁI TIM RƠI ======
function createFallingHeart() {
  if (!lovePopup.classList.contains("show")) return;

  const heart = document.createElement("span");
  heart.className = "falling-heart";
  heart.textContent = Math.random() > .2 ? "♥" : "❤";

  heart.style.left = Math.random() * 100 + "vw";
  heart.style.fontSize = (12 + Math.random() * 22) + "px";
  heart.style.animationDuration = (3.2 + Math.random() * 3.8) + "s";
  heart.style.setProperty("--drift", (-80 + Math.random() * 160) + "px");

  fallingHearts.appendChild(heart);
  setTimeout(() => heart.remove(), 7500);
}

// ====== TRÁI TIM VIỀN ẢNH ======
function createPhotoBorderHearts() {
  photoHearts.innerHTML = "";

  const positions = [
    [0, 0], [12, -7], [25, -8], [38, -8], [51, -8], [64, -8], [77, -7], [90, 0],
    [99, 14], [100, 30], [100, 47], [100, 64], [99, 80],
    [90, 99], [77, 106], [64, 107], [51, 107], [38, 107], [25, 106], [12, 99], [0, 90],
    [-7, 76], [-8, 60], [-8, 44], [-7, 28], [-6, 14]
  ];

  positions.forEach(([x, y], i) => {
    const heart = document.createElement("span");
    heart.textContent = "♥";
    heart.style.left = x + "%";
    heart.style.top = y + "%";
    heart.style.animationDelay = (i * 0.07) + "s";
    photoHearts.appendChild(heart);
  });
}

let rainTimer = null;

// ====== KHỞI CHẠY ======
resize();
draw();