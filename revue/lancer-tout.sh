#!/usr/bin/env bash
# Rejoue toute la batterie de revue sur un Routine.html (par défaut : la livraison t_d2113b59).
# Prérequis : node ≥ 20 et un dossier node_modules contenant playwright + @axe-core/playwright
#   (par ex. celui des sources de dev : `npm ci` dans Routine-sources.zip), Chromium de Playwright installé.
# Usage : NODE_PATH=/chemin/node_modules ./lancer-tout.sh [Routine.html] [dossier-coach]
set -u
cd "$(dirname "$0")"
HTML="${1:-/root/.hermes/kanban/attachments/t_d2113b59/Routine.html}"
COACH="${2:-/root/.hermes/kanban/attachments/t_a55dbd06}"
mkdir -p sorties
: > sorties/run-complet.log
rc=0
for s in "01-donnees.cjs $HTML $COACH" "02-navigateur.cjs $HTML" "03-sondes.cjs $HTML" "04-visibilite-axe.cjs $HTML" "05-deux-onglets.cjs $HTML" "06-perf-generateur.cjs $HTML" "07-routines-lancables.cjs $HTML"; do
  echo "=== node $s" | tee -a sorties/run-complet.log
  node $s 2>&1 | tee -a sorties/run-complet.log
  [ "${PIPESTATUS[0]}" -ne 0 ] && rc=1
done
echo; echo "FAIL au total : $(grep -c '^FAIL' sorties/run-complet.log)  /  PASS : $(grep -c '^PASS' sorties/run-complet.log)" | tee -a sorties/run-complet.log
exit $rc
