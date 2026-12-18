/**
 * TESTS — LIMITES DE LA BASE EN LIGNE (supabase/limits.sql, audit du 18/12/2026)
 * Le script SQL et la fiche disent la même chose : chaque limite a un nom que la fiche reconnaît
 * pour l'expliquer au joueur, le script peut être relancé, et une vraie fiche tient très
 * largement dans la limite de taille.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { friendlyError } from '../js/cloud/sync.js';
import { EXAMPLE_CHARACTERS } from '../js/data/examples.js';

const sql = readFileSync(new URL('../supabase/limits.sql', import.meta.url), 'utf8');

describe('Limites de la base en ligne', () => {
    for (const name of ['characters_data_size', 'characters_name_length', 'characters_limit_per_user']) {
        test(`« ${name} » : posée par le script et expliquée par la fiche`, () => {
            assert.ok(sql.includes(name));
            assert.notEqual(friendlyError({ message: `violates check constraint "${name}"` }), `violates check constraint "${name}"`);
        });
    }

    test('Script relançable : chaque contrainte et le déclencheur sont d\'abord retirés', () => {
        for (const constraint of sql.matchAll(/ADD CONSTRAINT (\w+)/g)) {
            assert.ok(sql.includes(`DROP CONSTRAINT IF EXISTS ${constraint[1]}`), constraint[1]);
        }
        assert.match(sql, /DROP TRIGGER IF EXISTS characters_limit_per_user/);
        assert.match(sql, /CREATE OR REPLACE FUNCTION public\.characters_limit_per_user/);
    });

    test('Un personnage d\'exemple complet pèse bien moins que la limite de 1 Mo', () => {
        const limit = Number(/octet_length\(data::text\) <= (\d+)/.exec(sql)?.[1]);
        assert.equal(limit, 1048576);
        const sizes = EXAMPLE_CHARACTERS.map((example) => Buffer.byteLength(JSON.stringify(example.character), 'utf8'));
        assert.ok(sizes.length > 0);
        assert.ok(Math.max(...sizes) * 20 < limit, `plus lourd : ${Math.max(...sizes)} octets`);
    });
});
