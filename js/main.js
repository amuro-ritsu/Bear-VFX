import { applyRainEffect, initRainParticles } from './effect_rain.js';
import { applySnowEffect, initSnowParticles } from './effect_snow.js';
import { applyStarEffect, initStars, initShootingStars, getTwinkleSpeedMultiplier } from './effect_stars.js';
import { exportFramesAsZip } from './utils.js';

// ========== DOM要素 ==========
// 共通
const loopSecondsInput = document.getElementById('loopSeconds');
const fpsSelect = document.getElementById('fpsSelect');
const canvas = document.getElementById('previewCanvas');
const ctx = canvas.getContext('2d');
const playButton = document.getElementById('playPreview');
const stopButton = document.getElementById('stopPreview');

// タブ
const tabButtons = document.querySelectorAll('.tab-btn');
const rainControls = document.getElementById('rainControls');
const snowControls = document.getElementById('snowControls');
const starsControls = document.getElementById('starsControls');

// 雨
const rainAmountInput = document.getElementById('rainAmount');
const rainAmountValue = document.getElementById('rainAmountValue');
const rainSpeedSelect = document.getElementById('rainSpeedSelect');
const rainStartButton = document.getElementById('rainStartButton');

// 雪
const snowAmountInput = document.getElementById('snowAmount');
const snowAmountValue = document.getElementById('snowAmountValue');
const snowSpeedSelect = document.getElementById('snowSpeedSelect');
const snowStartButton = document.getElementById('snowStartButton');

// 星空
const starAmountInput = document.getElementById('starAmount');
const starAmountValue = document.getElementById('starAmountValue');
const starSizeInput = document.getElementById('starSize');
const starSizeValue = document.getElementById('starSizeValue');
const twinkleSpeedSelect = document.getElementById('twinkleSpeed');
const starColorSelect = document.getElementById('starColor');
const shootingStarEnabled = document.getElementById('shootingStarEnabled');
const shootingStarFreqSelect = document.getElementById('shootingStarFreq');
const starsStartButton = document.getElementById('starsStartButton');

// ========== 定数 ==========
const PREVIEW_W = 853;
const PREVIEW_H = 480;
const OUTPUT_W = 1920;
const OUTPUT_H = 1080;

// ========== 状態 ==========
let previewTimer = null;
let currentEffect = 'rain'; // 'rain', 'snow', 'stars'

// ========== タブ切り替え ==========
tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    // アクティブクラスの切り替え
    tabButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    // エフェクトの切り替え
    currentEffect = btn.dataset.effect;
    
    // コントロールパネルの表示切り替え
    rainControls.style.display = currentEffect === 'rain' ? 'flex' : 'none';
    snowControls.style.display = currentEffect === 'snow' ? 'flex' : 'none';
    starsControls.style.display = currentEffect === 'stars' ? 'flex' : 'none';
    
    // プレビュー再初期化
    initPreview();
  });
});

// ========== 雨関連 ==========
rainAmountInput.addEventListener('input', () => {
  rainAmountValue.textContent = rainAmountInput.value;
  if (currentEffect === 'rain') initPreview();
});

rainSpeedSelect.addEventListener('change', () => {
  if (currentEffect === 'rain') initPreview();
});

function getRainSettings(loopFrames) {
  const baseSpeed = parseInt(rainSpeedSelect.value);
  const naturalCycle = baseSpeed * loopFrames;
  const cyclePixels = Math.max(naturalCycle, OUTPUT_H * 3);
  return { baseSpeed, cyclePixels };
}

function drawRainPreview(frame, loopFrames, count) {
  ctx.fillStyle = '#000033';
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

  ctx.save();
  ctx.scale(PREVIEW_W / OUTPUT_W, PREVIEW_H / OUTPUT_H);

  const { baseSpeed } = getRainSettings(loopFrames);
  applyRainEffect(ctx, OUTPUT_W, OUTPUT_H, frame, loopFrames, count, baseSpeed, {
    windPower: 50
  });

  ctx.restore();
}

rainStartButton.addEventListener('click', async () => {
  const fps = parseInt(fpsSelect.value);
  const sec = parseFloat(loopSecondsInput.value);
  const loopFrames = Math.round(sec * fps);
  const count = parseInt(rainAmountInput.value);

  const { baseSpeed, cyclePixels } = getRainSettings(loopFrames);
  initRainParticles(OUTPUT_W, count, cyclePixels);

  rainStartButton.disabled = true;
  rainStartButton.textContent = '生成中…（0%）';

  const offscreen = new OffscreenCanvas(OUTPUT_W, OUTPUT_H);
  const offCtx = offscreen.getContext('2d');
  const frames = [];

  for (let i = 0; i < loopFrames; i++) {
    offCtx.clearRect(0, 0, OUTPUT_W, OUTPUT_H);
    applyRainEffect(offCtx, OUTPUT_W, OUTPUT_H, i, loopFrames, count, baseSpeed, {
      windPower: 50
    });

    const blob = await offscreen.convertToBlob({ type: 'image/png' });
    frames.push({ blob, index: i });

    const progress = Math.round((i + 1) / loopFrames * 100);
    rainStartButton.textContent = `生成中…(${progress}%)`;
  }

  await exportFramesAsZip(frames, loopFrames, fps, 'rain_overlay');

  rainStartButton.disabled = false;
  rainStartButton.textContent = '☂ 雨オーバーレイ連番を書き出す (1920×1080 PNG)';
});

