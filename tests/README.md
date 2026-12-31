# Reproduction des contrôles

Utiliser Node 24 depuis la racine, puis exécuter les commandes suivantes. Le chemin de Chrome peut être indiqué avec la variable CHROME. La suite écran utilise un serveur local, démarré dans un terminal séparé avec `python3 -m http.server 8421`. Les tests écrivent les captures temporaires sous /tmp.

```sh
node build.cjs
node tests/core.cjs
REPORT=/tmp/tour-reports node tests/metrics.cjs
npm install --no-save --no-package-lock playwright@1.62.1 typescript
npx tsc --strict false --allowJs --checkJs --noEmit --target es2022 --lib es2022,dom,dom.iterable docs/rules.js docs/progress.js docs/sim.js docs/save.js docs/story.js docs/art.js docs/view.js docs/boot.js
node tests/storage.cjs
node tests/screen.cjs
```

Le banc rejoue les sources distribuées, sans modifier l’état initial. Les états ciblés des tests unitaires et graphiques sont exclus de toutes les durées. Les rapports locaux contiennent les événements, les états aux changements significatifs, les temps par segment, les fenêtres fixes, les comptes glissants à la seconde et les résultats comparés. Aucun état de joueur ne circule en réseau.

## Hypothèses

Trois graines déterministes, 361, 7281 et 93031. Les premières actions manuelles sont espacées de deux secondes, puis le script cesse la production manuelle. Les échéances sont traitées immédiatement. Les profils observent chaque nouveau lot et disposent d’une fréquence maximale de réévaluation. Ils ne cliquent que si le réglage choisi varie ou si un investissement est abordable.

- Normal, révision toutes les dix secondes, couverture des besoins et dépenses graduelles.
- Rapide, trois secondes, essai de combinaisons supplémentaires et réinvestissement ciblé.
- Sprint, chaque seconde, arbitrage du prochain geste compris. Recherche heuristique, sans garantie d’optimalité.
- Auto, douze secondes, priorité aux délégations.
- Curieux, quinze secondes, observations facultatives et investissements différents.
- Naïf, cinq secondes, achats sans arbitrage d’allocation.
- Interrompu, profil normal avec cinq absences d’une heure. Les durées actives et les absences sont comptées séparément.

Un lot renouvelé compte une fois si le choix de répartition du risque change effectivement la production. Les seuils de dépense, les saturations et les changements de sens ouvrent des occasions supplémentaires jusqu’à leur résolution ou expiration. La durée sans alternative identifiée est évaluée séparément chaque seconde à partir des cibles non remplies, d’une autre allocation possible ou d’une dépense ayant un effet. Des choix narratifs ou à long terme peuvent rester possibles. Le premier geste est disponible immédiatement et ne coûte aucun temps de simulation. Les deux secondes entre gestes manuels ne sont pas un verrou du jeu.

Une rafale visant la même famille de commandes à un instant donné est regroupée. Les lectures, validations et automatismes sont exclus. Ce regroupement et ces occasions sont des indicateurs de simulation, sans interprétation en nombre de décisions humaines. Les intervalles entre commandes peuvent dépasser une minute même quand des arbitrages restent disponibles.

Chaque essai comparatif part d’une copie du même état au démarrage, après délégation ou en régime établi. Le critère fixé est un gain de 5 % de progression utile par seconde face aux réglages figés et aux achats naïfs, sur cinq minutes au plus ou jusqu’au même jalon. Les trois branches utilisent le même calendrier, sans production manuelle.

## Comparaison des trente premières minutes

Parcours normal, graine 361. Le relevé de référence est celui fourni dans la demande, limité à trente minutes virtuelles. Les médianes sont en secondes, entre commandes brutes acceptées.

| Minutes | Commandes du jeu | Référence | Médiane du jeu | Référence |
| --- | ---: | ---: | ---: | ---: |
| 0–10 | 54 | 41 | 8 | 14 |
| 10–20 | 50 | 26 | 10 | 16 |
| 20–30 | 40 | 20 | 10 | 34 |
| Ensemble | 144 | 87 | 10 | 17 |

Cinq actions de production contre 38, aucune navigation dans les deux cas. Le 90e centile des intervalles atteint 30 secondes contre 38 et le maximum 70 contre 52. Le script réexamine souvent l’allocation et cumule parfois plusieurs réglages instantanés. La médiane reflète aussi sa fréquence d’observation. Ces valeurs ne prédisent ni une durée humaine ni la suite du jeu de référence.
