import test from "node:test";
import assert from "node:assert/strict";
import { parseHTML } from "linkedom";
import { initRareStamp } from "../public/rare-stamp.js";
import {
  BOUQUET_GIFT_SEEN_KEY,
  BOUQUET_STAMP_MESSAGE,
  BOUQUET_UNLOCK_KEY,
  isBouquetStampUnlocked,
  visibleStampStyles,
} from "../public/stamp-catalog.js";

test("the bouquet message and rare stamp are presented once and stay unlocked", (t) => {
  const { document, window } = parseHTML('<html><body><div id="app"></div></body></html>');
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
  for (const [key, value] of Object.entries({ document, window, localStorage: storage })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  window.matchMedia = () => ({ matches: true });
  const create = document.createElement.bind(document);
  document.createElement = (tag) => {
    const element = create(tag);
    if (tag === "dialog") {
      element.open = false;
      element.showModal = () => { element.open = true; };
      element.close = () => { element.open = false; };
    }
    return element;
  };

  let unlockCalls = 0;
  const controller = initRareStamp({ getPosts: () => [], onUnlock: () => unlockCalls++ });
  assert.equal(controller.presentBouquetGift(), true);

  const dialog = document.querySelector(".bouquet-gift-dialog");
  assert.ok(dialog);
  assert.equal(dialog.open, true);
  assert.equal(dialog.querySelector(".rare-message").getAttribute("aria-label"), BOUQUET_STAMP_MESSAGE);
  assert.equal(dialog.querySelector(".rare-message").textContent.trim(), BOUQUET_STAMP_MESSAGE);
  const dialogMarkup = dialog.querySelector(".rare-dialog-inner").innerHTML;
  assert.ok(dialogMarkup.indexOf('class="rare-message"') < dialogMarkup.indexOf('class="rare-stamp-wrap"'));
  assert.match(dialog.querySelector(".rare-stamp-wrap img").getAttribute("alt"), /bouquet.*rare/i);
  assert.match(dialog.querySelector(".rare-stamp-wrap img").getAttribute("src"), /^data:image\/svg\+xml/);
  assert.equal(storage.getItem(BOUQUET_GIFT_SEEN_KEY), "1");
  assert.equal(storage.getItem(BOUQUET_UNLOCK_KEY), "1");
  assert.equal(isBouquetStampUnlocked(storage), true);
  assert.equal(visibleStampStyles(storage).length, 271);
  assert.equal(unlockCalls, 1);

  dialog.close();
  assert.equal(controller.presentBouquetGift(), false);
  const reloadedController = initRareStamp({ getPosts: () => [], onUnlock: () => unlockCalls++ });
  assert.equal(reloadedController.presentBouquetGift(), false);
  assert.equal(unlockCalls, 1);
});
