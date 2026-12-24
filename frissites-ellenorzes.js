// Mealbird iOS PWA — a szokásos frissítési rend webapp-megfelelője (VÁZLAT)
// Rend: automatikus verzióellenőrzés induláskor + egygombos frissítés az appból.
// Verziófegyelem: a beépített APP_IOS_VERZIO = a jelölőfájl iosVerzio mezője = a nyilvántartásban szereplő verzió.
const APP_IOS_VERZIO = '0.1.2';
const JELOLO_URL = './mealbird-ios-update.json';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function mealbirdUpdSzoveg(szoveg) {
  const el = document.getElementById('updText');
  if (el) el.textContent = szoveg;
}
async function mealbirdFrissitesEllenorzes(kezi) {
  let j;
  try {
    const v = await fetch(JELOLO_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if (!v.ok) { if (kezi) mealbirdUpdSzoveg('A frissítés ellenőrzése most nem sikerült. Ellenőrizd az internetkapcsolatot, és próbáld újra.'); return; }
    j = await v.json();
  } catch (e) {
    if (kezi) mealbirdUpdSzoveg('A frissítés ellenőrzése most nem sikerült (nincs kapcsolat?). Az app a gyorsítótárból tovább fut.');
    return; // offline: az app a gyorsítótárból fut
  }
  if (!j.iosVerzio || j.iosVerzio === APP_IOS_VERZIO) {
    mealbirdUpdSzoveg('Naprakész vagy: iOS v' + APP_IOS_VERZIO + ' — ez a legfrissebb verzió.');
    return;
  }
  mealbirdUpdSzoveg('Új verzió érhető el: iOS v' + j.iosVerzio + ' — koppints a frissítés gombra.');
  mealbirdFrissitesGomb(j.iosVerzio);
}

function mealbirdFrissitesGomb(ujVerzio) {
  if (document.getElementById('mb-ios-frissites')) return;
  const b = document.createElement('button');
  b.id = 'mb-ios-frissites';
  b.textContent = 'Frissítés érhető el: v' + ujVerzio + ' — koppints a frissítéshez';
  b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:99999;' +
    'background:#1ABC9C;color:#fff;border:none;border-radius:12px;padding:12px 18px;' +
    'font-size:15px;box-shadow:0 4px 16px rgba(0,0,0,.35);cursor:pointer;';
  b.addEventListener('click', async () => {
    b.textContent = 'Frissítés folyamatban…';
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update();
        const varakozo = reg.waiting;
        if (varakozo) {
          navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
          varakozo.postMessage({ tipus: 'AKTIVALAS' });
          setTimeout(() => location.reload(), 3000); // tartalék, ha a controllerchange elmaradna
          return;
        }
      }
    } catch (e) { /* lentebb az újratöltés akkor is megpróbálható */ }
    location.reload();
  });
  document.body.appendChild(b);
}

window.addEventListener('load', () => setTimeout(mealbirdFrissitesEllenorzes, 1500));

window.mealbirdFrissitesEllenorzes = mealbirdFrissitesEllenorzes;
