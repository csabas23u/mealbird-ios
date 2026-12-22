// Mealbird iOS PWA — eszközön tárolt Gemini-kulcs híd (iOS-illesztés)
// Csak akkor lép életbe, ha nincs natív Android-héj (window.AndroidBridge hiányzik).
// A Gemini-kulcs KIZÁRÓLAG az eszköz böngészőjének helyi tárolójában (localStorage)
// él: a kiszolgált forráskódba nem kerül bele, és a kiszolgálóra sem jut el.
// Kulcs nélkül az AI-extra kikapcsolt, érthető jelzéssel; az alapfunkciók teljesek.
(function () {
  if (window.AndroidBridge) return; // natív héjban a beépített kulcs az irányadó
  var KULCS_NEV = 'mb_ios_gemini_kulcs';
  function sajatKulcs() {
    try { return localStorage.getItem(KULCS_NEV) || ''; } catch (e) { return ''; }
  }
  // A beállítási felület (AI-doboz) ezeken át kezeli a kulcsot.
  window.mbIosKulcs = {
    van: function () { return !!sajatKulcs(); },
    ment: function (k) {
      try { localStorage.setItem(KULCS_NEV, String(k || '').trim()); return true; }
      catch (e) { return false; }
    },
    torol: function () { try { localStorage.removeItem(KULCS_NEV); } catch (e) {} }
  };
  window.AndroidBridge = {
    __mbIosHelyiKulcs: true,
    geminiKeyStatus: function () {
      return JSON.stringify({ configured: !!sajatKulcs(), forras: 'eszkozon-tarolt' });
    },
    geminiAsk: function (prompt) {
      var kulcs = sajatKulcs();
      if (!kulcs) {
        if (window.onGeminiError) window.onGeminiError('Nincs eszközön tárolt Gemini-kulcs megadva – az AI-extra így nem használható. A kulcsot az AI-dobozban, ezen az eszközön adhatod meg.');
        return;
      }
      fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': kulcs },
        body: JSON.stringify({ contents: [{ parts: [{ text: String(prompt) }] }] })
      }).then(function (v) {
        if (!v.ok) throw new Error('HTTP ' + v.status);
        return v.json();
      }).then(function (j) {
        var cand = (j.candidates || [])[0] || {};
        var reszek = (cand.content || {}).parts || [];
        var szoveg = reszek.map(function (p) { return p.text || ''; }).join('');
        if (!szoveg) throw new Error('üres válasz érkezett');
        if (window.onGeminiResult) window.onGeminiResult(szoveg);
      }).catch(function (e) {
        if (window.onGeminiError) window.onGeminiError('Az AI most nem érhető el (' + (e && e.message ? e.message : 'hálózati hiba') + '). Az app többi funkciója ettől függetlenül teljesen működik.');
      });
    }
  };
})();
