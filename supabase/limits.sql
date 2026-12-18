-- =============================================================================
-- Limites de la table 'characters' (audit du 18/12/2026, décision de Franck)
-- À lancer une fois dans le SQL Editor de la console Supabase ; peut être relancé sans risque.
--
-- L'inscription reste ouverte (d'autres joueurs peuvent créer leur compte) : ces limites
-- empêchent qu'un compte remplisse la base gratuite (500 Mo) et bloque tout le monde.
--  1. une fiche pèse au plus 1 Mo (une vraie fiche de Korgul : environ 12 Ko ; les images
--     importées de l'appareil restent sur l'appareil, js/rules/gallery.js portableBackground) ;
--  2. une fiche est un objet JSON ;
--  3. un nom de fiche fait de 1 à 120 caractères ;
--  4. un compte a au plus 50 fiches.
-- La fiche explique ces refus au joueur (js/cloud/sync.js friendlyError) ; elle reste toujours
-- enregistrée dans le navigateur.
--
-- Supabase avertit d'« opérations destructives » (à cause des DROP … IF EXISTS) : c'est normal, ils
-- ne retirent que les limites de ce script pour les reposer ; aucune fiche n'est touchée.
-- Lancé par Franck le 18/12/2026 (contrôle du point 5 : 0 ligne).
--
-- NOT VALID : les fiches déjà en ligne ne sont pas contrôlées (le script ne peut pas échouer à
-- cause d'elles) ; chaque nouvel enregistrement l'est. Le contrôle du point 5 doit rendre 0 ligne.
-- =============================================================================

-- 1. Taille d'une fiche : 1 Mo au plus
ALTER TABLE characters DROP CONSTRAINT IF EXISTS characters_data_size;
ALTER TABLE characters ADD CONSTRAINT characters_data_size
    CHECK (octet_length(data::text) <= 1048576) NOT VALID;

-- 2. La fiche est un objet JSON (jamais un texte, un nombre ou une liste)
ALTER TABLE characters DROP CONSTRAINT IF EXISTS characters_data_object;
ALTER TABLE characters ADD CONSTRAINT characters_data_object
    CHECK (jsonb_typeof(data::jsonb) = 'object') NOT VALID;

-- 3. Nom de la fiche : 1 à 120 caractères
ALTER TABLE characters DROP CONSTRAINT IF EXISTS characters_name_length;
ALTER TABLE characters ADD CONSTRAINT characters_name_length
    CHECK (char_length(name) BETWEEN 1 AND 120) NOT VALID;

-- 4. Au plus 50 fiches par compte (contrôlé à chaque création de fiche)
CREATE OR REPLACE FUNCTION public.characters_limit_per_user()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF (SELECT count(*) FROM public.characters WHERE user_id = NEW.user_id) >= 50 THEN
        RAISE EXCEPTION 'characters_limit_per_user: 50 fiches par compte au plus'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS characters_limit_per_user ON characters;
CREATE TRIGGER characters_limit_per_user
    BEFORE INSERT ON characters
    FOR EACH ROW EXECUTE FUNCTION public.characters_limit_per_user();

-- 5. Contrôle : fiches déjà en ligne qui dépassent une limite (doit rendre 0 ligne)
SELECT user_id, name, octet_length(data::text) AS taille_octets
FROM characters
WHERE octet_length(data::text) > 1048576
   OR jsonb_typeof(data::jsonb) <> 'object'
   OR char_length(name) NOT BETWEEN 1 AND 120
   OR user_id IN (SELECT user_id FROM characters GROUP BY user_id HAVING count(*) > 50);
