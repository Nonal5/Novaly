/* Compte à rebours de l'en-tête : sortie du premier jeu Novaly le 1er janvier 2027 à 00:00 (heure de Paris). */
(function () {
    var cible = Date.parse('2027-01-01T00:00:00+01:00');
    var bloc = document.getElementById('compte-rebours');
    if (!bloc) return;
    var el = { j: document.getElementById('cr-j'), h: document.getElementById('cr-h'), m: document.getElementById('cr-m'), s: document.getElementById('cr-s') };
    function deux(n) { return n < 10 ? '0' + n : '' + n; }
    function maj() {
        var reste = Math.max(0, Math.floor((cible - Date.now()) / 1000));
        if (reste === 0) {
            bloc.style.display = 'none';
            return;
        }
        el.j.textContent = Math.floor(reste / 86400);
        el.h.textContent = deux(Math.floor(reste % 86400 / 3600));
        el.m.textContent = deux(Math.floor(reste % 3600 / 60));
        el.s.textContent = deux(reste % 60);
        setTimeout(maj, 1000 - (Date.now() % 1000));
    }
    maj();
})();
