// =============================================================================
// SYNC.JS - Décisions de synchronisation (fonctions pures, testées)
//
// Principe : pour chaque personnage, le navigateur retient la version en ligne
// qu'il connaît (date updated_at) et l'empreinte du contenu à ce moment-là.
// « Modifiée » = l'empreinte actuelle diffère. On ne remplace jamais une version
// en ligne qui a changé ailleurs sans demander, ni la fiche du navigateur si
// elle contient des modifications non envoyées.
// =============================================================================

import { HUMAN_FEAT_SLOT, CLASS_FEAT_SLOTS, EMPTY_WEAPON } from '../state/schema.js';
import { plainText } from '../rules/plain-text.js';

const time = (iso) => {
    const t = Date.parse(iso || '');
    return Number.isFinite(t) ? t : null;
};

/**
 * Deux dates updated_at désignent-elles la même version ? (formats possibles :
 * « …Z » envoyé par la fiche, « …+00:00 » renvoyé par la base)
 */
export function sameVersion(a, b) {
    const ta = time(a);
    const tb = time(b);
    return ta !== null && ta === tb;
}

/** JSON aux clés triées (la base PostgreSQL réordonne les clés des objets JSON) */
export function canonicalJSON(value) {
    if (Array.isArray(value)) return `[${value.map(canonicalJSON).join(',')}]`;
    if (value && typeof value === 'object') {
        return `{${Object.keys(value).sort().filter(k => value[k] !== undefined)
            .map(k => `${JSON.stringify(k)}:${canonicalJSON(value[k])}`).join(',')}}`;
    }
    return JSON.stringify(value ?? null);
}

/**
 * Empreinte courte du contenu d'une fiche (FNV-1a 32 bits sur le JSON canonique).
 * @param {Object} character
 * @returns {string}
 */
export function fingerprint(character) {
    const text = canonicalJSON(character);
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return `${hash.toString(16)}-${text.length}`;
}

/**
 * Que faire lors d'une vérification (connexion, retour sur l'onglet, retour du réseau) ?
 *
 * @param {{
 *   attachedName: string,       // personnage en ligne auquel la fiche est liée ('' = aucun)
 *   baseUpdatedAt: string|null, // version en ligne connue
 *   dirty: boolean,             // contenu modifié depuis le dernier envoi / chargement
 *   detached: boolean,          // l'utilisateur a choisi de garder cette fiche hors ligne
 *   localIsBlank: boolean,      // fiche vierge
 *   localName: string,          // nom actuel de la fiche
 *   allowLatest: boolean,       // seulement à la connexion : une fiche vierge peut recevoir le dernier personnage
 *   row: {updated_at: string}|null|undefined, // version en ligne du personnage lié (null = n'existe plus)
 *   latest: {name: string}|null|undefined     // personnage en ligne le plus récent
 * }} s
 * @returns {{ action: 'none'|'push'|'load'|'conflict'|'missing'|'load-latest'|'attach', name?: string }}
 */
export function decideOnCheck(s) {
    if (s.detached) return { action: 'none' };

    if (s.attachedName) {
        if (s.row === null) return { action: 'missing', name: s.attachedName };
        if (!s.row) return { action: 'none' };
        if (sameVersion(s.row.updated_at, s.baseUpdatedAt)) {
            return s.dirty ? { action: 'push' } : { action: 'none' };
        }
        // Changée ailleurs (autre appareil, autre onglet, v3)
        return s.dirty ? { action: 'conflict', name: s.attachedName } : { action: 'load', name: s.attachedName };
    }

    // Fiche non liée à un personnage en ligne
    if (s.localIsBlank) {
        return s.allowLatest && s.latest ? { action: 'load-latest', name: s.latest.name } : { action: 'none' };
    }
    if (s.localName) return { action: 'attach' };
    return { action: 'none' };
}

