# Fisher & Paykel

Suivez vos appareils Fisher & Paykel depuis Gladys, via le cloud Fisher & Paykel.

## Configuration

Ouvrez l'onglet **Configuration**, renseignez l'adresse de l'API cloud, l'e-mail et le mot de passe de votre compte Fisher & Paykel, puis enregistrez. L'intervalle de rafraîchissement (60 s minimum) règle la fréquence de lecture du cloud. L'état de la connexion s'affiche à l'écran. L'accès est **uniquement cloud** et fonctionne dans tous les pays.

## Utilisation

Chaque appareil du compte devient un appareil Gladys avec son état (en marche ou non), la porte, le temps restant (minutes) et le cycle en cours. Les appareils sont en lecture seule.

## Scènes et tableaux de bord

**Déclencheurs** : _Cycle terminé_ (variables `name`, `cycle`) et _Appareil hors ligne_ (variable `name`), filtrables par appareil. **Action** : _Rafraîchir les appareils_ lit le cloud immédiatement et renvoie le nombre d'appareils. **Widget** : _Appareils_ liste chaque appareil (en cours avec temps restant, au repos ou hors ligne) avec un bouton de rafraîchissement.

## Limite connue

Fisher & Paykel ne publie pas son API cloud. L'intégration attend les points d'accès décrits dans `src/client.js` ; ils doivent être vérifiés auprès du vrai service.
