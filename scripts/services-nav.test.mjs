import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source = await readFile(new URL('../assets/js/services-nav.js', import.meta.url), 'utf8');

function setup(native = true) {
  function target(extra = {}) {
    return { events: {}, dataset: {}, style: {}, attributes: {},
      addEventListener(type, fn) { this.events[type] = fn; },
      setAttribute(key, value) { this.attributes[key] = value; },
      ...extra };
  }
  const toggle = target({ hidden: true });
  const menu = target({
    open: false,
    matches() { return this.open; },
    getBoundingClientRect() { return { width: 288, height: 180 }; },
  });
  if (native) {
    menu.showPopover = () => { menu.open = true; menu.events.toggle?.(); };
    menu.hidePopover = () => { menu.open = false; menu.events.toggle?.(); };
  }
  const group = target({
    querySelector(selector) { return selector === '.services-toggle' ? toggle : menu; },
    contains(node) { return [group, menu, toggle].includes(node); },
    getBoundingClientRect() { return { left: 250, top: 20, bottom: 66 }; },
  });
  const document = target({ activeElement: null, querySelector() { return group; } });
  toggle.focus = () => { document.activeElement = toggle; };
  const window = target({ innerWidth: 390, innerHeight: 844 });
  vm.runInNewContext(source, { document, window, matchMedia: () => ({ matches: true }) });
  return { group, menu, toggle, document, window };
}

test('mouse hover previews services, pointer exit closes it, and touch waits for a tap', () => {
  const view = setup();
  view.group.events.pointerenter({ pointerType: 'touch' });
  assert.equal(view.menu.open, false);
  view.group.events.pointerenter({ pointerType: 'mouse' });
  assert.equal(view.toggle.attributes['aria-expanded'], 'true');
  assert.equal(view.menu.open, true);
  assert.equal(view.menu.style.left, '94px', 'dropdown is clamped inside a narrow viewport');
  view.group.events.pointerleave();
  assert.equal(view.menu.open, false);
});

test('clicking a hover preview pins it until focus leaves or native light-dismiss closes it', () => {
  const view = setup();
  view.group.events.pointerenter({ pointerType: 'mouse' });
  let prevented = false;
  view.toggle.events.click({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true, 'pinning prevents the native click from toggling the preview closed');
  view.group.events.pointerleave();
  assert.equal(view.menu.open, true);
  view.group.events.focusout({ relatedTarget: {} });
  assert.equal(view.menu.open, false);
  view.menu.showPopover();
  view.menu.hidePopover();
  assert.equal(view.toggle.attributes['aria-expanded'], 'false');
});

test('browsers without Popover retain tap, Escape, and outside-click dismissal', () => {
  const view = setup(false);
  view.toggle.events.click({});
  assert.equal(view.menu.dataset.open, 'true');
  view.group.events.keydown({ key: 'Escape' });
  assert.equal(view.menu.dataset.open, 'false');
  assert.equal(view.document.activeElement, view.toggle);
  view.toggle.events.click({});
  view.document.events.click({ target: {} });
  assert.equal(view.menu.dataset.open, 'false');
  assert.equal(view.toggle.hidden, false);
});
