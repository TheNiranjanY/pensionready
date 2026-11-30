import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const CHROME =
  process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = Number(process.env.CDP_PORT ?? 9335);
const DECK = path.resolve('deck/pitch-deck.html');
const PDF_OUT = path.resolve('pitch-deck.pdf');
const SHOTS = path.resolve('artifacts');
const PROFILE = path.join(tmpdir(), `pensionready-deck-${Date.now()}`);
const SLIDES = 6;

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

  ws.addEventListener('message', (event) => {
    const message = JSON.parse(typeof event.data === 'string' ? event.data : '');
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message));
    else entry.resolve(message.result);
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

  return { ws, send, ready, close: () => ws.close() };
}

async function main() {
  await mkdir(SHOTS, { recursive: true });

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
      '--window-size=1280,720',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  const cdp = connect(await getWsUrl());
  await cdp.ready;
  const { send } = cdp;

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    }
    return result.value;
  };

  await send('Page.navigate', { url: pathToFileURL(DECK).href });
  await waitFor(
    () => evaluate('document.readyState === "complete" && document.querySelectorAll(".slide").length === 6'),
    20000,
    'deck load',
  );
  await evaluate('document.fonts.ready.then(() => true)');
  await sleep(400);

  const overflow = await evaluate(`
    [...document.querySelectorAll('.slide')].map((slide, index) => {
      const box = slide.getBoundingClientRect();
      const footTop = slide.querySelector('.foot').getBoundingClientRect().top;
      const content = [...slide.children].filter(
        (el) => !el.classList.contains('foot') && !el.classList.contains('grow'),
      );
      const contentBottom = Math.max(...content.map((el) => el.getBoundingClientRect().bottom));
      return {
        index: index + 1,
        height: Math.round(box.height),
        contentBottom: Math.round(contentBottom),
        footTop: Math.round(footTop),
      };
    })
  `);
  const bad = overflow.filter(
    (slide) => slide.height !== 720 || slide.contentBottom > slide.footTop - 4,
  );
  if (bad.length > 0) {
    console.error('Slide overflow detected:', bad);
    process.exitCode = 1;
  }

  for (let i = 0; i < SLIDES; i += 1) {
    await evaluate(`window.scrollTo(0, ${i * 720})`);
    await sleep(250);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(SHOTS, `deck-${String(i + 1).padStart(2, '0')}.png`), Buffer.from(data, 'base64'));
  }

  const pdf = await send('Page.printToPDF', {
    printBackground: true,
    preferCSSPageSize: true,
    marginTop: 0,
    marginBottom: 0,
    marginLeft: 0,
    marginRight: 0,
  });
  const bytes = Buffer.from(pdf.data, 'base64');
  await writeFile(PDF_OUT, bytes);
  const pages = (bytes.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;

  console.log(`Slides rendered: ${SLIDES}`);
  console.log(`PDF: ${PDF_OUT} (${bytes.length} bytes, ${pages} pages)`);
  if (pages !== SLIDES) {
    console.error(`Expected ${SLIDES} pages, got ${pages}`);
    process.exitCode = 1;
  }

  cdp.close();
  chrome.kill();
}

main().catch((error) => {
  console.error('Deck render failed:', error);
  chrome?.kill();
  process.exitCode = 1;
});
