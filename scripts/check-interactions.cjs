const assert = require("node:assert/strict");
const { chromium } = require("playwright");

// Run against a local production build using an isolated browser context.
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(
      new URL("/?sample=1",process.env.INTERACTION_TEST_URL || "http://localhost:3001").href,
    );
    await page
      .locator(".welcome-screen")
      .waitFor({ state: "hidden", timeout: 12000 });
    const main = page.locator("main");
    await page.waitForFunction(
      () => document.querySelector("main")?.inert === false,
    );

    const session = await page.context().newCDPSession(page);
    const tap = (name) =>
      page.getByRole("button", { name, exact: true }).first().tap();
    const settle = () => page.waitForTimeout(510);
    async function drag(x, y, dx, dy, cancel = false, midpoint) {
      const send = (type, t) =>
        session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints:
            t == null ? [] : [{ x: x + t * dx, y: y + t * dy, id: 1 }],
        });
      await send("touchStart", 0);
      for (let i = 1; i <= 9; i++) {
        await send("touchMove", i / 9);
        if (i === 5 && midpoint) await midpoint();
        await page.waitForTimeout(22);
      }
      await send(cancel ? "touchCancel" : "touchEnd");
      await settle();
    }
    const current = () =>
      page
        .locator('.page-track>[aria-hidden="false"]')
        .getAttribute("data-page");
    await settle();
    await drag(305, 240, -223, 4, true, async () =>
      assert.ok((await page.locator("[data-page]").count()) > 1),
    );
    assert.equal(await current(), "RON");
    for (const [delta, expected] of [
      [-210, "all"],
      [-210, "savings"],
      [-210, "joint"],
      [210, "savings"],
      [210, "all"],
      [210, "RON"],
      [210, "EUR"],
      [-210, "RON"],
    ]) {
      await drag(delta < 0 ? 300 : 70, 238, delta, 5);
      assert.equal(await current(), expected);
    }
    console.log("PASS account drag, adjacent pages, cancellation and settling");
    const dock = page.locator("nav.reference-dock");
    const home = page.locator(".reference-home");
    const initial = await dock.boundingBox();
    await drag(195, 330, 4, -168);
    await settle();
    const collapsed = await dock.boundingBox();
    assert.ok(
      collapsed.width < initial.width * 0.85 &&
        collapsed.height < initial.height,
    );
    const y = await home.evaluate((n) => n.scrollTop);
    await tap("Invest");
    await settle();
    await tap("Home");
    await settle();
    assert.equal(await home.evaluate((n) => n.scrollTop), y);
    await page.mouse.move(170, 350);
    await page.mouse.wheel(0, -4000);
    await settle();
    assert.equal(await dock.getAttribute("data-compact"), "false");
    assert.ok(Math.abs((await dock.boundingBox()).width - initial.width) < 1);
    console.log(
      "PASS touch scroll, dock contraction and restoration, tab position",
    );
    // Actual wheel input must scroll the screen after the welcome lock clears.
    await page.mouse.move(195, 520);
    await page.mouse.wheel(0, 550);
    await page.waitForFunction(
      () => document.querySelector(".reference-home").scrollTop > 100,
    );
    await page.mouse.wheel(0, -1500);
    await page.waitForFunction(
      () => document.querySelector(".reference-home").scrollTop === 0,
    );

    // A modal should lock the background, then release it on every dismissal.
    for (let i = 0; i < 2; i++) {
      await page
        .getByRole("button", { name: "Add money", exact: true })
        .click();
      await page
        .getByRole("dialog", { name: "Add money", exact: true })
        .waitFor();
      assert.equal(await main.evaluate((node) => node.inert), true);
      await page
        .getByRole("button", { name: "Close add money", exact: true })
        .click();
      await page
        .getByRole("dialog", { name: "Add money", exact: true })
        .waitFor({ state: "hidden" });
      await page.waitForFunction(
        () => document.querySelector("main").inert === false,
      );
    }

    const navigation = page.getByRole("navigation", {
      name: "Main navigation",
    });
    const tabs = await navigation.getByRole("button").all();
    for (const tab of tabs.slice(1)) {
      await tab.click();
      const visibleScenes = await page.evaluate(() =>
        [...document.querySelectorAll("[data-tab-scene]")]
          .filter((node) => getComputedStyle(node).visibility === "visible")
          .map((node) => [node.dataset.active, getComputedStyle(node).opacity]),
      );
      assert.deepEqual(visibleScenes, [["true", "1"]]);
      await page.waitForFunction(() => {
        const scenes = [...document.querySelectorAll("[data-tab-scene]")];
        return scenes.every(
          (node) => node.inert === (node.dataset.active !== "true"),
        );
      });
    }
    await tabs[0].click();

    const unlock = () =>
      page.waitForFunction(() => !document.querySelector("main").inert);
    await tap("Add money");
    await settle();
    const amountBox = page.locator(".reference-topup-amount");
    const closed = await amountBox.boundingBox();
    await tap("Edit amount");
    await settle();
    assert.ok((await amountBox.boundingBox()).y < closed.y - 120);
    for (const k of [
      "6",
      "1",
      "Decimal point",
      "4",
      "Delete digit",
      "5",
      "Calculate +",
      "1",
      "Calculate =",
    ])
      await tap(k);
    assert.equal(
      await amountBox.locator(".animated-amount").getAttribute("aria-label"),
      "62,5",
    );
    await page.keyboard.press("Escape");
    await settle();
    await tap("Review top-up");
    await settle();
    const card = page.getByLabel("Top-up card", { exact: true });
    assert.equal(await card.inputValue(), "card-blood");
    const stack = await page.locator(".funding-stack").boundingBox();
    await drag(200, stack.y + stack.height / 2, -118, 2, true);
    assert.equal(await card.inputValue(), "card-blood");
    await drag(200, stack.y + stack.height / 2, -118, 2);
    assert.equal(await card.inputValue(), "card-surge");
    await tap("Add demo funds");
    await unlock();
    await settle();
    assert.match(await home.innerText(), /Added via Demo card/);
    await tap("Dismiss notification");
    await settle();
    console.log(
      "PASS keypad, operators, side card, cancellation and demo top-up",
    );
    for (const [open, close] of [
      ["Move", "Back from move money"],
      ["Details", "Close account details"],
      ["Profile", "Close profile"],
      ["Accounts", "Close accounts"],
    ]) {
      await tap(open);
      await tap(close);
      await unlock();
      await settle();
    }
    const base = await main.boundingBox();
    const restingDock = await dock.boundingBox();
    await tap("Profile");
    await settle();
    assert.deepEqual(await main.boundingBox(), base);
    assert.deepEqual(await dock.boundingBox(), restingDock);
    await tap("Upgrade");
    await settle();
    await tap("Close plan");
    await page.locator(".plan-screen").waitFor({ state: "detached" });
    await page.getByRole("button", { name: "Close profile" }).waitFor();
    assert.equal(await main.evaluate((node) => node.inert), true);
    await tap("Close profile");
    await unlock();
    assert.deepEqual(await main.boundingBox(), base);
    assert.deepEqual(await dock.boundingBox(), restingDock);
    console.log("PASS stable background and dock on nested profile exits");
    await tap("Analytics");
    await page.getByLabel("Analytics account").selectOption("GBP");
    await page.getByText("No demo activity this period").waitFor();
    await page.getByLabel("Analytics account").selectOption("RON");
    const ring = await page.locator(".assets-ring").boundingBox();
    assert.ok(Math.abs(ring.width - ring.height) < 1);
    await tap("Close analytics");
    await unlock();
    await page
      .locator(".reference-home .reference-transaction")
      .filter({ hasText: "Carrefour" })
      .tap();
    await page.locator(".purchase-place").waitFor();
    await page
      .getByRole("checkbox", { name: "Include in analytics" })
      .uncheck();
    await tap("Close transaction details");
    await unlock();
    await settle();
    await tap("Wallet & Cards");
    await page.locator(".reference-wallet-row").nth(2).tap();
    await settle();
    const selectedCard = page.locator('.card-detail-art[aria-hidden="false"] [data-card-id]');
    assert.equal(await selectedCard.getAttribute("data-card-id"), "card-blood");
    const box = await selectedCard.boundingBox();
    assert.ok(Math.abs(box.x + box.width / 2 - page.viewportSize().width / 2) < 2);
    await drag(270, 252, -158, 2);
    assert.equal(
      await page
        .locator('.card-detail-art[aria-hidden="false"] [data-card-id]')
        .getAttribute("data-card-id"),
      "card-surge",
    );
    await tap("Back to wallet");
    await settle();
    await tap("Close wallet");
    await unlock();
    await settle();
    console.log(
      "PASS tools, populated and empty analytics, merchant controls and wallet",
    );
    await tap("Payments");
    await settle();
    await tap("New payment");
    const recipients = page.getByLabel("Search payment recipients");
    await recipients.fill("Robin");
    await page.locator(".reference-new-payment .reference-contact").first().tap();
    await tap("Back to payments");
    await page.locator(".reference-chat").waitFor({ state: "detached" });
    assert.equal(await recipients.inputValue(), "Robin");
    await tap("Close new payment");
    await unlock();
    for (const name of ["Robin Reed", "Bea Frost"]) {
      await page
        .locator(".reference-contact")
        .filter({ hasText: name })
        .first()
        .tap();
      await settle();
      assert.equal(
        await page.locator(".chat-composer").count(),
        Number(name !== "Robin Reed"),
      );
      assert.ok(
        await page
          .locator(".chat-payment")
          .evaluateAll(
            (nodes) =>
              nodes.length > 0 &&
              nodes.every(
                (n) =>
                  Array.from(n.children).every(
                    (child) =>
                      child.getBoundingClientRect().right <=
                      n.getBoundingClientRect().right + 1,
                  ) &&
                  n.querySelector("time").getBoundingClientRect().top >=
                    n.querySelector("strong").getBoundingClientRect().bottom -
                      1,
              ),
          ),
      );
      await tap("Back to payments");
      await unlock();
      await settle();
    }
    await tap("RevPoints");
    await settle();
    await page.locator("button.yoga-cover").tap();
    await settle();
    const feed = page.locator(".reference-points-screen");
    const pos = await feed.evaluate((n) => n.scrollTop);
    await tap("Back to rewards");
    await settle();
    assert.equal(await feed.evaluate((n) => n.scrollTop), pos);
    await tap("Home");
    await settle();
    console.log("PASS chat variants and partner feed position");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await home.waitFor();
    await unlock();
    await settle();
    assert.match(await home.innerText(), /Added via Demo card/);
    for (const [width, height] of [
      [384, 848],
      [320, 650],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      for (const tab of [
        "Credit",
        "Invest",
        "Payments",
        "Crypto",
        "RevPoints",
        "Home",
      ]) {
        await tap(tab);
        await page.waitForFunction(() =>
          document.querySelector('[data-active="true"] .reference-header'),
        );
        assert.ok(
          await page
            .locator('[data-active="true"] .reference-header')
            .evaluate(
              (n) =>
                n.parentElement.scrollWidth <= n.parentElement.clientWidth + 1,
            ),
        );
        assert.ok((await dock.boundingBox()).x >= 0);
      }
    }
    await page.setViewportSize({ width: 393, height: 852 });
    await settle();
    const settings = async (name) => {
      await tap("Profile");
      await settle();
      await tap(name);
      await settle();
    };
    await settings("Local profile");
    const file = page.getByLabel("Choose local profile");
    const upload = (data) =>
      file.setInputFiles({
        name: "demo.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
    await upload({});
    await page.locator(".device-settings [role=alert]").waitFor();
    await upload({
      format: "local-demo-v1",
      profile: "Example User",
      tag: "example",
      balance: 2456,
      contacts: [],
      icons: { portrait: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+X2NDWQAAAABJRU5ErkJggg==" },
      transactions: [
        {
          day: "2025-01-03",
          time: "13:25",
          title: "Example shop",
          cents: -77,
          category: "Shopping",
          image: "",
        },
      ],
    });
    const restart = async (action) => {
      await Promise.all([page.waitForEvent("load"), tap(action)]);
      await home.waitFor();
      await unlock();
      await settle();
    };
    await restart("Import on this device");
    assert.match(await home.innerText(), /Example shop/);
    await page.reload();
    await home.waitFor();
    await unlock();
    await settle();
    assert.match(await home.innerText(), /Example shop/);
    const avatar = await page.getByRole("button", { name: "Profile", exact: true }).boundingBox();
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{x: avatar.x + avatar.width / 2, y: avatar.y + avatar.height / 2}],
    });
    await page.waitForTimeout(1000);
    await session.send("Input.dispatchTouchEvent", {type:"touchEnd",touchPoints:[]});
    await settle();
    await tap("Close simulator controls");
    await settle();
    await settings("Local profile");
    await restart("Switch to sample profile");
    assert.doesNotMatch(await home.innerText(), /Example shop/);
    assert.match(await home.innerText(), /Added via Demo card/);
    console.log(
      "PASS import validation, persistence, editor access and sample isolation",
    );
    await session.send("WebAuthn.enable");
    await session.send("WebAuthn.addVirtualAuthenticator", {
      options: {
        protocol: "ctap2",
        transport: "internal",
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    });
    await settings("Security");
    await tap("Set up demo passkey");
    await page.getByText("Disable startup check").waitFor();
    await page.reload();
    await page.getByText("Waiting for device…").waitFor({ state: "hidden" });
    assert.equal(await page.getByText("Try passkey again").count(), 0);
    await page.locator(".welcome-screen").waitFor({ state: "hidden" });
    await unlock();
    console.log(
      "PASS opt-in startup verification using a virtual authenticator",
    );
    assert.deepEqual(errors, [], "No runtime errors during interaction cycles");
    console.log(
      "PASS reduced motion, reload persistence, rapid tabs, phone widths and runtime errors",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
