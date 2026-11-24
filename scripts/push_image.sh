#!/usr/bin/env bash
# Transfert reprenable d'une image Docker vers un hôte distant, par ssh, sans registre.
#
# Usage :
#   PUSH_SSH_TARGET=<utilisateur@hôte> scripts/push_image.sh <image locale> <tag distant> \
#     <dossier de travail local> <dossier distant>
#
# Réglages (variables d'environnement, aucun hôte ni clé codé en dur) :
#   PUSH_SSH_TARGET      obligatoire : destination ssh (alias de ~/.ssh/config ou utilisateur@hôte)
#   PUSH_SSH_KEY         facultatif : clé privée à utiliser (IdentitiesOnly)
#   PUSH_REMOTE_DOCKER   commande docker sur l'hôte distant (défaut : « sudo docker »)
#   PUSH_CHUNK           taille des morceaux (défaut : 40M)
#
# 1. Si le dernier transfert réussi a posé cette image locale sous le tag distant, et que le tag
#    n'a pas bougé depuis, rien n'est envoyé (no-op).
# 2. Sinon, l'archive (docker save | gzip) est découpée ; le découpage est refait si l'id de
#    l'image locale a changé depuis le dernier essai. Chaque morceau n'est envoyé que s'il
#    manque ou si sa taille diffère : un transfert interrompu reprend où il s'était arrêté.
# 3. Sur l'hôte : somme de contrôle, docker load, puis le tag distant pointe sur la nouvelle
#    image. L'ancienne image de ce tag est supprimée par son id (docker rmi nominatif, jamais
#    de prune) si aucun conteneur ne l'utilise ; sinon le script affiche la commande à lancer
#    après le redémarrage des conteneurs.
set -euo pipefail

die() { echo "ERREUR : $1" >&2; exit 1; }

[ $# -eq 4 ] || die "usage : PUSH_SSH_TARGET=<hôte> $0 <image locale> <tag distant> <dossier de travail local> <dossier distant>"
IMAGE="$1"; REMOTE_TAG="$2"; WORK="$3"; RDIR="$4"
TARGET="${PUSH_SSH_TARGET:-}"
[ -n "$TARGET" ] || die "PUSH_SSH_TARGET n'est pas défini (destination ssh, par exemple un alias de ~/.ssh/config)"
RDOCKER="${PUSH_REMOTE_DOCKER:-sudo docker}"
CHUNK="${PUSH_CHUNK:-40M}"

OPTS=(-o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=15 -o ServerAliveCountMax=4)
[ -n "${PUSH_SSH_KEY:-}" ] && OPTS+=(-o IdentitiesOnly=yes -i "$PUSH_SSH_KEY")

# Les arguments passent par printf %q : ssh recolle la commande en une seule chaîne.
# shellcheck disable=SC2029 # développement local voulu : la chaîne est déjà échappée
remote() { ssh "${OPTS[@]}" "$TARGET" "$(printf '%q ' "$@")"; }

LOCAL_ID="$(docker image inspect -f '{{.Id}}' "$IMAGE" 2>/dev/null)" || die "image locale introuvable : $IMAGE"
# L'id diffère selon le magasin d'images (containerd ou overlay2) : on compare donc à la trace
# « <id local> <id distant> » laissée par le dernier transfert réussi, et à l'id actuel du tag.
# shellcheck disable=SC2086 # « sudo docker » : deux mots voulus
REMOTE_ID="$(remote $RDOCKER image inspect -f '{{.Id}}' "$REMOTE_TAG" 2>/dev/null || true)"
PUSHED="$(remote cat "$RDIR/pushed" 2>/dev/null || true)"
if [ -n "$REMOTE_ID" ] && [ "$PUSHED" = "$LOCAL_ID $REMOTE_ID" ]; then
  echo "rien à envoyer : $REMOTE_TAG est déjà l'image locale $LOCAL_ID"
  exit 0
fi

mkdir -p "$WORK/parts"
if [ "$(cat "$WORK/image.id" 2>/dev/null || true)" != "$LOCAL_ID" ]; then
  rm -f "$WORK"/parts/p.* "$WORK/image.sha256" "$WORK/image.id"
  docker save "$IMAGE" | gzip -1 >"$WORK/image.tar.gz" || die "docker save a échoué pour $IMAGE"
  (cd "$WORK" && sha256sum image.tar.gz | cut -d' ' -f1 >image.sha256 &&
    split -b "$CHUNK" -d -a 4 image.tar.gz parts/p. && rm image.tar.gz)
  echo "$LOCAL_ID" >"$WORK/image.id"
fi
SUM="$(cat "$WORK/image.sha256")"
N="$(find "$WORK/parts" -name 'p.*' | wc -l)"
echo "morceaux : $N"

remote mkdir -p "$RDIR/parts" || die "connexion ssh impossible vers $TARGET"
for f in "$WORK"/parts/p.*; do
  b="$(basename "$f")"; sz="$(stat -c %s "$f")"; ok=0
  for _ in 1 2 3 4 5 6 7 8; do
    rsz="$(remote stat -c %s "$RDIR/parts/$b" 2>/dev/null || echo 0)"
    if [ "$rsz" = "$sz" ]; then ok=1; break; fi
    scp -q "${OPTS[@]}" "$f" "$TARGET:$RDIR/parts/$b" 2>/dev/null || sleep 10
  done
  [ "$ok" = 1 ] || die "morceau $b non transféré après 8 essais"
  case "$b" in *0 | *5) echo "envoyé $b / $N" ;; esac
