import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const output = new URL("../out/", import.meta.url);
const home = await readFile(new URL("index.html", output), "utf8");
const slugs = ["chorusgo", "ora-coffee", "choir"];
const phonePattern =
  /(?<![0-9A-Za-z_.])(?:\+?86[\s-]?)?1[3-9]\d(?:([-\s])\d{4}\1\d{4}|\d{8})(?![0-9A-Za-z_])/;

test("home retains its animated section rhythm and links to three exported case studies", async () => {
  assert.ok(home.indexOf('id="about"') < home.indexOf('id="work"'));
  assert.ok(home.includes('class="hero-wordmark"'));
  for (const letter of ['L', 'Y', 'P']) assert.ok(home.includes(`data-letter="${letter}"`));
  assert.ok(home.includes('class="nav-magnetic"'));
  assert.ok(home.includes('class="custom-cursor"'));
  assert.ok(home.includes('data-split="true"') || home.includes('data-split=""'));
  assert.ok(home.includes('/script.js'));
  for (const slug of slugs) {
    assert.ok(home.includes(`href="/work/${slug}/"`));
    const html = await readFile(new URL(`work/${slug}/index.html`, output), "utf8");
    assert.equal((html.match(/class="narrative-section"/g) ?? []).length, { chorusgo: 4, "ora-coffee": 6, choir: 2 }[slug]);
    assert.doesNotMatch(html, /STAR|star-section|star-label|案例目录|业务背景|项目目标|工作目标|承担任务|阶段成果|经历收获/);
    assert.ok(html.includes('href="/#work"'));
    assert.ok(html.includes('class="next-project wrap"'));
    assert.ok(html.includes('aria-haspopup="dialog"'));
  }
});

