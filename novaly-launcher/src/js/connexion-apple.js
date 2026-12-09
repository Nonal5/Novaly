// =====================================================================
// « Se connecter avec Apple » : appli iPhone uniquement (exigé par l'App Store, règle 4.8).
// La fenêtre Apple est native (plugin Swift src-tauri/plugins/connexion-apple).
// 1. On tire un nonce aléatoire et on envoie son SHA-256 à Apple ;
// 2. Apple renvoie un jeton d'identité qui contient ce SHA-256 ;
// 3. Firebase reçoit le jeton + le nonce en clair et vérifie qu'ils correspondent
//    (un jeton volé ailleurs ne peut donc pas être rejoué).
// =====================================================================

// Bouton visible uniquement dans l'appli iOS (pas sur Android, PC, Mac ni sur le site)
export const APPLE_DISPONIBLE = !!(window.__TAURI__ && window.NOVALY_PLATEFORME === 'ios');

function nonceAleatoire(octets = 32) {
    const t = new Uint8Array(octets);
    crypto.getRandomValues(t);
    return Array.from(t, b => b.toString(16).padStart(2, '0')).join('');
}

// SHA-256 en hexadécimal. crypto.subtle n'existe que dans un « contexte sécurisé » :
// secours en JavaScript pur si la WebView ne le fournit pas.
async function sha256Hex(texte) {
    const donnees = new TextEncoder().encode(texte);
    if (window.crypto && crypto.subtle) {
        try {
            const h = await crypto.subtle.digest('SHA-256', donnees);
            return Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join('');
        } catch (e) { /* secours ci-dessous */ }
    }
    return sha256HexJs(donnees);
}

function sha256HexJs(m) {
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const l = m.length, n = ((l + 9 + 63) >> 6) << 6;
    const b = new Uint8Array(n);
    b.set(m); b[l] = 0x80;
    const dv = new DataView(b.buffer);
    dv.setUint32(n - 8, Math.floor(l / 0x20000000)); dv.setUint32(n - 4, (l * 8) >>> 0);
    const w = new Uint32Array(64);
    const r = (x, k) => (x >>> k) | (x << (32 - k));
    for (let o = 0; o < n; o += 64) {
        for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
        for (let i = 16; i < 64; i++) {
            const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3);
            const s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }
        let [a, bb, c, d, e, f, g, h] = H;
        for (let i = 0; i < 64; i++) {
            const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
            const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) >>> 0;
            h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
        }
        [a, bb, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
    }
    return H.map(v => v.toString(16).padStart(8, '0')).join('');
}

// Ouvre la fenêtre Apple native. Renvoie { idToken, rawNonce, prenom, nom, email, authorizationCode }.
// En cas d'annulation, l'erreur a le code « annule ».
export async function demanderJetonApple() {
    if (!APPLE_DISPONIBLE) throw { code: 'indisponible', message: "Connexion Apple disponible uniquement sur iPhone." };
    const rawNonce = nonceAleatoire();
    const nonce = await sha256Hex(rawNonce);
    let r;
    try {
        r = await window.__TAURI__.core.invoke('plugin:connexion-apple|connexion', { nonce });
    } catch (e) {
        throw (e && typeof e === 'object') ? e : { code: 'erreur', message: String(e) };
    }
    if (!r || !r.identityToken) throw { code: 'sans_jeton', message: "Apple n'a pas renvoyé de jeton." };
    return {
        idToken: r.identityToken, rawNonce,
        prenom: r.prenom || '', nom: r.nom || '', email: r.email || '',
        authorizationCode: r.authorizationCode || ''
    };
}

// Message lisible pour une erreur de la connexion Apple (null si le joueur a simplement annulé)
export function messageErreurApple(e) {
    const code = e && e.code;
    if (code === 'annule') return null;
    if (code === 'auth/operation-not-allowed') return "La connexion avec Apple n'est pas encore activée.";
    if (code === 'auth/account-exists-with-different-credential')
        return "Un compte Novaly utilise déjà cette adresse e-mail : connectez-vous avec votre méthode habituelle.";
    return "Erreur avec Apple (" + ((e && (e.code || e.message)) || "inconnue") + ").";
}
