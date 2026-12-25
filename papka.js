const $ = id => document.getElementById(id), pause = time => new Promise(done => setTimeout(done, time));
const PRIVATE = /^http:\/\/(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+:\d+$/;
const kept = new URLSearchParams(location.hash.slice(1)).get('home') || localStorage.getItem('proba-home') || '';
const home = PRIVATE.test(kept) ? kept : '';
history.replaceState(null, '', location.pathname);
if (home) localStorage.setItem('proba-home', home);
const say = (title, line) => { $('t').textContent = title; $('l').textContent = line; };
const line = text => { const li = document.createElement('li'); li.textContent = text; $('u').append(li); return li; };
const buttons = list => $('b').replaceChildren(...list.map(([word, act]) => { const button = document.createElement('button'); button.textContent = word; button.onclick = act; return button; }));
const notes = []; let reached = false;
const tell = async words => { notes.push(`${new Date().toTimeString().slice(0, 8)} ${words}`); if (!reached) return; const all = notes.splice(0).join('\n'); try { await fetch(home + '/tell', { method: 'POST', body: all }); } catch { notes.unshift(all); } };
const base = () => new Promise((done, fail) => { const open = indexedDB.open('proba', 1); open.onupgradeneeded = () => open.result.createObjectStore('k'); open.onsuccess = () => done(open.result); open.onerror = () => fail(open.error); });
const keep = async handle => { const db = await base(); await new Promise((done, fail) => { const work = db.transaction('k', 'readwrite'); work.objectStore('k').put(handle, 'folder'); work.oncomplete = done; work.onerror = () => fail(work.error); }); };
const keptFolder = async () => { const db = await base(); return new Promise(done => { const ask = db.transaction('k').objectStore('k').get('folder'); ask.onsuccess = () => done(ask.result); ask.onerror = () => done(null); }); };
async function reach() { const answer = await fetch(home + '/hello'); reached = answer.ok; await tell('reached the computer from a protected page'); }
async function folder() {
  const old = await keptFolder().catch(() => null);
  if (old) { let right = await old.queryPermission({ mode: 'readwrite' }); await tell(`kept folder ${old.name}, right ${right}`); if (right !== 'granted') right = await old.requestPermission({ mode: 'readwrite' }); if (right === 'granted') return old; }
  const fresh = await window.showDirectoryPicker({ id: 'povtor', mode: 'readwrite', startIn: 'downloads' });
  await keep(fresh).catch(trouble => tell(`folder not kept: ${trouble}`)); await tell(`folder chosen: ${fresh.name}`); return fresh;
}
async function intoFolder() {
  buttons([]); $('u').replaceChildren(); say('Сохраняю три файла', 'Выбери папку, если спросит, и разреши ей пользоваться');
  try {
    const place = await folder(), pack = 'papka' + Date.now() % 1000; await reach();
    for (let n = 1; n < 4; n++) { const row = line(`Файл ${n} начинаю`), name = `${pack}-${n}.mp4`, came = await fetch(`${home}/file/${name}`), file = await place.getFileHandle(name, { create: true }); await came.body.pipeTo(await file.createWritable()); const size = (await file.getFile()).size; row.textContent = `Файл ${n} сохранён`; await tell(`${name} written, ${size} bytes`); }
    say('Все три сохранены', `Они в папке «${place.name}». Нажми ещё раз и посмотри, спросит ли браузер снова`);
  } catch (trouble) { await tell(`folder way broke: ${trouble}`); say('Не вышло', String(trouble)); }
  buttons([['Сохранить ещё три', intoFolder], ['Большой файл, 300 МБ', large], ['Обычная загрузка', asDownloads]]);
}
async function large() {
  buttons([]); $('u').replaceChildren(); say('Сохраняю 300 МБ в папку', 'Не закрывай страницу');
  try {
    const place = await folder(); await reach(); const row = line('Начинаю'), began = performance.now(), came = await fetch(home + '/big'), file = await place.getFileHandle('bolshoy-papka.mp4', { create: true }), into = await file.createWritable(); let size = 0;
    await came.body.pipeThrough(new TransformStream({ transform(part, on) { size += part.length; row.textContent = `${Math.round(size / 1048576)} из 300 МБ`; on.enqueue(part); } })).pipeTo(into, { preventClose: true });
    const sent = performance.now(); row.textContent = 'Дописываю'; await into.close(); const end = performance.now(), words = `300 МБ за ${((end - began) / 1000).toFixed(1)} с`;
    await tell(`large: network ${((sent - began) / 1000).toFixed(1)} s, closing ${((end - sent) / 1000).toFixed(1)} s, size ${(await file.getFile()).size}`); row.textContent = words; say('Готово', 'Результат уже на компьютере');
  } catch (trouble) { await tell(`large broke: ${trouble}`); say('Не вышло', String(trouble)); }
  buttons([['Сохранить три файла', intoFolder], ['Обычная загрузка', asDownloads]]);
}
async function asDownloads() {
  buttons([]); $('u').replaceChildren(); say('Обычная загрузка трёх файлов', 'Если браузер спросит, разреши');
  try {
    await reach(); const pack = 'zagr' + Date.now() % 1000;
    for (let n = 1; n < 4; n++) { const name = `${pack}-${n}.mp4`, blob = await (await fetch(`${home}/file/${name}`)).blob(), link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = name; document.body.append(link); link.click(); link.remove(); line(`Файл ${n} отдан браузеру`); await tell(`gave ${name}`); await pause(3000); }
    say('Сколько файлов появилось в загрузках?', `Их имена начинаются с ${pack}`); buttons([0, 1, 2, 3].map(n => [String(n), async () => { await tell(`arrived ${pack} ${n}`); menu(); }]));
  } catch (trouble) { await tell(`download way broke: ${trouble}`); say('Не вышло', String(trouble)); buttons([['Назад', menu]]); }
}
function menu() {
  $('u').replaceChildren(); const can = 'showDirectoryPicker' in window;
  say('Сохранить три файла', can ? 'Этот браузер умеет сохранять прямо в папку' : 'Этот браузер не умеет сохранять прямо в папку');
  buttons(can ? [['Сохранить в папку', intoFolder], ['Обычная загрузка', asDownloads]] : [['Обычная загрузка', asDownloads]]);
}
notes.push(`protected ${isSecureContext}, folder ${'showDirectoryPicker' in window}, one file ${'showSaveFilePicker' in window}, share ${'share' in navigator}, ${navigator.userAgent}`);
addEventListener('blur', () => tell('blur')); addEventListener('focus', () => tell('focus'));
if (home && 'serviceWorker' in navigator) navigator.serviceWorker.register('papka-sw.js', { scope: './papka', updateViaCache: 'all' }).then(() => tell('page kept on the phone'), trouble => tell(`page not kept: ${trouble}`));
if (home) menu(); else say('Открой со страницы компьютера', 'Здесь нет его адреса');
