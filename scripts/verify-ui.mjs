import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const CHROME =
  process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP_URL = process.env.APP_URL ?? 'http://localhost:3000/';
const PORT = Number(process.env.CDP_PORT ?? 9333);
const ARTIFACTS = path.resolve('artifacts');
const PROFILE = path.join(tmpdir(), `pensionready-cdp-${Date.now()}`);

const failures = [];
function check(name, ok, detail = '') {
  const status = ok ? 'PASS' : 'FAIL';
  console.log(`${status} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

async function waitFor(fn, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      if (await fn()) return;
    } catch {
      /* retry */
    }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

let chrome;
async function getWsUrl() {
  await waitFor(
    async () => (await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok,
    15000,
    'Chrome DevTools endpoint',
  );
  const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = pages.find((entry) => entry.type === 'page');
  if (!page) throw new Error('No page target');
  return page.webSocketDebuggerUrl;
}

function connect(url) {
  const ws = new WebSocket(url);
  let nextId = 0;
  const pending = new Map();
  const pageErrors = [];

  ws.addEventListener('message', (event) => {
    const message = JSON.parse(typeof event.data === 'string' ? event.data : '');
    if (message.id) {
      const entry = pending.get(message.id);
      if (!entry) return;
      pending.delete(message.id);
      if (message.error) entry.reject(new Error(message.error.message));
      else entry.resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      pageErrors.push(message.params.exceptionDetails?.text ?? 'exception');
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      pageErrors.push(
        message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' '),
      );
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = (nextId += 1);
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 30000);
      pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const ready = new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  return { ws, send, ready, pageErrors, close: () => ws.close() };
}

async function main() {
  await mkdir(ARTIFACTS, { recursive: true });

  chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--mute-audio',
      `--user-data-dir=${PROFILE}`,
      `--remote-debugging-port=${PORT}`,
      '--window-size=1200,1600',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  const wsUrl = await getWsUrl();
  const cdp = connect(wsUrl);
  await cdp.ready;
  const { send, pageErrors } = cdp;

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1200,
    height: 1600,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const evaluate = async (fnSource) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression: `(${fnSource})()`,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (exceptionDetails) {
      throw new Error(
        exceptionDetails.exception?.description ?? exceptionDetails.text ?? 'evaluation failed',
      );
    }
    return result.value;
  };

  const installHelpers = () =>
    evaluate(`async () => {
      window.__e2e = {
        wait: (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms)),
        click(selector) {
          const el = document.querySelector(selector);
          if (!el) throw new Error('missing ' + selector);
          el.click();
        },
        clickText(text) {
          const el = [...document.querySelectorAll('button')].find(
            (button) => button.textContent.trim() === text,
          );
          if (!el) throw new Error('missing button ' + text);
          el.click();
        },
        async select(selector, value) {
          const el = document.querySelector(selector);
          const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
          setter.call(el, value);
          el.dispatchEvent(new Event('change', { bubbles: true }));
          await this.wait(200);
        },
        async type(value) {
          if (!document.querySelector('[data-testid=text-answer]')) {
            const toggle = [...document.querySelectorAll('button')].find((button) =>
              button.textContent.includes('Type instead') || button.textContent.includes('தட்டச்சு'),
            );
            if (toggle) toggle.click();
            await this.wait(150);
          }
          const input = document.querySelector('[data-testid=text-answer]');
          if (!input) throw new Error('no text input');
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(input, value);
          input.dispatchEvent(new Event('input', { bubbles: true }));
          await this.wait(120);
          input.closest('form').requestSubmit();
          await this.wait(300);
        },
        text: () => document.body.innerText,
        exists: (selector) => Boolean(document.querySelector(selector)),
      };
      return true;
    }`);

  const shot = async (name) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(ARTIFACTS, name), Buffer.from(data, 'base64'));
  };

  await send('Page.navigate', { url: APP_URL });
  await waitFor(
    () => evaluate(`() => document.readyState === 'complete' && Boolean(document.querySelector('#root'))`),
    20000,
    'app load',
  );
  await installHelpers();
  await sleep(500);

  // 1. Setup screen
  check('setup heading', await evaluate(`() => document.body.innerText.includes('Where are you applying from?')`));
  await shot('01-setup-en.png');

  // 2. Tamil Nadu selection and first question
  await evaluate(`async () => {
    document.querySelector('[data-testid=sound-toggle]').click();
    await window.__e2e.wait(150);
    await window.__e2e.select('#state-select', 'IN-TN');
    window.__e2e.click('[data-testid=start-button]');
    await window.__e2e.wait(500);
  }`);
  check('question 1 of 3', await evaluate(`() => document.body.innerText.includes('Question 1 of 3')`));
  check('age question visible', await evaluate(`() => document.body.innerText.includes('How old are you?')`));
  await shot('02-question-age.png');

  // 3. Answer age via text, confirm
  await evaluate(`async () => { await window.__e2e.type('62'); }`);
  check('confirmation prompt', await evaluate(`() => document.body.innerText.includes('I heard')`));
  await shot('03-confirm-age.png');

  await evaluate(`async () => {
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(300);
  }`);
  check('BPL question shown', await evaluate(`() => document.body.innerText.includes('BPL card')`));

  // 4. Answer BPL and non-worker, reach result
  await evaluate(`async () => {
    await window.__e2e.type('yes');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(300);
    await window.__e2e.type('yes');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(500);
  }`);
  check('result card shown', await evaluate(`() => Boolean(document.querySelector('[data-testid=result-card]'))`));
  check('potential match outcome', await evaluate(`() => document.body.innerText.includes('Looks like a possible match')`));
  await shot('04-result-match.png');

  // 5. Correct an answer to create a mismatch, then restore it
  await evaluate(`async () => {
    window.__e2e.click('[data-testid=edit-answers]');
    await window.__e2e.wait(300);
  }`);
  check('mismatch after non-worker = no', await evaluate(`async () => {
    const card = document.querySelector('[data-testid=result-card]');
    const row = [...card.querySelectorAll('li')].find((item) =>
      item.textContent.includes('regular paid work'),
    );
    const no = [...row.querySelectorAll('button')].find((button) => button.textContent.trim() === 'No');
    no.click();
    await window.__e2e.wait(400);
    return document.body.innerText.includes('One condition may not be met');
  }`));
  await shot('05-result-mismatch.png');
  check('restored to match', await evaluate(`async () => {
    const card = document.querySelector('[data-testid=result-card]');
    const row = [...card.querySelectorAll('li')].find((item) =>
      item.textContent.includes('regular paid work'),
    );
    const yes = [...row.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Yes');
    yes.click();
    await window.__e2e.wait(400);
    return document.body.innerText.includes('Looks like a possible match');
  }`));

  // 6. Documents and sheet
  await evaluate(`async () => {
    window.__e2e.click('[data-testid=next-documents]');
    await window.__e2e.wait(400);
  }`);
  check('document checklist shown', await evaluate(`() => document.body.innerText.includes('Documents to carry')`));
  await shot('06-documents.png');

  await evaluate(`async () => {
    for (let i = 0; i < 10; i += 1) {
      const button = document.querySelector('[data-testid=doc-have]');
      if (!button) break;
      button.click();
      await window.__e2e.wait(200);
    }
    await window.__e2e.wait(400);
  }`);
  check('preparation sheet shown', await evaluate(`() => Boolean(document.querySelector('[data-testid=preparation-sheet]'))`));
  check('sheet disclaimer', await evaluate(`() => document.body.innerText.includes('not an official eligibility decision')`));
  check('sheet sources', await evaluate(`() => document.body.innerText.includes('chennai.nic.in')`));
  check('sheet verification date', await evaluate(`() => document.body.innerText.includes('Page checked on')`));
  await shot('07-sheet-en.png');

  const pdf = await send('Page.printToPDF', {
    printBackground: true,
    preferCSSPageSize: true,
    marginTop: 0.4,
    marginBottom: 0.4,
    marginLeft: 0.4,
    marginRight: 0.4,
  });
  const pdfBytes = Buffer.from(pdf.data, 'base64');
  await writeFile(path.join(ARTIFACTS, 'preparation-sheet.pdf'), pdfBytes);
  check('print PDF generated', pdfBytes.length > 10000, `${pdfBytes.length} bytes`);

  // 7. Tamil session end to end
  await evaluate(`async () => {
    window.__e2e.click('[data-testid=new-session]');
    await window.__e2e.wait(400);
    window.__e2e.click('[data-testid=language-ta]');
    await window.__e2e.wait(250);
    await window.__e2e.select('#state-select', 'IN-TN');
    window.__e2e.click('[data-testid=start-button]');
    await window.__e2e.wait(500);
  }`);
  check('Tamil question', await evaluate(`() => document.body.innerText.includes('உங்கள் வயது என்ன')`));
  await evaluate(`async () => {
    await window.__e2e.type('62');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(250);
    await window.__e2e.type('ஆம்');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(250);
    await window.__e2e.type('ஆம்');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(500);
  }`);
  check('Tamil outcome', await evaluate(`() => document.body.innerText.includes('சாத்தியமான பொருத்தம்')`));
  await shot('08-result-ta.png');
  await evaluate(`async () => {
    window.__e2e.click('[data-testid=next-documents]');
    await window.__e2e.wait(300);
    for (let i = 0; i < 10; i += 1) {
      const button = document.querySelector('[data-testid=doc-have]');
      if (!button) break;
      button.click();
      await window.__e2e.wait(180);
    }
    await window.__e2e.wait(400);
  }`);
  check('Tamil sheet', await evaluate(`() => document.body.innerText.includes('தயாரிப்பு தாள்')`));
  await shot('09-sheet-ta.png');

  // 8. Hindi quick pass
  await evaluate(`async () => {
    window.__e2e.click('[data-testid=new-session]');
    await window.__e2e.wait(350);
    window.__e2e.click('[data-testid=language-hi]');
    await window.__e2e.wait(250);
    await window.__e2e.select('#state-select', 'IN-TN');
    window.__e2e.click('[data-testid=start-button]');
    await window.__e2e.wait(500);
  }`);
  check('Hindi question', await evaluate(`() => document.body.innerText.includes('आपकी उम्र कितनी है')`));
  await evaluate(`async () => {
    await window.__e2e.type('62');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(250);
    await window.__e2e.type('हाँ');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(250);
    await window.__e2e.type('हाँ');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(450);
  }`);
  check('Hindi outcome', await evaluate(`() => document.body.innerText.includes('संभावित मेल लगता है')`));
  await shot('10-result-hi.png');

  // 9. Uncovered state -> central fallback only
  await evaluate(`async () => {
    window.__e2e.clickText('फिर शुरू करें');
    await window.__e2e.wait(350);
    window.__e2e.click('[data-testid=language-en]');
    await window.__e2e.wait(250);
    await window.__e2e.select('#state-select', 'IN-BR');
  }`);
  check('uncovered-state caveat', await evaluate(`() => document.body.innerText.includes('does not have a verified profile')`));
  await shot('11-setup-central-caveat.png');
  await evaluate(`async () => {
    window.__e2e.click('[data-testid=start-button]');
    await window.__e2e.wait(450);
  }`);
  check('central profile has 2 questions', await evaluate(`() => document.body.innerText.includes('Question 1 of 2')`));
  await evaluate(`async () => {
    await window.__e2e.type('64');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(250);
    await window.__e2e.type('yes');
    window.__e2e.click('[data-testid=confirm-yes]');
    await window.__e2e.wait(450);
    window.__e2e.click('[data-testid=next-documents]');
    await window.__e2e.wait(400);
  }`);
  check('central sheet without documents', await evaluate(`() => Boolean(document.querySelector('[data-testid=preparation-sheet]')) && document.body.innerText.includes('does not list documents')`));
  await shot('12-sheet-central.png');

  // 10. Privacy reset removes the previous applicant's data
  await evaluate(`async () => {
    window.__e2e.click('[data-testid=new-session]');
    await window.__e2e.wait(450);
  }`);
  check(
    'reset returns to a clean setup screen',
    await evaluate(`() => {
      const text = document.body.innerText;
      return text.includes('Where are you applying from?')
        && !text.includes('Answers you confirmed')
        && !text.includes('Prepared on')
        && !text.includes('Question 1 of')
        && document.querySelector('#state-select').value === '';
    }`),
  );
  await shot('13-after-reset.png');

  check('no page errors', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 300));

  cdp.close();
  chrome.kill();

  console.log(`\nArtifacts in ${ARTIFACTS}`);
  if (failures.length > 0) {
    console.error(`\n${failures.length} checks failed: ${failures.join(', ')}`);
    process.exitCode = 1;
  } else {
    console.log('\nAll UI checks passed.');
  }
}

main().catch((error) => {
  console.error('UI verification failed:', error);
  chrome?.kill();
  process.exitCode = 1;
});
