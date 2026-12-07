/* NOVALY — THÈME NOËL (2026-12-07) : neige légère en fond.
   À retirer avec noel.css pour revenir au style classique (voir l'en-tête de noel.css). */
(function () {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var c = document.createElement('canvas');
    c.id = 'noel-neige';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var ctx = c.getContext('2d');
    var w, h, dpr, flocons = [];

    function taille() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth; h = window.innerHeight;
        c.width = w * dpr; c.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = Math.round(Math.min(90, (w * h) / 16000));
        while (flocons.length < n) flocons.push(nouveau(true));
        flocons.length = n;
    }

    function nouveau(partout) {
        var r = Math.random() * 1.8 + 0.6;
        return {
            x: Math.random() * w,
            y: partout ? Math.random() * h : -5,
            r: r,
            vy: 0.25 + r * 0.22,
            phase: Math.random() * Math.PI * 2,
            a: 0.35 + Math.random() * 0.45
        };
    }

    var t = 0;
    function image() {
        t += 0.008;
        ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < flocons.length; i++) {
            var f = flocons[i];
            f.y += f.vy;
            f.x += Math.sin(t + f.phase) * 0.35;
            if (f.y > h + 5) { flocons[i] = nouveau(false); continue; }
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(243,246,250,' + f.a + ')';
            ctx.fill();
        }
        requestAnimationFrame(image);
    }

    window.addEventListener('resize', taille);
    taille();
    requestAnimationFrame(image);
})();
