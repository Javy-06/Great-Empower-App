// Languages: Welcome-page picker, persistence, switching inside the app without losing state,
// translated journeys, fonts, layout at every width, and accessibility. Device-only build.
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, go, test } from "./fixtures";

const WELCOME: Record<string, string> = { en: "Welcome to", ms: "Selamat datang ke", zh: "欢迎来到", ta: "வருக," };
const NAME: Record<string, string> = { en: "English", ms: "Bahasa Melayu", zh: "中文", ta: "தமிழ்" };
const HTML_LANG: Record<string, string> = { en: "en-MY", ms: "ms-MY", zh: "zh-Hans-MY", ta: "ta-MY" };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("ge-splash-seen", "1"));
});

const picker = (page: Page) => page.getByRole("radiogroup", { name: /Choose your language|Pilih bahasa anda|选择您的语言|உங்கள் மொழியைத் தேர்ந்தெடுங்கள்/ });
async function choose(page: Page, lang: string) {
  await picker(page).getByRole("radio", { name: NAME[lang] }).click();
  await expect(page.locator("h1").first()).toContainText(WELCOME[lang]);
  await expect(page.locator("html")).toHaveAttribute("lang", HTML_LANG[lang]);
}
async function noSidewaysScroll(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth), "horizontal overflow").toBeLessThanOrEqual(width);
}

test("welcome page: four languages by native name, keyboard support, saved after reload", async ({ page }, info) => {
  await page.goto("/");
  const group = picker(page);
  await expect(group).toBeVisible();
  for (const l of ["en", "ms", "zh", "ta"]) await expect(group.getByRole("radio", { name: NAME[l] })).toBeVisible();
  await expect(group.getByRole("radio", { name: "English" })).toHaveAttribute("aria-checked", "true");
  // Switching sequences from the brief.
  for (const [from, to] of [["en", "ms"], ["ms", "en"], ["en", "zh"], ["zh", "en"], ["en", "ta"], ["ta", "en"], ["zh", "ms"], ["ms", "zh"]] as const) {
    await choose(page, from);
    await choose(page, to);
  }
  // Keyboard: arrows move and choose; only the selected option is in the tab order.
  await group.getByRole("radio", { name: "中文" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: "தமிழ்" })).toHaveAttribute("aria-checked", "true");
  await expect(group.getByRole("radio", { name: "தமிழ்" })).toBeFocused();
  await expect(page.locator("h1").first()).toContainText(WELCOME.ta);
  // Saved: a reload keeps Tamil.
  await page.reload();
  await expect(page.locator("h1").first()).toContainText(WELCOME.ta);
  await expect(picker(page).getByRole("radio", { name: "தமிழ்" })).toHaveAttribute("aria-checked", "true");
  await noSidewaysScroll(page, info.project.use.viewport!.width);
});

for (const lang of ["ms", "zh", "ta"] as const) {
  test(`journeys in ${NAME[lang]}: nav, Protect, check, Get cover, apply, adviser, Simulate, Rewards`, async ({ page }, info) => {
    test.skip(!["mobile-390", "desktop-1280"].includes(info.project.name), "journeys run at 390 and 1280");
    const width = info.project.use.viewport!.width;
    await page.goto("/");
    await choose(page, lang);
    // Open the demo account through the translated welcome page.
    await page.getByRole("button", { name: lang === "ms" ? /Akaun Demo/ : lang === "zh" ? /演示账户/ : /மாதிரிக் கணக்கு/ }).last().click();
    await expect(page.locator("main")).toBeVisible();
    const nav = page.getByRole("navigation", { name: lang === "ms" ? "Navigasi utama" : lang === "zh" ? "主导航" : "முதன்மை வழிசெலுத்தல்" }).filter({ visible: true });
    const expectNav = { ms: ["Utama", "Belajar", "Simulasi", "Lindungi", "Panduan"], zh: ["首页", "学习", "模拟", "保障", "指南"], ta: ["முகப்பு", "கற்க", "உருவகம்", "பாதுகாப்பு", "வழிகாட்டி"] }[lang];
    for (const label of expectNav) await expect(nav.getByRole("button", { name: label, exact: true })).toBeVisible();

    const visits: Array<[string, string, string]> = [
      ["app/protect", { ms: "Jurang anda", zh: "您的保障缺口", ta: "உங்கள் இடைவெளிகள்" }[lang], "Your gaps"],
      ["app/protect/check", { ms: "Simpan dan lihat keputusan saya", zh: "保存并查看结果", ta: "சேமித்து என் முடிவுகளைப் பார்" }[lang], "Save and see my results"],
      ["app/protect/get-cover", { ms: "Jenis perlindungan yang mana?", zh: "哪一种保障？", ta: "எந்த வகைப் பாதுகாப்பு?" }[lang], "Which kind of cover?"],
      ["app/protect/apply/medical/details", { ms: "Butiran anda", zh: "您的资料", ta: "உங்கள் விவரங்கள்" }[lang], "As they appear on your MyKad"],
      ["app/protect/adviser", { ms: "Cara ia berfungsi", zh: "如何运作", ta: "இது எப்படிச் செயல்படுகிறது" }[lang], "How it works"],
      ["app/simulate", { ms: "Pilih senario", zh: "选择情景", ta: "ஒரு சூழ்நிலையைத் தேர்ந்தெடுங்கள்" }[lang], "Pick a scenario"],
      ["app/rewards", { ms: "Mata anda", zh: "您的积分", ta: "உங்கள் புள்ளிகள்" }[lang], "Your points"],
      ["app/learn", { ms: "Pelajaran video", zh: "视频课程", ta: "காணொளிப் பாடங்கள்" }[lang], "Video lessons"],
      ["app/learn/protection/medical", { ms: "Mungkin membantu dengan", zh: "可能有助于", ta: "இவற்றுக்கு உதவக்கூடும்" }[lang], "May help with"],
    ];
    for (const [hash, translated, english] of visits) {
      await go(page, hash);
      await expect(page.locator("main"), `${hash} in ${lang}`).toContainText(translated);
      await expect(page.locator("main"), `${hash} still in English`).not.toContainText(english);
      await noSidewaysScroll(page, width);
    }
  });
}

