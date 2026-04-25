const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const result = document.getElementById('result');

let trail = [];
let lastDetectedTime = 0;
let lastX = 0;
let lastY = 0;

let strikes = 0;
let balls = 0;

// 🔥 球速
let firstX = 0;
let firstY = 0;
let firstTime = 0;
let maxSpeed = 0;

navigator.mediaDevices.getUserMedia({ video: true })
  .then(stream => {
    video.srcObject = stream;
  })
  .catch(() => {
    result.textContent = "カメラエラー";
  });

function detect() {

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  // 🔴 ストライクゾーン
  const zoneX = 120;
  const zoneY = 40;
  const zoneW = 160;
  const zoneH = 220;

  ctx.strokeStyle = "red";
  ctx.lineWidth = 3;
  ctx.strokeRect(zoneX, zoneY, zoneW, zoneH);

  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = frame.data;

  let pixels = [];
  let detectedNow = false;

  // 🟡 黄色検出（少し安定調整）
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i+1];
    const b = data[i+2];

    if (r > 170 && g > 170 && b < 100 && Math.abs(r - g) < 60) {
      const index = i / 4;
      const x = index % canvas.width;
      const y = Math.floor(index / canvas.width);
      pixels.push({x, y});
    }
  }

  if (pixels.length > 120) {

    let sumX = 0;
    let sumY = 0;

    pixels.forEach(p => {
      sumX += p.x;
      sumY += p.y;
    });

    const cx = sumX / pixels.length;
    const cy = sumY / pixels.length;

    let minX = Infinity, maxX = 0, minY = Infinity, maxY = 0;

    pixels.forEach(p => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const width = maxX - minX;
    const height = maxY - minY;

    if (width < 120 && height < 120) {

      detectedNow = true;
      lastDetectedTime = Date.now();

      // 🔥 最初の記録
      if (firstTime === 0) {
        firstX = cx;
        firstY = cy;
        firstTime = Date.now();
      }

      // 🔵 ボール（見やすく）
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, 2 * Math.PI);
      ctx.fillStyle = "blue";
      ctx.fill();

      // 軌道
      trail.push({x: cx, y: cy});
      if (trail.length > 25) trail.shift();

      ctx.beginPath();
      for (let i = 0; i < trail.length; i++) {
        if (i === 0) ctx.moveTo(trail[i].x, trail[i].y);
        else ctx.lineTo(trail[i].x, trail[i].y);
      }
      ctx.strokeStyle = "cyan";
      ctx.lineWidth = 3;
      ctx.stroke();

      lastX = cx;
      lastY = cy;

      result.textContent = `⚾ 判定中... (${strikes}-${balls})`;
      result.style.color = "black";
    }
  }

  // 🔥 判定＋球速
  if (!detectedNow && Date.now() - lastDetectedTime > 300 && trail.length > 0) {

    const dx = lastX - firstX;
    const dy = lastY - firstY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    const time = (Date.now() - firstTime) / 1000;

    // 🔥 スケール調整（リアル寄り）
    let speed = Math.round((distance / time) * 0.2);
    if (speed > 180) speed = 180;

    // 🔥 MAX更新
    if (speed > maxSpeed) {
      maxSpeed = speed;
    }

    if (
      lastX > zoneX &&
      lastX < zoneX + zoneW &&
      lastY > zoneY &&
      lastY < zoneY + zoneH
    ) {
      strikes++;
      result.textContent = `⚾ STRIKE ${speed} km/h\nMAX:${maxSpeed}`;
      result.style.color = "green";
    } else {
      balls++;
      result.textContent = `⚾ BALL ${speed} km/h\nMAX:${maxSpeed}`;
      result.style.color = "red";
    }

    if (strikes >= 3) {
      result.textContent = `⚾ OUT!\n${speed} km/h (MAX:${maxSpeed})`;
      strikes = 0;
      balls = 0;
    }

    if (balls >= 4) {
      result.textContent = `⚾ WALK!\n${speed} km/h (MAX:${maxSpeed})`;
      strikes = 0;
      balls = 0;
    }

    trail = [];
    firstTime = 0;
  }

  requestAnimationFrame(detect);
}

detect();
document.getElementById("resetBtn").onclick = () => {
  strikes = 0;
  balls = 0;
  maxSpeed = 0;

  trail = [];
  firstTime = 0;

  result.textContent = "リセット完了";
  result.style.color = "white";
};