/**
 * Nom à utiliser pour la fiche en ligne : le nom du personnage sans mise en forme
 * (même longueur que la v3, sans troncature). Vide = pas d'envoi en ligne.
 * @param {string} name - déjà nettoyé (characterName())
 * @returns {string}
 */
export function cloudName(name) {
    return String(name || '').trim();
}

/**
 * Un renommage est-il en cours ? (le nom saisi diffère du personnage lié)
 */
export function isRename(attachedName, currentName) {
    return Boolean(attachedName) && Boolean(currentName) && attachedName !== currentName;
}

/**
 * Nom de ligne écrit par la v3 pour la même fiche ? La v3 nommait la ligne d'après le texte
 * affiché du champ Nom, où une mise en forme posée au milieu d'un mot ajoutait un espace
 * (« Korgul B rise-Crâne » pour « Korgul B<i>rise</i>-Crâne ») : mêmes lettres, espaces différents.
 * @param {string} legacyName - nom exact enregistré par la v3 (dd2024_active_char_name)
 * @param {string} name - nom calculé par la v4
 * @returns {boolean}
 */
export function isLegacyRowName(legacyName, name) {
    const a = String(legacyName || '').trim();
    const b = String(name || '').trim();
    return Boolean(a) && Boolean(b) && a !== b && a.replace(/\s+/g, '') === b.replace(/\s+/g, '');
}

/**
 * Clés propres à la v4 (bonus de combat, emplacements de sorts, usages et choix des dons, usages des
 * capacités de sous-classe, second don d'origine de l'Humain feat_0, mode Odyssée coupé, Inspiration
 * héroïque à part des points de Foi) : la v3 les
 * efface en enregistrant (sa page n'a pas ces champs)
 */
export const V4_ONLY_KEYS = Object.freeze(['combat_buffs', 'spell_slots_state', 'feat_uses', 'feat_choices', 'subclass_uses', 'subclass_choices',
    // PV actuels des compagnons de sous-classe (lot 7, js/rules/subclass-companions.js)
    'subclass_companions',
    // États cochés (Empoisonné, À terre…, js/rules/conditions.js)
    'conditions',
    // Option de l'espèce (lignage, ascendance…) et caractéristique de ses sorts (js/rules/species.js)
    'species_choices',
    // Sort de concentration en cours (js/rules/concentration.js)
    'concentration',
    // Mode Odyssée coupé pour cette fiche ("off" ; absente : mode actif, js/rules/odyssey.js)
    'odyssey_mode',
    // Inspiration héroïque notée à part des points de Foi ("1" ; absente : éteinte, js/rules/odyssey.js)
    'odyssey_inspiration',
    // Emplacements de dons propres à la v4, déduits de schema.js (un nouvel emplacement y est ajouté tout seul)
    ...[HUMAN_FEAT_SLOT, ...Object.keys(CLASS_FEAT_SLOTS).map(Number)].map((slot) => `feat_${slot}`)]);

/**
 * Fiche sans l'état de jeu propre à la v4, pour comparer avec une version écrite par la v3.
 * @param {Object} character
 * @returns {Object}
 */
export function withoutV4State(character) {
    const copy = { ...(character || {}) };
    for (const key of V4_ONLY_KEYS) delete copy[key];
    return copy;
}

/**
 * Clés gardées par la v4 que la page de la v3 n'a pas, donc effacées quand la v3 enregistre :
 * maîtrises d'armes (profs_weapons) et clés des toutes premières versions (hd_total, hd_spent,
 * profs_other), conservées par migrate.js.
 */
export const V3_MISSING_KEYS = Object.freeze(['profs_weapons', 'hd_total', 'hd_spent', 'profs_other']);

/**
 * Ce que la v3 efface en enregistrant, dit au joueur (fenêtre « Modifié par l'ancienne version »,
 * js/ui/account.js) : [libellé, clés]. Chaque clé de V4_ONLY_KEYS et la maîtrise d'armes de
 * V3_MISSING_KEYS y ont leur libellé (tests/v3-compare.test.js) ; restent muettes les clés des
 * toutes premières versions (hd_total, hd_spent, profs_other), que plus aucune fiche ne remplit.
 */
