'use strict';
const RU = /^(ru|uk|be|kk)/i.test(navigator.language);
const WORDS = RU ? {
  ask: 'Разреши сообщения, и вернёшься к клипам', askLine: 'Povtor напишет, когда с компьютера придут клипы, даже если браузер закрыт', go: 'Разрешить',
  waits: 'Включаю', waitsLine: 'ещё пара секунд',
  no: 'Сообщения запрещены', noLine: 'Нажми на значок слева от адреса, открой разрешения и включи уведомления', back: 'Вернуться к клипам',
  cannot: 'Этот браузер так не умеет', cannotLine: 'Клипы будут приходить как раньше, на страницу Povtor',
  failed: 'Не вышло', failedLine: 'Проверь интернет на телефоне и попробуй ещё раз', again: 'Ещё раз',
  alone: 'Эта страница включает уведомления Povtor', aloneLine: 'Открой её с телефона, из Povtor',
} : {
  ask: 'Allow messages and go back to the clips', askLine: 'Povtor writes when clips come from the computer, also while the browser is closed', go: 'Allow',
  waits: 'Switching on', waitsLine: 'a couple of seconds more',
  no: 'Messages are blocked', noLine: 'Press the sign left of the address, open the permissions and allow notifications', back: 'Back to the clips',
  cannot: 'This browser cannot do it', cannotLine: 'Clips will come as before, onto the page of Povtor',
  failed: 'It did not work', failedLine: 'Check the internet of the phone and try again', again: 'Once more',
  alone: 'This page switches on the messages of Povtor', aloneLine: 'Open it on the phone, from Povtor',
};
const HOME = /^(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+$/;
const $ = id => document.getElementById(id);
const given = new URLSearchParams(location.hash.slice(1));

function homeOf(address) {
  try {
    const home = new URL(address);
    return home.protocol === 'http:' && HOME.test(home.hostname) ? home.origin : '';
  } catch { return ''; }
}

const home = homeOf(given.get('home')), key = given.get('key') || '', computer = given.get('pc') || '';

function say(title, line, button, act) {
  $('title').textContent = title;
  $('line').textContent = line;
  $('go').hidden = !button;
  $('go').textContent = button || '';
  $('go').classList.toggle('quiet', button === WORDS.back);
  $('go').onclick = act || null;
}

function goBack(told) {
  location.replace(home + '/#push=' + told);
}

function awake(registration) {
  const worker = registration.active || registration.waiting || registration.installing;
  if (worker.state === 'activated') return Promise.resolve();
  return new Promise((done, failed) => worker.addEventListener('statechange', () => {
    if (worker.state === 'activated') done();
    if (worker.state === 'redundant') failed(new Error('redundant'));
  }));
}

function bytes(text) {
  return Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), sign => sign.charCodeAt(0));
}

async function subscribed() {
  const registration = await navigator.serviceWorker.register('sw.js', { scope: './to/' + computer + '/' });
  await awake(registration);
  const before = await registration.pushManager.getSubscription();
  if (before) await before.unsubscribe();
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
}

async function allow() {
  const answer = await Notification.requestPermission();
  if (answer === 'denied') return blocked();
  if (answer !== 'granted') return;
  say(WORDS.waits, WORDS.waitsLine);
  try {
    const told = btoa(JSON.stringify(await subscribed()));
    goBack(told.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
  } catch {
    say(WORDS.failed, WORDS.failedLine, WORDS.again, allow);
  }
}

function blocked() {
  say(WORDS.no, WORDS.noLine, WORDS.back, () => goBack('no'));
}

document.documentElement.lang = RU ? 'ru' : 'en';
if (!home || !/^[\w-]{80,100}$/.test(key) || !/^[\w-]{4,40}$/.test(computer)) say(WORDS.alone, WORDS.aloneLine);
else if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) say(WORDS.cannot, WORDS.cannotLine, WORDS.back, () => goBack('no'));
else if (Notification.permission === 'denied') blocked();
else say(WORDS.ask, WORDS.askLine, WORDS.go, allow);
