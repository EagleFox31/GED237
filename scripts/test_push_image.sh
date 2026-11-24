#!/usr/bin/env bash
# Test de scripts/push_image.sh avec de faux « docker », « ssh » et « scp » : aucun démon,
# aucun réseau. Le « distant » est un dossier local ; chaque côté a son propre magasin.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCRIPT="$ROOT/scripts/push_image.sh"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
export FIX="$T/fix"
fail() { echo "TEST EN ÉCHEC : $1" >&2; [ -f "$T/out" ] && sed 's/^/  | /' "$T/out" >&2; exit 1; }

mkdir -p "$T/bin"
cat >"$T/bin/docker" <<'FAKE'
#!/usr/bin/env bash
# Faux docker : $FIX/<côté>/tags/<tag> contient l'id ; « save » écrit « IMG <id> <tag> » + remplissage.
S="$FIX/${FAKE_SIDE:-local}"; mkdir -p "$S/tags"
key() { printf '%s' "${1//[\/:]/_}"; }
echo "${FAKE_SIDE:-local} $*" >>"$FIX/calls"
case "$1" in
  image) f="$S/tags/$(key "${!#}")"; [ -f "$f" ] && cat "$f" || exit 1 ;;
  save) printf 'IMG %s %s\n' "$(cat "$S/tags/$(key "$2")")" "$2"; head -c 3000 /dev/urandom ;;
  load)
    [ -f "$FIX/load_fails" ] && { cat >/dev/null; echo "Error: no space left on device" >&2; exit 1; }
    read -r _ id tag; cat >/dev/null; echo "$id" >"$S/tags/$(key "$tag")" ;;
  tag) cp "$S/tags/$(key "$2")" "$S/tags/$(key "$3")" ;;
  rmi)
    if [ -f "$S/tags/$(key "$2")" ]; then rm "$S/tags/$(key "$2")"
    elif grep -rqx -- "$2" "$S/tags"; then echo "conflict: image is referenced" >&2; exit 1
    else echo "$2" >>"$S/removed"; fi ;;
  ps) grep -qx -- "${5#ancestor=}" "$FIX/used" 2>/dev/null && echo c0ffee || true ;;
  *) exit 1 ;;