export const LEGACY_ERASED = Object.freeze([
    ['états (Empoisonné…)', ['conditions']],
    ['concentration', ['concentration']],
    ['bonus de combat actifs', ['combat_buffs']],
    ['emplacements de sorts utilisés', ['spell_slots_state']],
    ['dons propres à la nouvelle version', V4_ONLY_KEYS.filter((key) => /^feat_\d+$/.test(key))],
    ['usages et choix des dons, de l\'espèce et de la sous-classe', ['feat_uses', 'feat_choices', 'species_choices', 'subclass_uses', 'subclass_choices']],
    ['compagnons', ['subclass_companions']],
    ['maîtrises d\'armes', ['profs_weapons']],
    ['mode Odyssée coupé (il se rallumerait)', ['odyssey_mode']],
    ['Inspiration héroïque notée à part des points de Foi (mode Odyssée)', ['odyssey_inspiration']]
].map(([label, keys]) => Object.freeze([label, Object.freeze(keys)])));

/** Phrase de la fenêtre « Modifié par l'ancienne version » : tout ce que « Garder la version en ligne » effacerait */
export function legacyErasedText() {
    return `« Garder la version en ligne » effacerait aussi tout ce que seule la nouvelle version enregistre, par exemple : ${LEGACY_ERASED.map(([label]) => label).join(', ')}.`;
}

/** Champs d'une arme que la v3 enregistre (getFormData de v3-final, identiques à EMPTY_WEAPON) */
export const V3_WEAPON_FIELDS = Object.freeze(Object.keys(EMPTY_WEAPON));

/** Arme réduite aux champs que la v3 enregistre (une valeur qui n'est pas un objet est gardée telle quelle) */
function v3Weapon(weapon) {
    if (!weapon || typeof weapon !== 'object' || Array.isArray(weapon)) return weapon;
    return Object.fromEntries(V3_WEAPON_FIELDS.filter((field) => field in weapon).map((field) => [field, weapon[field]]));
}

/**
 * Fiche réduite à ce que la v3 enregistre, pour reconnaître une version réécrite par un onglet v3
 * sans autre changement. En plus de l'état de jeu v4 et des clés absentes de la v3 :
 * - Perception passive saisie à la main : la v3 n'écrit passive_perc_manual que s'il vaut 'true'
 *   (la v4 écrit '' quand on l'enlève) ;
 * - cases de ressource de classe (class_res_N) : la v3 n'écrit que ses propres cases, une case
 *   vide vaut une case absente. Une case cochée d'un côté et pas de l'autre reste une différence ;
 * - réglages d'affichage (_visual_prefs : fond, thème, transparence) : la v3 les écrit toujours,
 *   ce ne sont pas des données du personnage (déjà ignorés par js/state/snapshots.js) ;
 * - armes : la v3 ne garde que ses 9 champs par arme (V3_WEAPON_FIELDS) ; les anciens champs atk
 *   et dmg des fiches d'avant 2026 disparaissent. Les 9 champs gardés restent comparés.
 * La fiche doit déjà être normalisée (normalizeCharacter). Elle n'est pas modifiée.
 * @param {Object} character
 * @returns {Object}
 */
export function comparableWithV3(character) {
    const copy = withoutV4State(character);
    for (const key of V3_MISSING_KEYS) delete copy[key];
    delete copy._visual_prefs;
    if (Array.isArray(copy.dynamic_weapons)) copy.dynamic_weapons = copy.dynamic_weapons.map(v3Weapon);
    if (String(copy.passive_perc_manual) !== 'true') delete copy.passive_perc_manual;
    for (const key of Object.keys(copy)) {
        if (/^class_res_\d+$/.test(key) && copy[key] !== true) delete copy[key];
    }
    return copy;
}

