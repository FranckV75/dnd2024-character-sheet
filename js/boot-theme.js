// =============================================================================
// BOOT-THEME.JS - Thème mémorisé posé avant le premier affichage
// Script classique (pas un module) chargé dans <head> avant les feuilles de style :
// en thème sombre, la page ne s'affiche plus d'abord en clair le temps que
// js/ui/theme.js (module, chargé plus tard) applique le thème. Même clé que theme.js.
// Animations coupées par le joueur (bouton « Animations », js/ui/motion-pref.js) : posé ici
// aussi, pour que l'ouverture de la page ne s'anime pas avant que les modules soient chargés.
// Mises à jour (js/ui/update.js) : la liste des fichiers à redemander au site est celle que le
// navigateur a notée au chargement, qu'il limite à 250 par défaut. La page en charge déjà plus de
// 200 : la limite est relevée ici, avant tout fichier, pour qu'aucun ne soit oublié (un fichier
// oublié pourrait mêler ancien et nouveau code après une mise à jour).
// =============================================================================

{
    const RESOURCE_BUFFER_SIZE = 1000;
    try {
        performance.setResourceTimingBufferSize?.(RESOURCE_BUFFER_SIZE);
    } catch {
        // Navigateur sans cette possibilité : limite par défaut (250)
    }
}

try {
    const theme = localStorage.getItem('dd2024_theme');
    if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
    if (localStorage.getItem('dd2024_motion') === 'off') document.documentElement.dataset.animations = 'off';
} catch {
    // Stockage indisponible : theme.js appliquera le thème clair par défaut
}
