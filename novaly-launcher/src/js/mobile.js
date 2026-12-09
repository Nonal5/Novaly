// Mode mobile (iOS / Android) : le launcher y est une application compagnon.
// Chargé en premier, de façon synchrone, pour que la classe soit posée avant le premier affichage.
(function () {
    var estMobile = false;
    try {
        var os = window.__TAURI__ && window.__TAURI__.os;
        var p = os && os.platform && os.platform();
        estMobile = p === 'ios' || p === 'android';
    } catch (e) {}
    if (!estMobile && window.__TAURI__) estMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    window.NOVALY_MOBILE = estMobile;
    window.NOVALY_PLATEFORME = estMobile ? (p || (/Android/i.test(navigator.userAgent) ? 'android' : 'ios')) : null;
    if (estMobile) document.documentElement.classList.add('is-mobile');
})();