// ========== 雪関連 ==========
snowAmountInput.addEventListener('input', () => {
  snowAmountValue.textContent = snowAmountInput.value;
  if (currentEffect === 'snow') initPreview();
});

snowSpeedSelect.addEventListener('change', () => {
  if (currentEffect === 'snow') initPreview();
});

function getSnowSettings(loopFrames) {
  const pixelsPerFrame = parseInt(snowSpeedSelect.value);
  const naturalCycle = pixelsPerFrame * loopFrames;
  const minSafeCycle = OUTPUT_H * 3;
  const cyclePixels = Math.max(naturalCycle, minSafeCycle);
  return { pixelsPerFrame, cyclePixels };
}

function drawSnowPreview(frame, loopFrames, count) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

  ctx.save();
  ctx.scale(PREVIEW_W / OUTPUT_W, PREVIEW_H / OUTPUT_H);

  const { pixelsPerFrame } = getSnowSettings(loopFrames);
  applySnowEffect(ctx, OUTPUT_W, OUTPUT_H, frame, loopFrames, count, pixelsPerFrame);

  ctx.restore();
}

snowStartButton.addEventListener('click', async () => {
  const fps = parseInt(fpsSelect.value);
  const sec = parseFloat(loopSecondsInput.value);
  const loopFrames = Math.round(sec * fps);
  const count = parseInt(snowAmountInput.value);

  const { pixelsPerFrame, cyclePixels } = getSnowSettings(loopFrames);
  initSnowParticles(OUTPUT_W, count, cyclePixels);

  snowStartButton.disabled = true;
  snowStartButton.textContent = '生成中…（0%）';

  const offscreen = new OffscreenCanvas(OUTPUT_W, OUTPUT_H);
  const offCtx = offscreen.getContext('2d');
  const frames = [];

  for (let i = 0; i < loopFrames; i++) {
    offCtx.clearRect(0, 0, OUTPUT_W, OUTPUT_H);
    applySnowEffect(offCtx, OUTPUT_W, OUTPUT_H, i, loopFrames, count, pixelsPerFrame);

    const blob = await offscreen.convertToBlob({ type: 'image/png' });
    frames.push({ blob, index: i });

    const progress = Math.round((i + 1) / loopFrames * 100);
    snowStartButton.textContent = `生成中…(${progress}%)`;
  }

  await exportFramesAsZip(frames, loopFrames, fps, 'snow_overlay');

  snowStartButton.disabled = false;
  snowStartButton.textContent = '❄ 雪オーバーレイ連番を書き出す (1920×1080 PNG)';
});

// ========== 星空関連 ==========
starAmountInput.addEventListener('input', () => {
  starAmountValue.textContent = starAmountInput.value;
  if (currentEffect === 'stars') initPreview();
});

starSizeInput.addEventListener('input', () => {
  starSizeValue.textContent = starSizeInput.value;
  if (currentEffect === 'stars') initPreview();
});

twinkleSpeedSelect.addEventListener('change', () => {
  if (currentEffect === 'stars') initPreview();
});

starColorSelect.addEventListener('change', () => {
  if (currentEffect === 'stars') initPreview();
});

shootingStarEnabled.addEventListener('change', () => {
  if (currentEffect === 'stars') initPreview();
});

shootingStarFreqSelect.addEventListener('change', () => {
  if (currentEffect === 'stars') initPreview();
});

function getStarsSettings() {
  const fps = parseInt(fpsSelect.value);
  const sec = parseFloat(loopSecondsInput.value);
  const loopFrames = Math.round(sec * fps);
  const count = parseInt(starAmountInput.value);
  const sizeMultiplier = parseFloat(starSizeInput.value);
  const twinkleSpeed = twinkleSpeedSelect.value;
  const colorMode = starColorSelect.value;
  const enableShooting = shootingStarEnabled.checked;
  const shootingFreq = shootingStarFreqSelect.value;
  
  return {
    fps,
    sec,
    loopFrames,
    count,
    sizeMultiplier,
    twinkleSpeed,
    colorMode,
    enableShooting,
    shootingFreq
  };
}

