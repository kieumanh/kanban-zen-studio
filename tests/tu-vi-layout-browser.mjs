// v2.90.0 (Tu vi gọn): đầu trang Tu vi giữ ba nút (Đổi bảo vật, Xem báo cáo, Đổi hiệp khách; v2.91.0 giữ lại nút đổi nhân vật);
// Tâm pháp chia ba nhóm có tiêu đề (một cột dưới 820 px, hai cột từ 820 px, ba cột từ 1180 px); phần “Từ cấp 91 trở lên” gấp lại sẵn
// và mở ra vẫn đủ chữ. Kiểm ở 390 (chạm), 820, 1440 px, cả Thiền lẫn Giang hồ: không tràn ngang.
import assert from 'node:assert/strict';
import { startHarness } from './lib/browser-harness.mjs';
import { openGrowthTab } from './lib/growth-tab.mjs';

const day = (n) =>
  new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
  });
const GROWTH = {
  v: 1,
  hero: 'nam',
  since: day(-40),
  log: [
    {
      id: 'e1',
      d: day(-3),
      s: 'task',
      k: 'task:e1',
      n: 'Việc một',
      p: [20, 0, 0, 0, 0, 0, 0, 0],
    },
    {
      id: 'e2',
      d: day(-2),
      s: 'task',
      k: 'task:e2',
      n: 'Việc hai',
      p: [0, 12, 8, 0, 0, 0, 0, 0],
    },
    {
      id: 'e3',
      d: day(-1),
      s: 'task',
      k: 'task:e3',
      n: 'Việc ba',
      p: [0, 0, 0, 0, 0, 0, 16, 4],
    },
  ],
  spend: [],
};
const seed = () => ({ schema: 1, projects: [], notes: [], growth: GROWTH });
const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const giangho = ({ context }) =>
  context.addInitScript(() => localStorage.setItem('zen-style', 'giangho'));

const h = await startHarness({ seed });
try {
  for (const [width, touch] of [
    [390, true],
    [820, false],
    [1440, false],
  ]) {
    for (const giang of [false, true]) {
      const at = ' (' + width + 'px, ' + (giang ? 'Giang hồ' : 'Thiền') + ')';
      const { context, page } = await h.open(width, {
        touch,
        workspace: seed(),
        setup: giang ? giangho : undefined,
      });
      await h.show(page, 'growth');
      await openGrowthTab(page, 'today');

      // A. Đầu trang giữ đủ ba nút, trong đó có Đổi hiệp khách.
      assert.equal(
        await page.locator('.gr-head-actions [data-gr-change]').count(),
        1,
        'còn nút Đổi hiệp khách' + at,
      );
      assert.equal(
        await page.locator('.gr-head-actions [data-gr-spend]').count(),
        1,
        'còn nút Đổi bảo vật' + at,
      );
      assert.equal(
        await page.locator('.gr-head-actions [data-gr-report]').count(),
        1,
        'còn nút Xem báo cáo tu luyện' + at,
      );
      const acts = await page.evaluate(() =>
        [...document.querySelectorAll('.gr-head-actions .btn')].map((b) =>
          Math.round(b.getBoundingClientRect().top),
        ),
      );
      assert.equal(acts.length, 3, 'đầu trang có ba nút' + at);
      if (width >= 820)
        assert.equal(
          new Set(acts).size,
          1,
          'ba nút đầu trang một hàng từ 820 px' + at,
        );

      // B. Tâm pháp: ba nhóm có tiêu đề, xếp theo chiều rộng.
      const g = await page.evaluate(() =>
        [...document.querySelectorAll('.gr-how-group')].map((e) => {
          const r = e.getBoundingClientRect();
          return {
            t: e.querySelector('h3').textContent.trim(),
            l: Math.round(r.left),
            tp: Math.round(r.top),
          };
        }),
      );
      assert.deepEqual(
        g.map((x) => x.t),
        ['Vận công', 'Bảo vật', 'Cảnh giới và cấp'],
        'ba nhóm Tâm pháp theo thứ tự' + at,
      );
      if (width < 820) {
        assert.equal(
          new Set(g.map((x) => x.l)).size,
          1,
          'dưới 820 px các nhóm xếp một cột' + at,
        );
      } else if (width < 1180) {
        assert.ok(
          g[1].l > g[0].l + 100 && Math.abs(g[1].tp - g[0].tp) < 2,
          'từ 820 px hai cột: nhóm thứ hai cạnh nhóm thứ nhất' + at,
        );
        assert.equal(
          g[2].l,
          g[0].l,
          'nhóm thứ ba xuống hàng dưới, cùng cột với nhóm thứ nhất' + at,
        );
      } else {
        assert.equal(
          new Set(g.map((x) => x.tp)).size,
          1,
          'từ 1180 px ba cột: các nhóm cùng một hàng' + at,
        );
        assert.ok(
          g[0].l < g[1].l && g[1].l < g[2].l,
          'ba cột từ trái sang phải' + at,
        );
      }

      // C. Khối “Từ cấp 91 trở lên”: đóng sẵn, nút đủ vùng chạm; mở ra thấy đủ chữ.
      const more = page.locator('details.gr-how-more');
      assert.equal(await more.count(), 1, 'có khối Từ cấp 91 trở lên' + at);
      assert.equal(
        await more.evaluate((d) => d.open),
        false,
        'khối đóng sẵn' + at,
      );
      assert.equal(
        await more.locator('summary').textContent(),
        'Từ cấp 91 trở lên',
        'nhãn khối gấp' + at,
      );
      assert.ok(
        (await more.locator('summary').boundingBox()).height >= 44,
        'nút mở khối đủ vùng chạm' + at,
      );
      assert.equal(
        await page.locator('.gr-how-more li').first().isVisible(),
        false,
        'khi đóng thì chưa hiện chữ' + at,
      );
      await page.click('details.gr-how-more>summary');
      const opened = await more.innerText();
      assert.match(
        opened,
        /Từ cấp 91, mỗi cấp tốn gấp đôi cấp trước/,
        'mở ra có thang gấp đôi' + at,
      );
      assert.match(opened, /Thần Vương/, 'mở ra có Thần Vương' + at);

      assert.equal(await noOverflow(page), true, 'không tràn ngang' + at);
      await context.close();
    }
  }
  console.log('tu-vi-layout-browser ok');
} finally {
  await h.close();
}
