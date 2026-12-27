/**
 * 결과를 그림 한 장(1080×1350)으로 그립니다. 첫 화면, 받은 AI 답, 오늘의 문제가 함께 씁니다.
 * 그림은 보는 사람의 브라우저 안에서 그리고 어디에도 올리지 않습니다.
 */
import { bagScale } from './shared.mjs';
import { labelSize, pairBag, smallBag } from './draw.mjs';

const W = 1080,
  H = 1350,
  FLOOR = 905,
  INK = '#10222E';
const font = (weight, size) => `${weight} ${size}px 'Gothic A1', 'Gothic A1 Often', 'Gothic A1 Rest', sans-serif`;

/** SVG 글을 그림으로 바꿉니다. SVG 안의 글자는 이 사이트의 글꼴을 못 쓰므로 빼고, 캔버스에 따로 씁니다. */
async function bitmap(svg, w, h) {
  const doc = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg'),
    img = new Image();
  for (const t of doc.querySelectorAll('text')) t.remove();
  doc.querySelector('.drop')?.removeAttribute('style');
  doc.setAttribute('width', w);
  doc.setAttribute('height', h);
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(doc))}`;
  await img.decode();
  return img;
}

/** 하늘과 저울대를 깔고, 위에 제목, 아래에 결과 두 줄과 출처를 씁니다. paint가 그 사이를 그립니다. */
async function sheet({ title, big, small, fxAsOf, name }, paint) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = W;
  c.height = H;
  // 드문 글자가 든 나라 이름도 이 사이트의 글꼴로 나오게 먼저 받아 둡니다. 못 받으면 휴대폰 글꼴로 씁니다.
  await Promise.all([900, 700, 500].map((w) => document.fonts?.load(font(w, 40), title + big + small))).catch(() => {});
  const put = (t, size, y, color, weight = 900) => {
    x.fillStyle = color;
    for (let z = size; z > 20; z -= 2) {
      x.font = font(weight, z);
      if (x.measureText(t).width < W - 120) break;
    }
    x.fillText(t, W / 2, y);
  };
  x.textAlign = 'center';
  x.fillStyle = '#57B6E0';
  x.fillRect(0, 0, W, FLOOR);
  x.fillStyle = INK;
  x.fillRect(0, FLOOR, W, H - FLOOR);
  put(title, 84, 142, INK);
  await paint(x);
  x.setTransform(1, 0, 0, 1, 0, 0);
  put(big, 74, 1035, '#fff');
  put(small, 50, 1120, '#8FE0FF');
  put('여행 환율 저울  aroo12358.github.io/travel-fx-scale', 34, 1235, '#D5E0E6', 700);
  put(`환율 ${fxAsOf} 기준. AI 추천 출처: GenRank.com`, 28, 1285, '#B4C4CD', 500);
  const blob = await new Promise((r) => {
    c.toBlob(r, 'image/png');
  });
  return blob && new File([blob], `${name}-travel-fx-scale.png`, { type: 'image/png' });
}

/** 저울에 올린 가방 하나. svg는 화면에 있는 저울 그림 그대로이고, 잴 수 없는 나라는 power가 null입니다. */
export const bagCard = (o, svg, tag, power) =>
  sheet(o, async (x) => {
    const k = 2.4,
      s = power === null ? 0.86 : bagScale(power);
    x.translate((W - 390 * k) / 2, FLOOR - 296 * k);
    x.drawImage(await bitmap(svg, 390, 296), 0, 0, 390 * k, 296 * k);
    x.scale(k, k);
    x.translate(180, 262);
    x.scale(s, s);
    x.translate(64, -150);
    x.rotate((8 * Math.PI) / 180);
    x.translate(-64, 150);
    x.fillStyle = INK;
    x.font = font(900, tag.length > 6 ? 13 : tag.length > 4 ? 16 : 19);
    x.fillText(tag, 86, -126);
  });

/** 기울어진 저울 위의 가방 두 개. 화면과 같은 각도로 기웁니다. bags: [{ name, kind, power, text }] */
export const pairCard = (o, bags, deg) =>
  sheet(o, async (x) => {
    const arm = 262,
      top = 648,
      k = 1.65,
      drop = arm * Math.sin((deg * Math.PI) / 180),
      mid = top + 92;
    x.fillStyle = '#2C4452';
    x.beginPath();
    x.moveTo(W / 2 - 16, mid);
    x.lineTo(W / 2 + 16, mid);
    x.lineTo(W / 2 + 46, FLOOR);
    x.lineTo(W / 2 - 46, FLOOR);
    x.fill();
    x.strokeStyle = INK;
    x.lineWidth = 24;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(W / 2 - arm, mid - drop);
    x.lineTo(W / 2 + arm, mid + drop);
    x.stroke();
    for (const [i, b] of bags.entries()) {
      const y = top + (i ? drop : -drop),
        s = bagScale(b.power),
        img = await bitmap(pairBag(b.name, b.kind).replace('scale(.86)', `scale(${s.toFixed(3)})`), 190, 246);
      x.setTransform(1, 0, 0, 1, W / 2 + (i ? arm : -arm), y);
      x.drawImage(img, -95 * k, -246 * k, 190 * k, 246 * k);
      x.fillStyle = '#E6EBED';
      x.fillRect(-190, 0, 380, 92);
      x.fillStyle = '#AEBBC2';
      x.fillRect(-190, 80, 380, 12);
      x.fillStyle = INK;
      x.font = font(900, 54);
      x.fillText(b.text, 0, 60);
      x.scale(k * s, k * s);
      x.translate(0, -100);
      x.rotate((-4 * Math.PI) / 180);
      x.font = font(900, labelSize(b.name));
      x.fillText(b.name, 0, 10);
    }
  });

/** 오늘 푼 문제. 맞힌 문제는 빨간 가방, 틀린 문제는 점선 가방입니다. 답은 그리지 않습니다. */
export const scoreCard = (o, marks) =>
  sheet(o, async (x) => {
    const w = 184,
      belt = 838,
      left = (W - w * marks.length) / 2,
      end = [left + 14, W - left - 14];
    x.fillStyle = INK;
    x.font = font(900, 250);
    x.fillText(`${marks.filter(Boolean).length}/${marks.length}`, W / 2, 470);
    x.lineCap = 'round';
    x.strokeStyle = INK;
    x.lineWidth = 56;
    x.beginPath();
    x.moveTo(end[0], belt);
    x.lineTo(end[1], belt);
    x.stroke();
    x.fillStyle = '#E6EBED';
    for (let i = 0; i <= 24; i++) {
      x.beginPath();
      x.arc(end[0] + ((end[1] - end[0]) * i) / 24, belt, 6, 0, 7);
      x.fill();
    }
    const h = (w * 72) / 64;
    for (const [i, hit] of marks.entries())
      x.drawImage(await bitmap(smallBag(hit ? 'heavy' : 'none', 1), 64, 72), left + i * w, belt - 28 - h, w, h);
  });

/** 글을 복사합니다. 클립보드를 쓸 수 없는 브라우저(다른 앱 안에서 열린 화면 등)에서는 옛 방식으로 한 번 더 해 봅니다. */
export async function copyText(text) {
  try {
    return await navigator.clipboard.writeText(text);
  } catch {
    /* 아래에서 다시 */
  }
  const box = document.createElement('textarea'),
    was = document.activeElement;
  box.value = text;
  box.readOnly = true;
  box.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.append(box);
  box.focus({ preventScroll: true });
  box.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    /* 복사를 아예 막은 브라우저 */
  }
  box.remove();
  was?.focus?.({ preventScroll: true });
  if (!ok) throw new Error('복사할 수 없는 브라우저');
}
/** 글과 주소를 보냅니다. 보내기 창이 없거나 열리지 않으면 복사해 둡니다. */
export async function sendText(title, text, say, copied) {
  if (navigator.share)
    try {
      await navigator.share({ title, text });
      return say('보냈어요.');
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  await copyText(text).then(
    () => say(copied),
    () => say('복사하지 못했어요. 주소창의 주소를 복사해 주세요.'),
  );
}
/** 그림을 보냅니다. 그림을 보낼 수 없는 브라우저에서는 파일로 저장합니다. */
export async function sendCard(make, say) {
  const file = await make().catch(() => null);
  if (!file) return say('그림을 만들지 못했어요. 글과 주소로 보내 주세요.');
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return say('보냈어요.');
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2e4);
  say('그림을 저장했어요.');
}