esac
FAKE
cat >"$T/bin/ssh" <<'FAKE'
#!/usr/bin/env bash
# Faux ssh : ignore les options et l'hôte, exécute la commande côté « distant ».
while [ $# -gt 0 ]; do case "$1" in -o | -i) shift 2 ;; -*) shift ;; *) shift; break ;; esac; done
echo ssh >>"$FIX/net"
FAKE_SIDE=remote exec bash -c "$*"
FAKE
cat >"$T/bin/scp" <<'FAKE'
#!/usr/bin/env bash
# Faux scp : la destination « hôte:chemin » devient un chemin local.
args=(); while [ $# -gt 0 ]; do case "$1" in -o | -i) shift 2 ;; -*) shift ;; *) args+=("$1"); shift ;; esac; done
echo scp >>"$FIX/net"
cp "${args[0]}" "${args[1]#*:}"
FAKE
chmod +x "$T/bin/"*

NEW=sha256:1111111111111111111111111111111111111111111111111111111111111111
OLD=sha256:2222222222222222222222222222222222222222222222222222222222222222
OTHER=sha256:3333333333333333333333333333333333333333333333333333333333333333

mk() { # mk : image locale « app:candidate » = NEW ; tag distant « app:prod » = OLD
  rm -rf "$FIX"; mkdir -p "$FIX/local/tags" "$FIX/remote/tags"; : >"$FIX/calls"; : >"$FIX/net"
  echo "$NEW" >"$FIX/local/tags/app_candidate"; echo "$OLD" >"$FIX/remote/tags/app_prod"
}
run() { # run <code attendu> <libellé> <motif attendu> [image] [tag distant]
  local rc=0
  PATH="$T/bin:$PATH" PUSH_SSH_TARGET=hote-test PUSH_REMOTE_DOCKER=docker PUSH_CHUNK=1000 \
    bash "$SCRIPT" "${4:-app:candidate}" "${5:-app:prod}" "$FIX/work" "$FIX/rdir" >"$T/out" 2>&1 || rc=$?
  [ "$rc" = "$1" ] || fail "$2 (code $rc, attendu $1)"
  grep -q -- "$3" "$T/out" || fail "$2 (sortie sans « $3 »)"
}
scps() { grep -c '^scp$' "$FIX/net" || true; }
remote_tag() { cat "$FIX/remote/tags/$1"; }

mk
run 0 "premier transfert" "TRANSFERT_OK"
[ "$(remote_tag app_prod)" = "$NEW" ] || fail "le tag distant ne pointe pas sur la nouvelle image"
[ ! -f "$FIX/remote/tags/app_candidate" ] || fail "le nom local est resté sur l'hôte"
grep -qx "$OLD" "$FIX/remote/removed" || fail "l'ancienne image n'a pas été supprimée par son id"
grep -q "ancienne image supprimée : $OLD" "$T/out" || fail "suppression de l'ancienne image non annoncée"
[ ! -d "$FIX/work/parts" ] && [ ! -d "$FIX/rdir/parts" ] || fail "morceaux restés après succès"
! grep -q prune "$FIX/calls" || fail "prune appelé"

: >"$FIX/calls"; : >"$FIX/net"
run 0 "second transfert identique" "rien à envoyer"
[ "$(scps)" = 0 ] || fail "second transfert : $(scps) scp, attendu 0"
! grep -qE "local save|remote (load|rmi)" "$FIX/calls" || fail "second transfert : écriture alors que rien n'a changé"

mk; echo "$OLD" >"$FIX/used"
run 0 "ancienne image encore utilisée" "encore utilisée ; après redémarrage des conteneurs : docker rmi $OLD"
[ ! -f "$FIX/remote/removed" ] || fail "image en service supprimée"

mk; echo "$OLD" >"$FIX/remote/tags/app_old_alias"
run 0 "ancienne image désignée par un autre nom" "conservée : un autre nom la désigne encore"

mk; : >"$FIX/load_fails"
run 1 "chargement en échec" "morceaux conservés pour reprendre"
n="$(scps)"; [ "$n" -ge 3 ] || fail "premier essai : $n scp, attendu au moins 3 morceaux"
rm "$FIX/load_fails"; : >"$FIX/net"; : >"$FIX/calls"
run 0 "reprise après échec" "TRANSFERT_OK"
[ "$(scps)" = 0 ] || fail "reprise : $(scps) morceaux renvoyés, attendu 0"
! grep -q "local save" "$FIX/calls" || fail "reprise : archive refaite alors que l'image n'a pas changé"

mk; mkdir -p "$FIX/work/parts"; echo "$OTHER" >"$FIX/work/image.id"; echo périmé >"$FIX/work/parts/p.0000"
run 0 "découpage périmé" "TRANSFERT_OK"
grep -q "local save" "$FIX/calls" || fail "découpage d'une autre image réutilisé"
[ "$(remote_tag app_prod)" = "$NEW" ] || fail "découpage périmé : mauvaise image chargée"

mk; echo "$NEW" >"$FIX/local/tags/app_prod"
run 0 "même nom local et distant" "TRANSFERT_OK" app:prod app:prod
[ "$(remote_tag app_prod)" = "$NEW" ] || fail "même nom : l'image chargée a été retirée"

mk
rc=0; PATH="$T/bin:$PATH" bash "$SCRIPT" app:candidate app:prod "$FIX/work" "$FIX/rdir" >"$T/out" 2>&1 || rc=$?
[ "$rc" = 1 ] && grep -q "PUSH_SSH_TARGET n'est pas défini" "$T/out" || fail "hôte non défini accepté"

echo "OK : push_image.sh (transfert, no-op, reprise, ancienne image)"
