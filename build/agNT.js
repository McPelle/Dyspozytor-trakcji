/* 10.61 MECHANIZM (22.12.2026, dyspozytor: „przy wpisywaniu nie chcę żadnego komunikatu – w każdej zakładce, także tej, którą będę tworzył”):
   WSZYSTKIE wyskakujące paski z komunikatami (toast) są wyłączone – w każdej zakładce, obecnej i przyszłej (działa na samą funkcję toast, nie na zakładki).
   Zostają TYLKO paski błędów ('err' – np. „nie udało się zapisać”, „nie udało się odczytać pliku”), bo chronią dane przed utratą.
   Pytania (np. o drugą nockę) i okna z przyciskami to nie są paski – działają jak dotąd. Ten plik musi być OSTATNI na liście build.py. Nie usuwać. */
toast = (o => function (msg, kind) { if (kind === 'err') return o.apply(this, arguments); })(toast);
(() => { const st = document.createElement('style'); st.textContent = '#toasts>.toast:not(.err){display:none!important}'; document.head.appendChild(st); })();
