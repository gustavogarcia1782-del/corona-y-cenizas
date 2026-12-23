const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const lifeEl = document.getElementById("life");
const bestEl = document.getElementById("best");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startButton = document.getElementById("startButton");
const soundButton = document.getElementById("soundButton");

let running = false;
let muted = false;
let score = 0;
let life = 3;
let best = Number(localStorage.getItem("coronaCenizasBest") || 0);
let lastTime = 0;
let spawnTimer = 0;
let enemyTimer = 0;
const keys = {};
const items = [];

const player = { x: 360, y: 475, width: 46, height: 52, speed: 330 };
bestEl.textContent = best;

function tone(frequency, duration = 0.07) {
  if (muted) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const audio = new AudioCtx();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.035, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

function reset() {
  score = 0;
  life = 3;
  spawnTimer = 0;
  enemyTimer = 0;
  items.length = 0;
  player.x = 360;
  scoreEl.textContent = score;
  lifeEl.textContent = life;
}

function start() {
  reset();
  running = true;
  overlay.classList.add("hidden");
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function end() {
  running = false;
  if (score > best) {
    best = score;
    localStorage.setItem("coronaCenizasBest", String(best));
  }
  bestEl.textContent = best;
  overlayTitle.textContent = "El reino cayó";
  overlayText.textContent = `Alcanzaste ${score} puntos. La corona espera otro intento.`;
  startButton.textContent = "Intentar de nuevo";
  overlay.classList.remove("hidden");
}

function spawn(type) {
  const radius = type === "enemy" ? 15 : 11;
  items.push({
    type,
    x: 25 + Math.random() * (canvas.width - 50),
    y: -25,
    radius,
    speed: (type === "enemy" ? 150 : 125) + Math.random() * 70
  });
}

function update(dt) {
  if (keys.ArrowLeft || keys.a) player.x -= player.speed * dt;
  if (keys.ArrowRight || keys.d) player.x += player.speed * dt;
  player.x = Math.max(24, Math.min(canvas.width - 24, player.x));

  spawnTimer -= dt;
  enemyTimer -= dt;
  if (spawnTimer <= 0) {
    spawn("flame");
    spawnTimer = 0.65 + Math.random() * 0.45;
  }
  if (enemyTimer <= 0) {
    spawn("enemy");
    enemyTimer = 1.25 + Math.random() * 0.85;
  }

  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    item.y += item.speed * dt;
    const dx = item.x - player.x;
    const dy = item.y - player.y;
    if (Math.hypot(dx, dy) < item.radius + 25) {
      if (item.type === "flame") {
        score += 10;
        scoreEl.textContent = score;
        tone(620);
      } else {
        life -= 1;
        lifeEl.textContent = life;
        tone(110, 0.12);
        if (life <= 0) end();
      }
      items.splice(i, 1);
    } else if (item.y > canvas.height + 30) {
      items.splice(i, 1);
    }
  }
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#24202d");
  gradient.addColorStop(1, "#111015");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(212,173,98,.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = "#d4ad62";
  ctx.beginPath();
  ctx.moveTo(-23, 22); ctx.lineTo(-16, -8); ctx.lineTo(-7, -22);
  ctx.lineTo(0, -10); ctx.lineTo(8, -22); ctx.lineTo(17, -8); ctx.lineTo(23, 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7a3e32";
  ctx.fillRect(-17, 8, 34, 15);
  ctx.restore();
}

function drawItems() {
  for (const item of items) {
    if (item.type === "flame") {
      ctx.fillStyle = "#f4dba2";
      ctx.beginPath();
      ctx.moveTo(item.x, item.y - 14);
      ctx.bezierCurveTo(item.x + 14, item.y - 3, item.x + 10, item.y + 13, item.x, item.y + 14);
      ctx.bezierCurveTo(item.x - 10, item.y + 13, item.x - 14, item.y - 3, item.x, item.y - 14);
      ctx.fill();
    } else {
      ctx.fillStyle = "#4b2637";
      ctx.beginPath(); ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#b66b78";
      ctx.beginPath(); ctx.arc(item.x - 5, item.y - 4, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(item.x + 5, item.y - 4, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function loop(now) {
  if (!running) return;
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;
  update(dt);
  drawBackground();
  drawItems();
  drawPlayer();
  if (running) requestAnimationFrame(loop);
}

window.addEventListener("keydown", event => {
  keys[event.key] = true;
  if (["ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
});
window.addEventListener("keyup", event => { keys[event.key] = false; });

for (const button of document.querySelectorAll("[data-key]")) {
  const key = button.dataset.key;
  const press = event => { event.preventEvent?.(); keys[key] = true; };
  const release = () => { keys[key] = false; };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointerleave", release);
  button.addEventListener("pointercancel", release);
}

startButton.addEventListener("click", start);
soundButton.addEventListener("click", () => {
  muted = !muted;
  soundButton.textContent = muted ? "×" : "♪";
  soundButton.setAttribute("aria-label", muted ? "Activar sonido" : "Silenciar sonido");
});

drawBackground();
drawPlayer();
