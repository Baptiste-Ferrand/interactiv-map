#!/usr/bin/env bash
# Vérifie qu'une image démarre et sert correctement le site.
# Usage : bash docker/smoke-test.sh IMAGE [PLATEFORME]
set -euo pipefail

image=${1:?Usage : bash docker/smoke-test.sh IMAGE [PLATEFORME]}
plateforme=${2:-}

conteneur=$(docker run --detach --publish 127.0.0.1::8080 \
  --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges:true \
  ${plateforme:+--platform "$plateforme"} "$image")
terminer() {
  [[ $1 -eq 0 ]] || docker logs --tail 20 "$conteneur" >&2
  docker rm --force "$conteneur" >/dev/null
}
trap 'terminer $?' EXIT

site="http://$(docker port "$conteneur" 8080/tcp | head -n 1)"
for _ in $(seq 60); do
  curl --silent --fail --output /dev/null "$site/healthz" && break
  sleep 0.5
done

verifier() { # description, valeur obtenue, motif attendu
  if [[ $2 =~ $3 ]]; then echo "ok   $1"; else echo "KO   $1 : « $2 »" >&2; exit 1; fi
}
statut() { curl --silent --output /dev/null --write-out '%{http_code}' "$site$1"; }
entete() { curl --silent --compressed --dump-header - --output /dev/null "$site$1" | tr -d '\r' | sed -n "s/^$2: //Ip"; }

page=$(curl --silent --fail "$site/")
script=$(grep --only-matching --max-count=1 '/static/index-[^"]*\.js' <<<"$page")

verifier 'architecture' "$(docker exec "$conteneur" uname -m)" "$(
  case $plateforme in *arm64*) echo aarch64 ;; *amd64*) echo x86_64 ;; *) echo . ;; esac
)"
verifier 'utilisateur non root' "$(docker exec "$conteneur" id -u)" '^[1-9]'
verifier 'accueil' "$page" '<div id="root">'
verifier 'accès direct à une fiche' "$(statut /unites/demo-unite-01)" '^200$'
verifier 'fichier absent' "$(statut /static/absent.js)" '^404$'
verifier 'script servi' "$(entete "$script" content-type)" 'javascript'
verifier 'compression' "$(entete "$script" content-encoding)" '^gzip$'
verifier 'cache long des fichiers versionnés' "$(entete "$script" cache-control)" 'immutable'
verifier 'page toujours revalidée' "$(entete / cache-control)" '^no-cache$'
verifier 'politique de sécurité' "$(entete /communes/01032 content-security-policy)" "default-src 'none'"
