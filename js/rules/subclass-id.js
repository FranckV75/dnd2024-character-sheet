// =============================================================================
// SUBCLASS-ID.JS - Reconnaître la sous-classe enregistrée (fonction pure, testée)
//
// Une seule façon de lire character.char_subclass pour toute la fiche (audit du 18/12/2026) :
// avant, la CA, les dons et le grimoire avaient chacun la leur, plus ou moins tolérante. Une
// vieille fiche dont la sous-classe est écrite autrement pouvait être reconnue ici et pas là.
// Utilisé par class-features.js (qui la réexporte), feats.js et spells.js.
// =============================================================================

import { DD_RULES } from '../data/dd-rules.js';
import { plainText } from './plain-text.js';

/**
 * Texte brut (les anciennes sauvegardes peuvent contenir du HTML), sans accents ni majuscules.
 * @param {unknown} value
 * @returns {string}
 */
export function foldName(value) {
    return plainText(value, { spaced: true })
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[’']/g, "'")
        .replace(/\s+/g, ' ')
        .toLowerCase().trim();
}

/**
 * Mots qui suffisent à reconnaître une sous-classe saisie librement (anciennes fiches :
 * « Draconique », « Danse ») ; seulement pour les sous-classes dont la fiche calcule quelque chose.
 */
const SUBCLASS_KEYWORDS = {
    draconic_sorcery: { class: 'sorcerer', pattern: /draconi/ },
    // « danse », pas « dans » (une saisie libre contenant « dans » n'est pas la Danse)
    college_of_dance: { class: 'bard', pattern: /\bdanse\b|\bdance\b/ },
    college_of_valor: { class: 'bard', pattern: /vaillance|valou?r/ }
};

/**
 * Identifiant de la sous-classe (clé de DD_RULES.subclasses) à partir du texte enregistré :
 * nom français du menu (« Sorcellerie Draconique »), nom anglais ou identifiant, sans tenir compte
 * des accents, des majuscules ni du HTML des anciennes sauvegardes.
 * @param {string} text - character.char_subclass
 * @param {string} [classSlug] - classe du personnage : une sous-classe d'une autre classe est ignorée
 * @returns {string} ex. 'draconic_sorcery' ; '' si inconnue
 */
export function subclassId(text, classSlug = '') {
    const clean = foldName(text);
    if (!clean) return '';
    const fits = (sub) => !classSlug || sub.class === classSlug;
    for (const [slug, sub] of Object.entries(DD_RULES.subclasses)) {
        if (fits(sub) && [slug.replace(/_/g, ' '), ...DD_RULES.namesOf(sub)].some(name => foldName(name) === clean.replace(/_/g, ' '))) return slug;
    }
    for (const [slug, rule] of Object.entries(SUBCLASS_KEYWORDS)) {
        if ((!classSlug || rule.class === classSlug) && rule.pattern.test(clean)) return slug;
    }
    return '';
}