/**
 * Texte de l'état de la synchronisation dans la barre (connecté), après « Connecté (nom) — ».
 * @param {{ name: string, named: boolean, dirty: boolean, detached: boolean, pending: boolean, renameElsewhere?: boolean,
 *           needsCheck: boolean, lastError: string }} state - getState() du contrôleur
 * @returns {{ label: string, hint: string }} hint : explication ajoutée à l'infobulle ('' sinon)
 */
export function syncStatusLabel(state) {
    if (state.pending) return { label: 'une question attend votre réponse', hint: '' };
    if (state.detached) {
        return {
            label: 'fiche ouverte gardée dans ce navigateur seulement',
            hint: 'Cette fiche n\'est pas enregistrée dans votre compte (par exemple un personnage d\'exemple, une fiche supprimée de « Mes personnages », ou le choix « Ne rien faire »). « Enregistrer en ligne » l\'ajoute à votre compte ; « Mes personnages » ouvre un autre personnage.'
        };
    }
    if (state.lastError || state.needsCheck) return { label: 'synchronisation en échec, nouvel essai automatique', hint: '' };
    // Fiche sans nom : jamais envoyée en ligne (le nom désigne le personnage dans le compte)
    if (state.named === false) {
        return {
            label: 'donnez un nom au personnage pour l\'enregistrer en ligne',
            hint: 'Une fiche sans nom reste enregistrée dans ce navigateur seulement.'
        };
    }
    // Nom changé dans un autre onglet : la question du renommage y attend une réponse
    if (state.renameElsewhere) {
        return {
            label: 'nouveau nom : répondez à la question dans l\'autre onglet',
            hint: 'Le nom a été changé dans un autre onglet de ce navigateur, qui demande quoi faire dans votre compte. Si cet onglet a été fermé, rechargez la page pour retrouver la question.'
        };
    }
    if (state.dirty) return { label: 'enregistrement en ligne…', hint: '' };
    return { label: state.name ? `fiche « ${state.name} » à jour en ligne` : 'fiche à jour', hint: '' };
}

/** Écart en dessous duquel deux dates sont considérées comme la même version (règle de la v3) */
export const SAME_TIME_MS = 5000;

/**
 * Laquelle des deux versions est la plus récente (plus de 5 s d'écart, comme la v3) ?
 * @param {string|null} cloudUpdatedAt
 * @param {string|null} localSavedAt
 * @returns {'cloud'|'local'|null} null si les dates sont proches ou illisibles
 */
export function newerVersion(cloudUpdatedAt, localSavedAt) {
    const cloud = time(cloudUpdatedAt);
    const local = time(localSavedAt);
    if (cloud === null || local === null) return null;
    if (cloud > local + SAME_TIME_MS) return 'cloud';
    if (local > cloud + SAME_TIME_MS) return 'local';
    return null;
}

/**
 * Erreur réseau ou serveur → message compréhensible.
 * @param {*} error
 * @returns {string}
 */
export function friendlyError(error) {
    const raw = plainText(error?.message || error || '');
    if (/failed to fetch|networkerror|load failed|network request failed/i.test(raw)) {
        return 'pas de connexion Internet';
    }
    if (/jwt|token|not authenticated|401/i.test(raw)) return 'session expirée, reconnectez-vous';
    // Limites de la base (supabase/limits.sql) : la fiche reste enregistrée dans le navigateur
    if (/characters_data_size/i.test(raw)) return 'fiche trop lourde pour le compte (1 Mo au plus), elle reste dans ce navigateur';
    if (/characters_limit_per_user/i.test(raw)) return '50 fiches au plus par compte : supprimez-en une pour enregistrer celle-ci en ligne';
    if (/characters_name_length/i.test(raw)) return 'nom de personnage trop long pour le compte (120 caractères au plus)';
    if (/cannot read properties|undefined is not|is not a function/i.test(raw)) {
        return 'erreur interne de synchronisation (rien n\'a été écrasé)';
    }
    return raw || 'erreur inconnue';
}
