import { readFileSync } from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
import { indexedDB } from "fake-indexeddb";
import { JSDOM, VirtualConsole } from "jsdom";
import { describe, expect, it, vi } from "vitest";

const backgroundSource = readFileSync(new URL("../extension/background.js", import.meta.url), "utf8");
const contentSource = readFileSync(new URL("../extension/content.js", import.meta.url), "utf8");

function createBackground(initial = {}) {
  const listeners = [];
  const data = { ...initial };
  const local = {
    get: vi.fn(async (keys) => Object.fromEntries([keys].flat().filter((key) => key in data).map((key) => [key, data[key]]))),
    set: vi.fn(async (values) => Object.assign(data, values)),
    remove: vi.fn(async (keys) => [keys].flat().forEach((key) => delete data[key])),
  };
  vm.runInNewContext(backgroundSource, {
    chrome: {
      runtime: {
        getURL: (path) => `chrome-extension://test/${path}`,
        onMessage: { addListener: (listener) => listeners.push(listener) },
        onStartup: { addListener: vi.fn() },
      },
      storage: { local },
    },
    URL, Date, console, fetch: vi.fn(), crypto: webcrypto, indexedDB,
    TextEncoder, TextDecoder, btoa, atob, Uint8Array,
  });
  const send = (request, sender) => new Promise((resolve) => {
    let handled = false;
    for (const listener of listeners) {
      const keepOpen = listener(request, sender, (response) => { handled = true; resolve(response); });
      if (keepOpen === true || handled) return;
    }
    resolve(undefined);
  });
  return { data, send };
}

const popup = { url: "chrome-extension://test/popup-dist/index.html" };
const loginPage = { url: "https://login.microsoftonline.com/common/login", tab: { id: 1, url: "https://login.microsoftonline.com/" } };
const otherPage = { url: "https://evil.example/", tab: { id: 2, url: "https://evil.example/" } };

describe("password vault", () => {
  it("stores the password encrypted and returns it only to the popup and login pages", async () => {
    const { data, send } = createBackground();
    await expect(send({ type: "SET_LOGIN_PASSWORD", password: "geheim123" }, popup)).resolves.toMatchObject({ success: true });

    expect(data.eduartePassword).toBeUndefined();
    expect(JSON.stringify(data)).not.toContain("geheim123");
    expect(data.eduartePasswordEncrypted).toMatchObject({ iv: expect.any(String), data: expect.any(String) });

    await expect(send({ type: "GET_LOGIN_PASSWORD" }, popup)).resolves.toEqual({ success: true, password: "geheim123" });
    await expect(send({ type: "GET_LOGIN_PASSWORD" }, loginPage)).resolves.toEqual({ success: true, password: "geheim123" });
    await expect(send({ type: "GET_LOGIN_PASSWORD" }, otherPage)).resolves.toEqual({ success: false });
  });

  it("refuses password changes from web pages", async () => {
    const { data, send } = createBackground();
    await expect(send({ type: "SET_LOGIN_PASSWORD", password: "x" }, loginPage)).resolves.toMatchObject({ success: false });
    expect(data.eduartePasswordEncrypted).toBeUndefined();
  });

  it("encrypts a readable password from an older version", async () => {
    const { data, send } = createBackground({ eduartePassword: "oud-wachtwoord" });
    await expect(send({ type: "GET_LOGIN_PASSWORD" }, popup)).resolves.toEqual({ success: true, password: "oud-wachtwoord" });
    expect(data.eduartePassword).toBeUndefined();
    expect(data.eduartePasswordEncrypted).toBeDefined();
  });

  it("removes the password when it is cleared", async () => {
    const { data, send } = createBackground();
    await send({ type: "SET_LOGIN_PASSWORD", password: "abc" }, popup);
    await send({ type: "SET_LOGIN_PASSWORD", password: "" }, popup);
    expect(data.eduartePasswordEncrypted).toBeUndefined();
  });
});

describe("auto login content script", () => {
  it("fills the password it gets from the background script", () => {
    const dom = new JSDOM(`<!doctype html><form><input id="i0118" name="passwd" type="password" style="position:fixed"></form>`, {
      runScripts: "outside-only",
      url: "https://login.microsoftonline.com/common/login",
      virtualConsole: new VirtualConsole(),
    });
    const { window } = dom;
    window.chrome = {
      runtime: {
        lastError: null,
        sendMessage: vi.fn((message, callback) => callback({ success: true, password: "geheim123" })),
      },
      storage: {
        local: {
          get: (_keys, callback) => callback({ eduarteEnabled: true, eduarteUsername: "ada@school.nl" }),
          remove: vi.fn(),
          set: vi.fn(),
        },
      },
    };
    window.eval(contentSource);

    expect(window.chrome.runtime.sendMessage).toHaveBeenCalledWith({ type: "GET_LOGIN_PASSWORD" }, expect.any(Function));
    expect(window.document.getElementById("i0118").value).toBe("geheim123");
    window.close();
  });
});
