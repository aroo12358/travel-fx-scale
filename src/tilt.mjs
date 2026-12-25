// 휴대폰을 저울처럼 기울여 고르기. 화면과 상관없는 계산만 모아 테스트할 수 있게 둡니다.
const rad = (d) => (d * Math.PI) / 180;
/**
 * 화면의 오른쪽이 얼마나 아래로 기울었는지(도). 오른쪽이 내려가면 +, 왼쪽이 내려가면 −입니다.
 * 기기가 알려주는 beta와 gamma를 중력 방향으로 바꿔 계산하므로, 휴대폰을 눕혀 들든 세워 들든 같은 값이 나옵니다.
 * angle은 화면을 돌린 각도(0, 90, 180, 270)입니다.
 */
export function roll(beta, gamma, angle = 0) {
  const x = Math.cos(rad(beta)) * Math.sin(rad(gamma)),
    y = Math.sin(rad(beta)),
    side = { 0: x, 90: y, 180: -x, 270: -y }[((angle % 360) + 360) % 360] ?? x;
  return (Math.asin(Math.max(-1, Math.min(1, side))) * 180) / Math.PI;
}
/** 한 번 수평으로 든 다음, 한쪽으로 enter도 넘게 기울여 hold밀리초 멈추면 그쪽을 고른 것으로 봅니다. 스쳐 지나간 기울기는 세지 않습니다. */
export function leaning({ level = 10, enter = 20, leave = 15, hold = 500 } = {}) {
  let ready = false,
    side = null,
    since = 0;
  return {
    reset() {
      ready = false;
      side = null;
    },
    feed(deg, ms) {
      if (!ready) {
        ready = Math.abs(deg) <= level;
        return { ready, side: null, picked: null };
      }
      const now =
        deg >= enter
          ? 'right'
          : deg <= -enter
            ? 'left'
            : side && Math.abs(deg) >= leave && Math.sign(deg) === (side === 'right' ? 1 : -1)
              ? side
              : null;
      if (now !== side) {
        side = now;
        since = ms;
      }
      return { ready, side, picked: side && ms - since >= hold ? side : null };
    },
  };
}
