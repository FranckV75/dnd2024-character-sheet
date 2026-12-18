/**
 * TESTS — UNE SEULE LECTURE DE LA SOUS-CLASSE (audit du 18/12/2026)
 * La CA, les dons (emplacements réservés, Faveur de mémoire magique), les bonus de combat et le
 * grimoire reconnaissent la même sous-classe, même écrite autrement (accents, majuscules, ancien
 * HTML de la v3, mot-clé d'une ancienne fiche).
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { subclassId } from '../js/rules/subclass-id.js';
import { subclassId as reexported } from '../js/rules/class-features.js';
import { subclassOf } from '../js/rules/feats.js';
import { spellcastingStatus } from '../js/rules/spells.js';

const character = (char_class, char_subclass, char_level = '5') => ({ char_class, char_subclass, char_level });

describe('Sous-classe : même lecture partout', () => {
    test('class-features.js réexporte la même fonction', () => {
        assert.equal(reexported, subclassId);
    });

    const cases = [
        ['Guerrier', 'Chevalier occulte', 'eldritch_knight'],
        ['Guerrier', 'chevalier OCCULTE', 'eldritch_knight'],
        ['Guerrier', 'Eldritch Knight', 'eldritch_knight'],
        ['Guerrier', '<b>Chevalier occulte</b>', 'eldritch_knight'],
        ['Roublard', 'Arnaqueur arcanique', 'arcane_trickster'],
        ['Ensorceleur', 'Draconique', 'draconic_sorcery'],
        ['Guerrier', '', ''],
        ['Guerrier', 'Inconnue', '']
    ];
    for (const [cls, sub, expected] of cases) {
        test(`${cls} « ${sub} » → ${expected || '(aucune)'} : subclassOf et subclassId d'accord`, () => {
            const record = character(cls, sub);
            assert.equal(subclassOf(record), expected);
            assert.equal(subclassId(sub, cls === 'Guerrier' ? 'fighter' : cls === 'Roublard' ? 'rogue' : 'sorcerer'), expected);
        });
    }

    test('Sans accent ou par un mot-clé : reconnue (avant, subclassOf la manquait)', () => {
        assert.equal(subclassOf(character('Barde', 'College de la danse')), 'college_of_dance');
        assert.equal(subclassOf(character('Barde', 'Danse')), 'college_of_dance');
        assert.equal(subclassOf(character('Ensorceleur', 'Sorcellerie draconique')), 'draconic_sorcery');
        assert.equal(subclassOf(character('Ensorceleur', 'Sorcellerie Draconique')), 'draconic_sorcery');
    });

    test('Sous-classe d\'une autre classe : ignorée', () => {
        assert.equal(subclassOf(character('Magicien', 'Chevalier occulte')), '');
    });

    test('Classe absente : la sous-classe seule suffit (comme avant)', () => {
        assert.equal(subclassOf(character('', 'Chevalier occulte')), 'eldritch_knight');
    });

    test('Grimoire : Chevalier occulte lanceur de sorts dès le niveau 3, écrit avec ou sans HTML', () => {
        const status = (subclass, level) => spellcastingStatus({ classSlug: 'fighter', subclass, level });
        assert.equal(status('<b>Chevalier occulte</b>', 3).casts, true);
        assert.equal(status('chevalier occulte', 3).source, 'subclass');
        assert.deepEqual(status('Chevalier occulte', 2), { casts: false, source: '', unlockLevel: 3, subclassName: 'Chevalier occulte' });
        assert.equal(status('Champion', 5).casts, false);
        // Sous-classe d'une autre classe : pas de magie
        assert.equal(spellcastingStatus({ classSlug: 'wizard', subclass: 'Arnaqueur arcanique', level: 5 }).source, 'class');
        assert.equal(spellcastingStatus({ classSlug: 'fighter', subclass: 'Arnaqueur arcanique', level: 5 }).casts, false);
    });
});