done

# Le script distant arrive sur l'entrée standard (heredoc protégé) : aucun $ n'est développé
# localement ; les valeurs passent en arguments positionnels.
# shellcheck disable=SC2029
ssh "${OPTS[@]}" "$TARGET" "bash -s -- $(printf '%q ' "$RDIR" "$SUM" "$IMAGE" "$REMOTE_TAG" "$RDOCKER" "$LOCAL_ID")" <<'REMOTE' ||
set -euo pipefail
RDIR="$1"; SUM="$2"; IMAGE="$3"; REMOTE_TAG="$4"; read -r -a D <<<"$5"; LOCAL_ID="$6"
cd "$RDIR"
[ "$(cat parts/p.* | sha256sum | cut -d' ' -f1)" = "$SUM" ] || { echo "somme de contrôle invalide sur l'hôte" >&2; exit 1; }
OLD="$("${D[@]}" image inspect -f '{{.Id}}' "$REMOTE_TAG" 2>/dev/null || true)"
cat parts/p.* | gunzip | "${D[@]}" load >/dev/null
if [ "$IMAGE" != "$REMOTE_TAG" ]; then
  "${D[@]}" tag "$IMAGE" "$REMOTE_TAG"
  "${D[@]}" rmi "$IMAGE" >/dev/null # retire seulement ce nom : l'image reste sous $REMOTE_TAG
fi
NEW="$("${D[@]}" image inspect -f '{{.Id}}' "$REMOTE_TAG")"
rm -rf parts
echo "$LOCAL_ID $NEW" >pushed
echo "chargée : $REMOTE_TAG = $NEW"
if [ -n "$OLD" ] && [ "$OLD" != "$NEW" ]; then
  users="$("${D[@]}" ps -a -q --filter "ancestor=$OLD")"
  if [ -z "$users" ]; then
    if "${D[@]}" rmi "$OLD" >/dev/null 2>&1; then
      echo "ancienne image supprimée : $OLD"
    else
      echo "ancienne image $OLD conservée : un autre nom la désigne encore"
    fi
  else
    echo "ancienne image $OLD encore utilisée ; après redémarrage des conteneurs : docker rmi $OLD"
  fi
fi
REMOTE
  die "chargement sur l'hôte en échec (morceaux conservés pour reprendre)"

rm -rf "$WORK/parts" "$WORK/image.sha256" "$WORK/image.id"
echo "TRANSFERT_OK"