test("uses three original photos in the reference-style About collage", async () => {
  const start = home.indexOf('id="about"');
  const about = home.slice(start, home.indexOf("</section>", start));
  assert.equal((about.match(/<figure[^>]*aria-label="个人影像：/g) ?? []).length, 3);
  assert.ok(about.includes('id="photos"'));
  assert.doesNotMatch(about, /about-frame-stack|about-photo-rail|FOUR MOMENTS/);
  for (const name of ["stage-memory.jpg", "travel-macau.jpg", "nature-waterfall.jpg"]) {
    await access(new URL(name, output));
    assert.ok(about.includes(`src="/${name}"`));
  }
  assert.match(about, /loading="lazy"/);
  assert.match(about, /decoding="async"/);
});

test("contact uses the supplied QR image and leaves email unchanged", async () => {
  assert.ok(home.includes('src="/wechat-qr.jpg"'));
  assert.ok(home.includes('href="mailto:l1634123654@163.com"'));
  assert.ok(home.includes('aria-labelledby="wechat-title"'));
  assert.ok(home.includes('download="李忆沛-微信二维码.jpg"'));
  assert.doesNotMatch(home, /wechat-canvas|点击复制|微信号已复制/);
  assert.deepEqual(await readFile(new URL("wechat-qr.jpg", output)), await readFile(new URL("../public/wechat-qr.jpg", import.meta.url)));
});

test("exported pages contain no phone display, legacy copy code, or resume.pdf artifact", async () => {
  const files = await readdir(output, { recursive: true });
  assert.equal(
    files.some((name) => /(?:^|[\\/])resume\.pdf$/i.test(name)),
    false,
    "exported output must not include resume.pdf",
  );
  for (const file of files.filter((name) => /\.(html|js|txt|map)$/.test(name))) {
    const text = await readFile(new URL(file, output), "utf8");
    assert.doesNotMatch(text, /wechatParts|resolveWechat|wechat-canvas|copy-wechat/, file);
    assert.doesNotMatch(text, phonePattern, `phone-like text in ${file}`);
  }
});

test("work directory separates four subjects and never reuses About portraits", () => {
  const start = home.indexOf('id="work"');
  const directory = home.slice(start, home.indexOf('</section>', start));
  assert.equal((directory.match(/class="work-index-link /g) ?? []).length, 4);
  assert.equal((directory.match(/class="work-cover /g) ?? []).length, 4);
  assert.doesNotMatch(directory, /stage-memory.jpg|performance-stage.jpg|travel-macau.jpg|nature-waterfall.jpg|chorusgo-miniprogram.jpeg/);
  for (const image of ["chorusgo-ui-home.webp", "ora-store.webp", "choir-conducting.webp", "photography-gulls.webp"]) assert.ok(directory.includes(image));
  assert.match(directory, /示例数据/);
  assert.match(directory, /href="\/work\/photography\/"/);
});

test("photography and choir have distinct real-photo collections", async () => {
  const photography = await readFile(new URL("work/photography/index.html", output), "utf8");
  const choir = await readFile(new URL("work/choir/index.html", output), "utf8");
  for (const name of ["gulls", "mountains", "harbour", "street", "blossoms", "coffee"]) assert.ok(photography.includes(`photography-${name}.webp`));
  assert.doesNotMatch(photography, /src="\/media\/choir-|star-section/);
  for (const name of ["live", "hall", "ensemble", "campus", "gathering", "conducting"]) assert.ok(choir.includes(`choir-${name}.webp`));
  assert.match(photography, /<dialog/);
  assert.match(choir, /不作为个人摄影作品署名/);
  const ora = await readFile(new URL("work/ora-coffee/index.html", output), "utf8");
  assert.match(ora, /Ora Coffee · 门店实景/);
  assert.doesNotMatch(ora, /上观新闻|网络配图|图片来源/);
});

test("web image derivatives remove private metadata and preserve valid dimensions", async () => {
  const { default: sharp } = await import("sharp");
  const { fileURLToPath } = await import("node:url");
  const files = await readdir(new URL("media/", output));
  assert.equal(files.length, 18);
  for (const file of files) {
    const meta = await sharp(fileURLToPath(new URL(`media/${file}`, output))).metadata();
    assert.equal(meta.format, "webp");
    assert.ok(meta.width > 0 && meta.height > 0);
    assert.equal(meta.exif, undefined);
    assert.equal(meta.xmp, undefined);
  }
});

test("project stories use subject-specific sections and retain linked exploratory panels", async () => {
  const sections = {
    chorusgo: ["rehearsal", "practice", "roles", "in-progress"],
    "ora-coffee": ["behind-the-numbers", "reading-the-business", "review-automation", "daily-weekly-reports", "prep-time-diagnosis", "ai-precheck"],
    choir: ["singing-together", "beyond-the-stage"],
  };
  for (const slug of slugs) {
    const html = await readFile(new URL(`work/${slug}/index.html`, output), "utf8");
    for (const anchor of sections[slug]) {
      assert.ok(html.includes(`id="${anchor}"`));
    }
    if (slug === "choir") continue;
    const prefix = slug === "chorusgo" ? "practice" : "analysis";
    const count = slug === "chorusgo" ? 4 : 3;
    assert.equal((html.match(/role="tab"/g) ?? []).length, count);
    assert.equal((html.match(/role="tabpanel"/g) ?? []).length, count);
    for (let i = 0; i < count; i++) {
      assert.ok(html.includes(`aria-controls="${prefix}-panel-${i}"`));
      assert.ok(html.includes(`aria-labelledby="${prefix}-tab-${i}"`));
    }
  }
});

test("case copy is business-oriented and honest about product maturity", async () => {
  for (const slug of slugs) {
    const html = await readFile(new URL(`work/${slug}/index.html`, output), "utf8");
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    assert.doesNotMatch(main, /RC1|API|passed|release gate|ChorusPrep/);
  }
  const chorus = await readFile(new URL("work/chorusgo/index.html", output), "utf8");
  assert.match(chorus, /尚未以真实用户的长期使用数据证明效果/);
  assert.doesNotMatch(chorus, /登录界面/);
  for (const screen of ["home", "assignments", "detail", "admin"]) assert.ok(chorus.includes(`/media/chorusgo-ui-${screen}.webp`));
  assert.match(chorus, /示例数据/);
});

test("case pages surface role, toolkit, period and scope figures without resume links", async () => {
  const expected = { chorusgo: ["Coding Agent", "2026.07"], "ora-coffee": ["ClickHouse", "20+", "演示数据为虚构，不代表任何门店的实际情况"], choir: ["110", "2025.05"] };
  for (const slug of slugs) {
    const html = await readFile(new URL(`work/${slug}/index.html`, output), "utf8");
    assert.ok(html.includes('class="case-grid wrap"'));
    assert.ok(html.includes('class="case-stats"'));
    assert.doesNotMatch(html, /resume\.pdf|个人简历|简历 PDF/i);
    for (const text of expected[slug]) assert.ok(html.includes(text), `${slug}: ${text}`);
  }
  assert.doesNotMatch(home, /resume\.pdf|个人简历|简历 PDF/i);
  const ora = await readFile(new URL("work/ora-coffee/index.html", output), "utf8");
  assert.match(ora, /不含内部经营数据/);
  assert.doesNotMatch(ora, /EBITDA|回本周期|58 项|财务经营/);
});

test("Ora 05 prep-time demo reports exact mean and median in both switch states", async () => {
  const ora = await readFile(new URL("work/ora-coffee/index.html", output), "utf8");
  assert.match(ora, /aria-checked="false"/);
  assert.match(ora, /当前均值 3\.9 分钟，中位数 3\.9 分钟/);

  const demoPath = new URL("../app/work/prep-time-demo.tsx", import.meta.url);
  const source = await readFile(demoPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const mod = { exports: {} };
  const requireFromDemo = createRequire(demoPath);
  vm.runInNewContext(outputText, {
    exports: mod.exports,
    module: mod,
    require: requireFromDemo,
  });
  const { PrepTimeDemo } = mod.exports;

  const offHtml = renderToStaticMarkup(React.createElement(PrepTimeDemo));
  assert.match(offHtml, /aria-checked="false"/);
  assert.match(offHtml, /<dt>均值<\/dt><dd class=""><strong>3\.9<\/strong><span>分钟<\/span><\/dd>/);
  assert.match(offHtml, /<dt>中位数<\/dt><dd><strong>3\.9<\/strong><span>分钟<\/span><\/dd>/);
  assert.match(offHtml, /当前均值 3\.9 分钟，中位数 3\.9 分钟/);
  assert.doesNotMatch(offHtml, /prep-outlier-note|prep-mobile-tag-outlier/);

  const onHtml = renderToStaticMarkup(
    React.createElement(PrepTimeDemo, { initialIncludeDelayed: true }),
  );
  assert.match(onHtml, /aria-checked="true"/);
  assert.match(onHtml, /<dt>均值<\/dt><dd class="is-shifted"><strong>5\.6<\/strong><span>分钟<\/span><\/dd>/);
  assert.match(onHtml, /<dt>中位数<\/dt><dd><strong>4\.0<\/strong><span>分钟<\/span><\/dd>/);
  assert.match(onHtml, /当前均值 5\.6 分钟，中位数 4\.0 分钟/);
  assert.match(onHtml, /class="prep-outlier-note">2 笔延迟点击<\/text>/);
  assert.match(onHtml, /class="prep-mobile-tag prep-mobile-tag-outlier"><i><\/i>2 笔延迟点击<\/span>/);
});
