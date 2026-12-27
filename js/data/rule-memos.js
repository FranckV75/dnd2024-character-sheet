// =============================================================================
// RULE-MEMOS.JS (données) - Rubrique « Mémos de règles » du mode d'emploi (js/ui/help.js)
//
// Petites fiches de règles illustrées (PDF de 3 pages A4), à lire ou à télécharger. Les PDF sont
// dans assets/memos/ ; ils sont fabriqués hors du dépôt (dossier « Mémos de règles », à côté de
// Code/) puis copiés ici par son script vers-la-fiche.sh. Seuls PDF admis dans le dépôt
// (.gitignore) : ils résument les règles, ne citent que le texte officiel libre (SRD 5.2.1 en
// français, CC-BY 4.0) et portent sa mention de licence. Jamais un manuel.
// RULE_MEMO_GROUPS : { title, memos } ; un mémo = { number, title, text, file } ; number est cité
// d'un mémo à l'autre (« voir le mémo 2-1 »), il ne change donc pas.
// =============================================================================

/** Dossier des PDF, depuis la page de la fiche */
export const RULE_MEMO_DIR = 'assets/memos/';

/** Phrase en tête de la rubrique */
export const RULE_MEMO_INTRO = "Ces petites fiches illustrées de 3 pages expliquent les règles de D&D 2024, avec un exemple chiffré et la page du manuel sous chaque règle. Touchez un mémo : il s'ouvre à part, ou se télécharge, et votre fiche reste ouverte.";

/** @type {ReadonlyArray<{ title: string, memos: ReadonlyArray<{ number: string, title: string, text: string, file: string }> }>} */
export const RULE_MEMO_GROUPS = Object.freeze([
    {
        title: "Pour toute la table",
        memos: [
            { number: '1-1', title: "Mon tour de jeu", text: "Se déplacer, agir, réagir, et la liste des douze actions.", file: '1-1-mon-tour-de-jeu.pdf' },
            { number: '1-2', title: "Les pièges des anciennes éditions", text: "Treize règles qui ont changé en 2024.", file: '1-2-les-pieges-des-anciennes-editions.pdf' },
            { number: '1-3', title: "Les bottes d'arme", text: "Ce que fait chaque botte, et qui peut s'en servir.", file: '1-3-les-bottes-d-arme.pdf' },
            { number: '1-4', title: "Repos court et repos long", text: "Ce que chaque classe récupère, et quand.", file: '1-4-repos-court-et-repos-long.pdf' },
            { number: '1-5', title: "À 0 point de vie", text: "Jets contre la mort, stabiliser, se relever.", file: '1-5-a-0-point-de-vie.pdf' }
        ]
    },
    {
        title: "La magie",
        memos: [
            { number: '2-1', title: "Un sort préparé, plusieurs lancers", text: "Préparer ses sorts et dépenser ses emplacements, classe par classe.", file: '2-1-un-sort-prepare-plusieurs-lancers.pdf' },
            { number: '2-2', title: "La concentration", text: "Un seul sort à la fois, et ce qui la fait tomber.", file: '2-2-la-concentration.pdf' },
            { number: '2-3', title: "Les sorts sans emplacement", text: "Sorts mineurs, rituels, dons, aptitudes et parchemins.", file: '2-3-les-sorts-sans-emplacement.pdf' }
        ]
    },
    {
        title: "Jouer une classe, niveaux 1 à 6",
        memos: [
            { number: '3-1', title: "Jouer un Barbare", text: "La Rage, la Témérité et la Voie du Zélateur.", file: '3-1-jouer-un-barbare.pdf' },
            { number: '3-2', title: "Jouer un Barde", text: "Inspiration bardique, Expertise, Touche-à-tout et les quatre collèges.", file: '3-2-jouer-un-barde.pdf' },
            { number: '3-3', title: "Jouer un Clerc", text: "Ordre divin, Conduit divin, Calcination et sorts de domaine.", file: '3-3-jouer-un-clerc.pdf' },
            { number: '3-4', title: "Jouer un Druide", text: "Forme sauvage, Compagnon sauvage et les quatre cercles.", file: '3-4-jouer-un-druide.pdf' },
            { number: '3-5', title: "Jouer un Ensorceleur", text: "Sorcellerie innée, points de Sorcellerie et Métamagie.", file: '3-5-jouer-un-ensorceleur.pdf' },
            { number: '3-6', title: "Jouer un Guerrier", text: "Second souffle, Fougue, bottes d'arme et les quatre sous-classes.", file: '3-6-jouer-un-guerrier.pdf' },
            { number: '3-7', title: "Jouer un Magicien", text: "Le grimoire, les sorts préparés et les quatre écoles.", file: '3-7-jouer-un-magicien.pdf' },
            { number: '3-8', title: "Jouer un Moine", text: "Arts martiaux, points de Credo et Frappe étourdissante.", file: '3-8-jouer-un-moine.pdf' },
            { number: '3-9', title: "Jouer un Occultiste", text: "Magie de pacte, Manifestations occultes, Maléfice et Rouerie magique.", file: '3-9-jouer-un-occultiste.pdf' },
            { number: '3-10', title: "Jouer un Paladin", text: "Imposition des mains, Châtiment divin et Conduit divin.", file: '3-10-jouer-un-paladin.pdf' },
            { number: '3-11', title: "Jouer un Rôdeur", text: "Marque du chasseur, bottes d'arme, sorts et compagnon du Belluaire.", file: '3-11-jouer-un-rodeur.pdf' },
            { number: '3-12', title: "Jouer un Roublard", text: "Attaque sournoise, Ruse, Visée appliquée et Frappe malicieuse.", file: '3-12-jouer-un-roublard.pdf' }
        ]
    },
    {
        title: "Les origines",
        memos: [
            { number: '4-1', title: "Les espèces en 2024", text: "Ce que donnent l'espèce et l'historique, et les dix espèces du manuel.", file: '4-1-les-especes-en-2024.pdf' }
        ]
    }
].map((group) => Object.freeze({
    ...group,
    memos: Object.freeze(group.memos.map((memo) => Object.freeze(memo)))
})));

/**
 * Mémos de l'Odyssée : pas dans la fiche (ils résument des livres payants, décision de Franck du
 * 27/12/2026), seulement annoncés.
 */
export const RULE_MEMO_ON_REQUEST = Object.freeze({
    title: "L'Odyssée des Seigneurs Dragons",
    text: "Trois autres mémos sont disponibles sur demande : la Foi, la Renommée, les serments et leurs malédictions."
});
