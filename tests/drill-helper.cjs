// Giải một lượt "Luyện từ vựng" cho E2E. opts.wrong(kind, n): trả true để cố ý làm sai câu đó. Trả về số câu mỗi dạng.
async function answer(p, wrong = false) {
  const st = p.locator('.drill-stage'), kind = await st.getAttribute('data-kind');
  if (kind === 'match') {
    const ids = await p.$$eval('.pair.jp', x => x.map(b => b.dataset.id));
    if (wrong) { await p.locator(`.pair.jp[data-id="${ids[0]}"]`).click(); await p.locator(`.pair.vi[data-id="${ids[1]}"]`).click(); }
    for (const id of ids) { await p.locator(`.pair.jp[data-id="${id}"]`).click(); await p.locator(`.pair.vi[data-id="${id}"]`).click(); }
  } else if (kind === 'tiles') {
    const t = (await st.getAttribute('data-answer')).split('|');
    if (wrong) await p.locator('.tile-bank .tile:not([disabled])').filter({ hasNotText: t[0] }).first().click();
    else for (const x of t) await p.locator(`.tile-bank .tile[data-t="${x}"]:not([disabled])`).first().click();
    await p.locator('.drill-check').click();
  } else if (kind === 'cloze') await p.locator(`.opt[data-ok="${wrong ? 0 : 1}"]`).first().click();
  else { await p.locator('.drill-input').fill(wrong ? 'xxx' : await st.getAttribute('data-answer')); await p.locator('.drill-check').click(); }
  await p.waitForSelector('.drill-next');
  return kind;
}
async function solveDrill(p, { wrong = () => false } = {}) {
  const seen = {};
  await p.waitForSelector('.drill-stage');
  for (let n = 0; n < 60 && !(await p.locator('.drill-end').count()); n++) {
    const kind = await p.locator('.drill-stage').getAttribute('data-kind');
    seen[kind] = (seen[kind] || 0) + 1;
    await answer(p, wrong(kind, n));
    await p.locator('.drill-next').click();
  }
  await p.waitForSelector('.drill-end');
  return seen;
}
module.exports = { solveDrill, answer };
