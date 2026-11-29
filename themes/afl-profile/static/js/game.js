/* Keep the ball up: a small canvas game. No dependencies. */
(function () {
  'use strict';

  var canvas = document.getElementById('game');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var scoreEl = document.getElementById('score');
  var bestEl = document.getElementById('best');
  var restartBtn = document.getElementById('game-restart');

  var W = 720, H = 480;               // logical size; the canvas is scaled to fit
  var BALL_R = 12;
  var PADDLE_H = 14;
  var PADDLE_Y = H - 36;
  var STEP = 1 / 120;                 // fixed physics step in seconds

  var colors = { bg: '#151c19', text: '#e9eeea', muted: '#8c9a92', accent: '#c8f169' };
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    var pick = function (name, fallback) { return cs.getPropertyValue(name).trim() || fallback; };
    colors.bg = pick('--surface', colors.bg);
    colors.text = pick('--text', colors.text);
    colors.muted = pick('--faint', colors.muted);
    colors.accent = pick('--accent', colors.accent);
  }

  var best = 0;
  try { best = parseInt(localStorage.getItem('ball-best') || '0', 10) || 0; } catch (e) {}
  bestEl.textContent = best;

  var state = 'ready';                // ready | playing | paused | over
  var score, ball, paddle, trail, acc, last, keys = { left: false, right: false };
  var announce = '';

  function reset() {
    score = 0;
    paddle = { x: W / 2, w: 120 };
    ball = { x: W / 2, y: 120, vx: 140 * (Math.random() < 0.5 ? -1 : 1), vy: 0 };
    trail = [];
    acc = 0;
    scoreEl.textContent = '0';
  }

  function gravity() { return 1300 + Math.min(score, 40) * 18; }
  function paddleWidth() { return Math.max(64, 120 - score * 1.4); }

  function start() {
    if (state === 'over' || state === 'ready') reset();
    state = 'playing';
    last = performance.now();
  }
  function pause() { if (state === 'playing') state = 'paused'; }

  function endGame() {
    state = 'over';
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      try { localStorage.setItem('ball-best', String(best)); } catch (e) {}
    }
    announce = score === 1 ? '1 bounce' : score + ' bounces';
  }

  function step(dt) {
    var g = gravity();
    paddle.w = paddleWidth();

    if (keys.left) paddle.x -= 720 * dt;
    if (keys.right) paddle.x += 720 * dt;
    paddle.x = Math.max(paddle.w / 2, Math.min(W - paddle.w / 2, paddle.x));

    ball.vy += g * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (ball.x < BALL_R) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); }
    if (ball.x > W - BALL_R) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx); }
    if (ball.y < BALL_R) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy) * 0.8; }

    var top = PADDLE_Y;
    if (ball.vy > 0 && ball.y + BALL_R >= top && ball.y + BALL_R <= top + PADDLE_H + 18 &&
        ball.x >= paddle.x - paddle.w / 2 - BALL_R * 0.6 && ball.x <= paddle.x + paddle.w / 2 + BALL_R * 0.6) {
      var off = (ball.x - paddle.x) / (paddle.w / 2);           // -1 .. 1
      ball.y = top - BALL_R;
      ball.vy = -(640 + Math.min(score, 30) * 8);
      var maxVx = Math.min(560, 380 + score * 6);
      ball.vx = Math.max(-maxVx, Math.min(maxVx, ball.vx * 0.35 + off * 360));
      score += 1;
      scoreEl.textContent = score;
    }

    if (ball.y - BALL_R > H) endGame();
  }

  function frame(now) {
    if (state === 'playing') {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += dt;
      while (acc >= STEP && state === 'playing') { step(STEP); acc -= STEP; }
      trail.push({ x: ball.x, y: ball.y });
      if (trail.length > 10) trail.shift();
    }
    draw();
    requestAnimationFrame(frame);
  }

  function centerText(text, y, size, color) {
    ctx.fillStyle = color;
    ctx.font = '600 ' + size + 'px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, W / 2, y);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);

    if (!ball) reset();

    // floor line
    ctx.strokeStyle = colors.muted;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.moveTo(0, PADDLE_Y + PADDLE_H + 14);
    ctx.lineTo(W, PADDLE_Y + PADDLE_H + 14);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // big faint score
    ctx.fillStyle = colors.muted;
    ctx.globalAlpha = 0.18;
    ctx.font = '700 150px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(score), W / 2, H / 2 + 50);
    ctx.globalAlpha = 1;

    // trail
    for (var i = 0; i < trail.length; i++) {
      ctx.globalAlpha = (i / trail.length) * 0.25;
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(trail[i].x, trail[i].y, BALL_R * (0.4 + 0.5 * i / trail.length), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // paddle
    var pw = paddle.w;
    ctx.fillStyle = colors.text;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(paddle.x - pw / 2, PADDLE_Y, pw, PADDLE_H, 7); else ctx.rect(paddle.x - pw / 2, PADDLE_Y, pw, PADDLE_H);
    ctx.fill();

    // ball
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();

    // overlays
    if (state !== 'playing') {
      ctx.fillStyle = colors.bg;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      if (state === 'ready') {
        centerText('Keep the ball up', H / 2 - 8, 40, colors.text);
        centerText('Tap, click or press space to start', H / 2 + 32, 20, colors.muted);
      } else if (state === 'paused') {
        centerText('Paused', H / 2 - 8, 40, colors.text);
        centerText('Tap, click or press space to resume', H / 2 + 32, 20, colors.muted);
      } else {
        centerText('Game over', H / 2 - 28, 40, colors.text);
        centerText(announce + (score >= best && score > 0 ? '. New best!' : ''), H / 2 + 12, 22, colors.accent);
        centerText('Tap, click or press space to play again', H / 2 + 48, 18, colors.muted);
      }
    }
  }

  /* Sizing: keep the backing store crisp on high-density screens */
  function resize() {
    var dpr = window.devicePixelRatio || 1;
    var cssW = canvas.clientWidth || W;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssW * dpr * H / W);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);
  resize();

  /* Input */
  function moveTo(clientX) {
    var rect = canvas.getBoundingClientRect();
    var x = (clientX - rect.left) / rect.width * W;
    if (paddle) paddle.x = Math.max(paddle.w / 2, Math.min(W - paddle.w / 2, x));
  }
  canvas.addEventListener('pointermove', function (e) { if (state === 'playing') moveTo(e.clientX); });
  canvas.addEventListener('pointerdown', function (e) {
    canvas.focus();
    if (state === 'playing') { moveTo(e.clientX); } else { moveTo(e.clientX); start(); }
  });
  canvas.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { keys.left = true; e.preventDefault(); }
    else if (e.key === 'ArrowRight') { keys.right = true; e.preventDefault(); }
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (state === 'playing') pause(); else start();
    }
  });
  canvas.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
  });
  canvas.addEventListener('blur', function () { keys.left = keys.right = false; pause(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  if (restartBtn) restartBtn.addEventListener('click', function () { reset(); state = 'ready'; canvas.focus(); });

  /* Keep colours in step with the theme toggle */
  readColors();
  new MutationObserver(readColors).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  reset();
  requestAnimationFrame(frame);
})();
