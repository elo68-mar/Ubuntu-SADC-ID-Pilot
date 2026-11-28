const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m => m[1]).join('\n');

function makeElement(id, value = '') {
  let text = '';
  return {
    id, value, hidden: false, selectedIndex: 0, className: '', listeners: {}, children: [],
    addEventListener(type, fn) { this.listeners[type] = fn; },
    click() { assert.equal(typeof this.listeners.click, 'function', `${id} click handler exists`); this.listeners.click(); },
    replaceChildren(...children) { this.children = []; text = ''; if (children.length) this.append(...children); },
    append(...children) { this.children.push(...children); },
    set textContent(v) { text = String(v); this.children = []; },
    get textContent() { return text + this.children.map(child => child.textContent || '').join(''); }
  };
}

function makeHarness() {
  const countries = [...html.matchAll(/<select id="(?:iss|dest)">([\s\S]*?)<\/select>/g)][0][1]
    .match(/<option>([^<]+)<\/option>/g).map(option => option.replace(/<\/?option>/g, ''));
  const els = Object.fromEntries(['iss', 'dest', 'create', 'result', 'check', 'verify', 'checkResult', 'clear']
    .map(id => [id, makeElement(id)]));
  els.iss.value = countries[0];
  els.dest.value = countries[0];
  Object.defineProperty(els.dest, 'selectedIndex', {
    get() { return countries.indexOf(this.value); },
    set(index) { this.value = countries[index]; }
  });
  const document = {
    getElementById(id) { assert.ok(els[id], `unexpected element ${id}`); return els[id]; },
    createElement() { return makeElement('created'); }
  };
  let randomByte = 0;
  const crypto = { getRandomValues(bytes) { for (let i = 0; i < bytes.length; i++) bytes[i] = randomByte++ & 255; return bytes; } };
  vm.runInNewContext(script, { document, crypto, Uint8Array, Object });
  return { countries, els };
}

test('creates a fictional code and recognizes it in the same page session', () => {
  const { els } = makeHarness();
  els.iss.value = 'Angola';
  els.dest.value = 'Botswana';
  els.create.click();
  assert.equal(els.result.hidden, false);
  assert.match(els.result.textContent, /FICTIONAL CARD \| TRAINING ONLY/);
  assert.match(els.check.value, /^UBU-DEMO-[0-9A-F]{16}$/);
  els.verify.click();
  assert.match(els.checkResult.textContent, /Training record found in this tab: Angola → Botswana\. SIMULATION ONLY/);
});

test('rejects same-country pairs without creating a training code', () => {
  const { els } = makeHarness();
  els.iss.value = 'Angola';
  els.dest.value = 'Angola';
  els.create.click();
  assert.match(els.result.textContent, /Choose two different countries/);
  assert.equal(els.check.value, '');
  els.verify.click();
  assert.match(els.checkResult.textContent, /No matching training record/);
});

test('rejects an invalid or unknown code', () => {
  const { els } = makeHarness();
  els.check.value = 'not-a-real-code';
  els.verify.click();
  assert.match(els.checkResult.textContent, /No matching training record/);
  assert.match(els.checkResult.textContent, /not an identity or border decision/);
});

test('clear removes generated records and clears the input', () => {
  const { els } = makeHarness();
  els.iss.value = 'Angola';
  els.dest.value = 'Botswana';
  els.create.click();
  const generatedCode = els.check.value;
  assert.ok(generatedCode);
  els.clear.click();
  assert.equal(els.result.hidden, true);
  assert.equal(els.check.value, '');
  assert.match(els.checkResult.textContent, /Training records cleared/);
  els.check.value = generatedCode;
  els.verify.click();
  assert.match(els.checkResult.textContent, /No matching training record/);
});

test('offers exactly 16 unique country options in each selector', () => {
  const optionLists = [...html.matchAll(/<select id="(?:iss|dest)">([\s\S]*?)<\/select>/g)]
    .map(match => [...match[1].matchAll(/<option>([^<]+)<\/option>/g)].map(option => option[1]));
  assert.equal(optionLists.length, 2);
  for (const countries of optionLists) {
    assert.equal(countries.length, 16);
    assert.equal(new Set(countries).size, 16);
  }
  assert.deepEqual(optionLists[0], optionLists[1]);
});

test('public copy and page code avoid identity claims, personal data, and network transmission', () => {
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const pageText = html.replace(/<script>[\s\S]*?<\/script>/gi, '');
  const all = `${html}\n${readme}`;
  for (const phrase of ['DEMONSTRATION ONLY', 'not been approved by SADC or any government', 'Do not enter real identity numbers', 'No information is sent anywhere']) {
    assert.ok(html.includes(phrase), `page contains safety statement: ${phrase}`);
  }
  assert.match(readme, /does not authenticate people or verify real identity/i);
  assert.match(readme, /no network submission or backend/i);
  assert.doesNotMatch(script, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|document\.cookie/i);
  assert.doesNotMatch(all, /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  assert.ok(pageText.length > 0);
});