function drawStarsPreview(frame, loopFrames, twinkleSpeedMultiplier, enableShooting) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

  ctx.save();
  ctx.scale(PREVIEW_W / OUTPUT_W, PREVIEW_H / OUTPUT_H);

  applyStarEffect(ctx, OUTPUT_W, OUTPUT_H, frame, loopFrames, twinkleSpeedMultiplier, enableShooting);

  ctx.restore();
}

starsStartButton.addEventListener('click', async () => {
  const settings = getStarsSettings();
  const twinkleSpeedMultiplier = getTwinkleSpeedMultiplier(settings.twinkleSpeed);

  initStars(OUTPUT_W, OUTPUT_H, settings.count, settings.loopFrames, settings.colorMode, settings.sizeMultiplier);
  
  if (settings.enableShooting) {
    initShootingStars(OUTPUT_W, OUTPUT_H, settings.loopFrames, settings.shootingFreq);
  }

  starsStartButton.disabled = true;
  starsStartButton.textContent = '生成中…（0%）';

  const offscreen = new OffscreenCanvas(OUTPUT_W, OUTPUT_H);
  const offCtx = offscreen.getContext('2d');
  const frames = [];

  for (let i = 0; i < settings.loopFrames; i++) {
    offCtx.clearRect(0, 0, OUTPUT_W, OUTPUT_H);
    applyStarEffect(offCtx, OUTPUT_W, OUTPUT_H, i, settings.loopFrames, twinkleSpeedMultiplier, settings.enableShooting);

    const blob = await offscreen.convertToBlob({ type: 'image/png' });
    frames.push({ blob, index: i });

    const progress = Math.round((i + 1) / settings.loopFrames * 100);
    starsStartButton.textContent = `生成中…(${progress}%)`;
  }

  await exportFramesAsZip(frames, settings.loopFrames, settings.fps, 'starry_sky');

  starsStartButton.disabled = false;
  starsStartButton.textContent = '⭐ 星空オーバーレイ連番を書き出す (1920×1080 PNG)';
});

// ========== プレビュー関連 ==========
function startPreview(fps, loopFrames) {
  if (previewTimer) clearInterval(previewTimer);
  let frame = 0;
  
  previewTimer = setInterval(() => {
    switch (currentEffect) {
      case 'rain':
        drawRainPreview(frame % loopFrames, loopFrames, parseInt(rainAmountInput.value));
        break;
      case 'snow':
        drawSnowPreview(frame % loopFrames, loopFrames, parseInt(snowAmountInput.value));
        break;
      case 'stars':
        const settings = getStarsSettings();
        const twinkleSpeedMultiplier = getTwinkleSpeedMultiplier(settings.twinkleSpeed);
        drawStarsPreview(frame % loopFrames, loopFrames, twinkleSpeedMultiplier, settings.enableShooting);
        break;
    }
    frame++;
  }, 1000 / fps);

  playButton.disabled = true;
  stopButton.disabled = false;
}

function stopPreview() {
  clearInterval(previewTimer);
  previewTimer = null;
  playButton.disabled = false;
  stopButton.disabled = true;
}

function initPreview() {
  const fps = parseInt(fpsSelect.value);
  const sec = parseFloat(loopSecondsInput.value);
  const loopFrames = Math.round(sec * fps);

  switch (currentEffect) {
    case 'rain':
      const rainCount = parseInt(rainAmountInput.value);
      const { cyclePixels: rainCycle } = getRainSettings(loopFrames);
      initRainParticles(OUTPUT_W, rainCount, rainCycle);
      drawRainPreview(0, loopFrames, rainCount);
      break;
      
    case 'snow':
      const snowCount = parseInt(snowAmountInput.value);
      const { cyclePixels: snowCycle } = getSnowSettings(loopFrames);
      initSnowParticles(OUTPUT_W, snowCount, snowCycle);
      drawSnowPreview(0, loopFrames, snowCount);
      break;
      
    case 'stars':
      const settings = getStarsSettings();
      const twinkleSpeedMultiplier = getTwinkleSpeedMultiplier(settings.twinkleSpeed);
      initStars(OUTPUT_W, OUTPUT_H, settings.count, settings.loopFrames, settings.colorMode, settings.sizeMultiplier);
      if (settings.enableShooting) {
        initShootingStars(OUTPUT_W, OUTPUT_H, settings.loopFrames, settings.shootingFreq);
      }
      drawStarsPreview(0, loopFrames, twinkleSpeedMultiplier, settings.enableShooting);
      break;
  }

  startPreview(fps, loopFrames);
}

// ========== イベントリスナー ==========
playButton.onclick = initPreview;
stopButton.onclick = stopPreview;
loopSecondsInput.onchange = initPreview;
fpsSelect.onchange = initPreview;

// ページ読み込み時に即プレビュー開始
initPreview();
