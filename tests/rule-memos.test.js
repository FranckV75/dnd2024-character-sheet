/**
 * TESTS — MÉMOS DE RÈGLES (js/data/rule-memos.js, assets/memos/)
 *
 * Chaque mémo annoncé a son PDF, et rien d'autre n'est dans le dossier : le dépôt est public,
 * aucun manuel ne doit s'y glisser.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULE_MEMO_DIR, RULE_MEMO_GROUPS, RULE_MEMO_INTRO, RULE_MEMO_ON_REQUEST } from '../js/data/rule-memos.js';
import { HELP_CONTENTS } from '../js/data/help.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const memos = RULE_MEMO_GROUPS.flatMap((group) => group.memos);

describe('Mémos de règles', () => {
    test('Rubrique du mode d\'emploi, juste avant « Nouveautés »', () => {
        const section = HELP_CONTENTS.at(-2);
        assert.equal(section.id, 'memos');
        assert.equal(section.title, 'Mémos de règles');
        assert.deepEqual(section.entries, [...RULE_MEMO_GROUPS, RULE_MEMO_ON_REQUEST]);
        assert.match(section.intro, /votre fiche reste ouverte/);
    });

    test('Le dossier contient exactement les mémos annoncés, tous des PDF de moins de 1,5 Mo', () => {
        assert.deepEqual(readdirSync(join(ROOT, RULE_MEMO_DIR)).sort(), memos.map((memo) => memo.file).sort());
        for (const memo of memos) {
            const pdf = readFileSync(join(ROOT, RULE_MEMO_DIR, memo.file));
            assert.equal(pdf.subarray(0, 5).toString('latin1'), '%PDF-', memo.file);
            assert.ok(pdf.length < 1_500_000, `${memo.file} : ${pdf.length} octets`);
        }
    });

    test('Numéros uniques, dans l\'ordre, repris par le nom du fichier (admis un par un par .gitignore)', () => {
        const numbers = memos.map((memo) => memo.number);
        const order = new Intl.Collator('fr', { numeric: true }).compare; // 3-2 avant 3-10
        assert.deepEqual(numbers, [...new Set(numbers)].sort(order));
        for (const memo of memos) assert.match(memo.file, new RegExp(`^${memo.number}-[a-z0-9-]+\\.pdf$`));
        assert.match(readFileSync(join(ROOT, '.gitignore'), 'utf8'), /^\*\.pdf\r?$/m, 'les autres PDF restent interdits');
    });

    test('Odyssée : annoncée « sur demande », aucun PDF dans la fiche (livres payants)', () => {
        assert.match(RULE_MEMO_ON_REQUEST.text, /disponibles sur demande/);
        assert.ok(memos.every((memo) => !memo.number.startsWith('5-')));
    });

    test('Titres et résumés courts, vouvoiement, données figées', () => {
        for (const { title, text } of memos) {
            assert.ok(title.trim() && text.trim());
            assert.ok(text.length <= 80, `${title} : ${text.length} caractères`);
        }
        const all = [RULE_MEMO_INTRO, ...memos.map((memo) => memo.text)].join(' ');
        assert.doesNotMatch(all, /(?<!\p{L})(tu|ton|ta|tes)(?!\p{L})/iu);
        assert.ok(Object.isFrozen(RULE_MEMO_GROUPS) && RULE_MEMO_GROUPS.every((group) => Object.isFrozen(group) && Object.isFrozen(group.memos)));
    });
});
