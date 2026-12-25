// 데이터 새로 받기. GenRank는 새 주가 나왔을 때만, 환율은 매번 받습니다.
import { readFile, writeFile } from 'node:fs/promises';
import { config } from '../config.mjs';
import { createClient, collect } from '../src/genrank.mjs';
import { ECB_URL, PPP_URL, parseEcb, ecbSeries, checkEcb, summarize, parsePpp } from '../src/fx.mjs';
import { BIS_URL, unzipFirst, parseBis, bisDailySeries, estimateSeries } from '../src/bis.mjs';
import { countries, findCountry } from '../src/countries.mjs';

const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const force = process.argv.includes('--force');
const read = async (f) =>
  JSON.parse(await readFile(new URL(`../data/${f}`, import.meta.url), 'utf8').catch(() => 'null'));
const save = (f, d) => writeFile(new URL(`../data/${f}`, import.meta.url), JSON.stringify(d, null, 1) + '\n');
const download = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!r.ok) throw new Error(`${new URL(url).host}: HTTP ${r.status}`);
  return r;
};

const all = [...new Set(countries.map((c) => c.currency))];
const age = (iso) => (Date.now() - Date.parse(iso)) / 864e5;

/** BIS 파일은 일주일에 한 번만 새로 받습니다. 실패하면 저장된 값을 씁니다. */
async function loadBis(missing) {
  const old = await read('bis.json');
  if (old && age(old.fetchedAt) < 7 && !force) return old;
  try {
    const buf = Buffer.from(await (await download(BIS_URL)).arrayBuffer());
    const { daily, monthly } = parseBis(unzipFirst(buf), [...missing, 'KRW']);
    if (!(daily.KRW?.length > 2000)) throw new Error('원화 값이 없습니다');
    for (const c of Object.keys(daily)) if (age(daily[c].at(-1)[0]) > 21) delete daily[c];
    for (const c of Object.keys(monthly)) if (daily[c]) delete monthly[c];
    const data = { fetchedAt: new Date().toISOString(), daily, monthly };
    await writeFile(new URL('../data/bis.json', import.meta.url), JSON.stringify(data) + '\n');
    return data;
  } catch (e) {
    console.error('BIS를 받지 못했습니다:', e.message);
    return old || { daily: {}, monthly: {} };
  }
}

async function refreshFx() {
  const [xml, ppp] = await Promise.all([
    download(ECB_URL).then((r) => r.text()),
    download(PPP_URL).then((r) => r.json()),
  ]);
  const days = parseEcb(xml);
  checkEcb(days);
  const currencies = {};
  for (const cur of all) {
    const s = summarize(ecbSeries(days, cur), config.windowYears);
    // 고시가 끊긴 통화(예: 루블)는 오늘 값이라고 부를 수 없어 뺍니다.
    if (s && age(s.asOf) < 10) currencies[cur] = { source: 'ECB', ...s };
  }
  const bis = await loadBis(all.filter((c) => !currencies[c]));
  const usd = ecbSeries(days, 'USD');
  for (const cur of all.filter((c) => !currencies[c])) {
    if (bis.daily[cur]) {
      const s = summarize(bisDailySeries(bis, cur), config.windowYears);
      if (s && age(s.asOf) < 21) currencies[cur] = { source: 'BIS', ...s };
      continue;
    }
    const e = estimateSeries(
      bis,
      cur,
      usd.filter(([d]) => d >= '2016-01-01'),
    );
    const s = e && summarize(e.series, config.windowYears);
    if (s) currencies[cur] = { source: 'BIS', est: e.est, ...s };
  }
  const any = currencies.USD;
  await save('fx.json', {
    asOf: any.asOf,
    from: any.from,
    fetchedAt: new Date().toISOString(),
    currencies,
    ppp: parsePpp(ppp, new Set(['KOR', ...countries.map((c) => c.iso3)])),
  });
  const missing = all.filter((c) => !currencies[c]);
  const of = (f) =>
    Object.entries(currencies)
      .filter(([, v]) => f(v))
      .map(([k, v]) => k + (v.est ? `(${v.est.month}, ±${v.est.max}%)` : ''))
      .join(' ');
  console.log(
    `환율 ${any.asOf} 기준, 통화 ${Object.keys(currencies).length}개. BIS 매일: ${of((v) => v.source === 'BIS' && !v.est)}. BIS 어림: ${of((v) => v.est)}. 없음: ${missing.join(' ')}`,
  );
}

async function refreshGenrank() {
  const api = createClient({ key: process.env.GENRANK_API_KEY, language: config.language });
  const old = await read('genrank.json');
  if (old && !force) {
    const { runs } = await api.get('/runs', { weeks: 2 });
    const latest = runs
      .filter((r) => r.status === 'completed' && r.scope === 'national')
      .map((r) => r.week_start)
      .sort()
      .at(-1);
    if (latest && latest <= old.week) return console.log(`GenRank ${old.week} 주가 최신입니다. 요청 1회.`);
  }
  const data = await collect(api, config.category);
  // 나라가 아닌 이름(권역, 앱, 여행사)은 저장하지 않습니다. 새로 나온 나라가 빠지지 않는지 로그로 확인합니다.
  const other = data.entities.filter((e) => !findCountry(e.name)).map((e) => e.name);
  data.entities = data.entities.filter((e) => findCountry(e.name));
  if (!data.entities.length || !data.questions.length) throw new Error('GenRank 응답이 비어 있어 저장하지 않습니다.');
  await save('genrank.json', data);
  console.log(
    `GenRank ${data.week} 주, 나라 ${data.entities.length}개, 질문 ${data.questions.length}개, 요청 ${api.count()}회. 뺀 이름: ${other.join(', ') || '없음'}`,
  );
}

// 한쪽이 실패해도 다른 쪽은 저장합니다. 실패한 쪽은 지난번 자료가 그대로 남고, 화면에는 받지 못했다고 적습니다.
const jobs = [only !== 'genrank' && ['fx', refreshFx], only !== 'fx' && ['genrank', refreshGenrank]].filter(Boolean);
const status = (await read('status.json')) || {};
for (const [i, r] of (await Promise.allSettled(jobs.map(async ([, job]) => job()))).entries()) {
  status[jobs[i][0]] = { ok: r.status === 'fulfilled', at: new Date().toISOString() };
  if (r.status === 'rejected') {
    console.error('실패:', r.reason.message);
    process.exitCode = 1;
  }
}
await save('status.json', status);