test("switching language keeps the page, the form and the data", async ({ signedIn: page }) => {
  await go(page, "app/protect/adviser/details");
  await page.getByLabel("Full name").fill("Nur Aina");
  await page.getByLabel("Date of birth").fill("2001-02-03");
  // Change language from the account sheet (any time, anywhere).
  await page.getByRole("button", { name: /^Account:/ }).filter({ visible: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radiogroup", { name: "Language" }).getByRole("radio", { name: "Bahasa Melayu" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ms-MY");
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => location.hash)).toBe("#app/protect/adviser/details");
  await expect(page.getByLabel("Nama penuh")).toHaveValue("Nur Aina");
  await expect(page.getByLabel("Tarikh lahir")).toHaveValue("2001-02-03");
  // Validation in Malay.
  await page.getByLabel("Nama penuh").fill("");
  await page.getByRole("button", { name: "Continue" }).or(page.getByRole("button", { name: "Teruskan" })).first().click();
  await expect(page.getByRole("alert")).toContainText("Masukkan nama penuh orang yang akan dilindungi.");
  // The demo account's points and progress are untouched by the switch.
  await go(page, "app/rewards");
  await expect(page.locator("main")).toContainText("2,450");
  // Learn's video edition follows the same setting (one language, not two).
  await go(page, "app/learn/video/what-is-insurance");
  await expect(page.locator("video source")).toHaveAttribute("src", /foundation-ms\.mp4$/);
});

test("Chinese and Tamil render with proper fonts; no clipped navigation at any width", async ({ page }, info) => {
  const width = info.project.use.viewport!.width;
  for (const lang of ["zh", "ta"] as const) {
    await page.goto("/");
    await choose(page, lang);
    await page.evaluate(() => document.fonts.ready);
    const fontOk = await page.evaluate(async (l) => {
      const family = l === "ta" ? "Noto Sans Tamil" : "Noto Sans SC";
      const sample = l === "ta" ? "தமிழ்" : "中文";
      await document.fonts.load(`16px "${family}"`, sample);
      return document.fonts.check(`16px "${family}"`, sample);
    }, lang);
    expect(fontOk, `${lang} font loaded`).toBe(true);
    await noSidewaysScroll(page, width);
    // Every choice on the Welcome page shows its full text.
    for (const el of await page.locator("main button, main a").filter({ visible: true }).all()) {
      const clipped = await el.evaluate((e) => e.scrollWidth > e.clientWidth + 1);
      expect(clipped, await el.innerText()).toBe(false);
    }
    await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze().then((r) =>
      expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id), `axe ${lang}`).toEqual([]),
    );
  }
});

test("bottom navigation labels fit in every language on phones", async ({ page }, info) => {
  test.skip(!["mobile-375", "mobile-390"].includes(info.project.name), "phone tab bar");
  for (const lang of ["ms", "zh", "ta"] as const) {
    await page.goto("/");
    await choose(page, lang);
    await page.evaluate((l) => localStorage.setItem("ge-language-v1", l), lang);
    await page.getByRole("button", { name: lang === "ms" ? /Akaun Demo/ : lang === "zh" ? /演示账户/ : /மாதிரிக் கணக்கு/ }).last().click();
    const labels = page.locator("nav").last().locator("button span:last-child");
    await expect(labels.first()).toBeVisible();
    for (const s of await labels.all()) {
      const fits = await s.evaluate((e) => e.scrollWidth <= (e.parentElement?.clientWidth ?? 0) + 1);
      expect(fits, `${lang}: ${await s.innerText()}`).toBe(true);
    }
    await page.evaluate(() => localStorage.clear());
  }
});

test("the presentation's phone stays in English (matches the deck and the Auto Demo)", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-1280", "desktop presentation");
  await page.goto("/");
  await choose(page, "zh");
  await page.goto("/?demo=present&topic=gap");
  const phone = page.frameLocator("iframe");
  await expect(phone.locator("html")).toHaveAttribute("lang", "en-MY");
  await expect(phone.locator("main")).toContainText("Your finding");
  // The saved device language is untouched.
  expect(await page.evaluate(() => localStorage.getItem("ge-language-v1"))).toBe("zh");
});
