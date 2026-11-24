"""Ordre de sortie des PR V1.1 en vagues sans fichier commun.

Entrées, dans le dossier passé en argument 1 (commandes à lancer depuis le dépôt) :
- prs-new.tsv : gh pr list --state open --limit 500 --json number,author,baseRefName,
  headRefName,isDraft,mergeable,headRefOid,createdAt,title --jq '.[] | [.number,
  .author.login, .baseRefName, .headRefName, .isDraft, .mergeable, .headRefOid[0:8],
  .createdAt[0:10], .title] | @tsv'
- files/<n> : gh api repos/<owner>/<repo>/pulls/<n>/files --paginate --jq '.[].filename'
- heads.txt : git ls-remote --heads origin, sans le préfixe refs/heads/
- cherry.tsv : n, commits absents de main (git cherry origin/main origin/<tête> | grep -c '^+'),
  commits déjà sur main ('^-'), retard (git rev-list --count origin/<tête>..origin/main)
- conflits.tsv : n, état, tête, fichiers en conflit avec main (séparés par des espaces), titre
Argument 2 : racine du dépôt, pour lire les passations.
Sorties : waves.tsv, waves.md, report.txt.
"""
import re
import sys
from pathlib import Path

V = Path(sys.argv[1])
REPO = Path(sys.argv[2])

# Vague 1 (#623, #624, #625, #622) fusionnée le 24/11 : la numérotation reprend à 2.
DONE_WAVES = 1
FIRST = []
LAST = [121]
CLOSE = {603: "à fermer (décision de O)"}
PO = {331, 471, 169, 469}
# Doublons tranchés par O le 24/11 : #505 et #400 fermées (au profit de #528 et
# #240), retirées des entrées. Aucun doublon ouvert à signaler.
GIVEN_DUPS = {}
OUTSIDE = {631: "hors vagues, juste après #622 (report de la release, décision de O)"}
# Paires vérifiées qui ne sont pas des doublons (530/554 et 466/508 : empilées,
# déjà visibles dans « Dépend de »).
NOTES = {404: "contient #370 et #372 : à mettre à jour depuis main après leur fusion",
         370: "contenue dans #404 : passe avant",
         372: "contenue dans #404 : passe avant",
         635: "contient #633 : passe après",
         189: "sa leçon passe en fichier sous lessons/ à la mise à jour (règle de O du 24/11)"}
FROZEN = "DOCS/engineering/lessons-learned.md"

prs = {}
for line in (V / "prs-new.tsv").read_text(encoding="utf-8").splitlines():
    c = line.split("\t")
    prs[int(c[0])] = dict(n=int(c[0]), author=c[1], base=c[2], head=c[3],
                          draft=c[4] == "true", sha=c[6], created=c[7], title=c[8])

files = {}
for n in prs:
    p = V / "files" / str(n)
    files[n] = set(p.read_text(encoding="utf-8").split()) if p.exists() else set()

heads = set((V / "heads.txt").read_text(encoding="utf-8").split())
conf = {}
for line in (V / "conflits.tsv").read_text(encoding="utf-8").splitlines():
    c = line.split("\t")
    conf[int(c[0])] = c[3].split()

# Session propriétaire : passation qui cite le plus souvent « #n ».
SESS = {"PASSATION.md": "O", "PASSATION-dev-backend.md": "B",
        "PASSATION-dev-frontend.md": "F", "PASSATION-ci-qa.md": "Q",
        "PASSATION-aide-api.md": "aide-api", "PASSATION-innovateur.md": "I"}
texts = {s: (REPO / f).read_text(encoding="utf-8", errors="replace")
         for f, s in SESS.items() if (REPO / f).exists()}
owner = {}
KNOWN = {625: "B", 632: "B", 628: "I", 633: "I", 629: "Q", 634: "Q", 635: "I", 359: "Q"}
for n, pr in prs.items():
    if pr["author"].startswith("app/"):
        owner[n] = "dependabot"
        continue
    if n in KNOWN:
        owner[n] = KNOWN[n]
        continue
    pat = re.compile(r"#%d\b" % n)
    counts = {s: len(pat.findall(t)) for s, t in texts.items()}
    # O cite toutes les PR qu'il répartit : une autre session l'emporte.
    if any(c for s, c in counts.items() if s != "O"):
        counts.pop("O", None)
    best = max(counts.values())
    owner[n] = "?" if best == 0 else "/".join(
        s for s, c in counts.items() if c == best)

# Empilement : base = tête d'une autre PR ouverte.
by_head = {}
for n, pr in prs.items():
    by_head.setdefault(pr["head"], []).append(n)
dep = {}
stale = {}
for n, pr in prs.items():
    if pr["base"] == "main":
        continue
    parents = by_head.get(pr["base"], [])
    if parents:
        dep[n] = parents
    elif pr["base"] not in heads:
        stale[n] = "base supprimée : %s" % pr["base"]
    else:
        stale[n] = "base sans PR ouverte : %s" % pr["base"]

# Doublons : paires données + recouvrement fort des fichiers.
dups = dict(GIVEN_DUPS)
cand = {}
cherry = {}
for line in (V / "cherry.tsv").read_text(encoding="utf-8").splitlines():
    c = line.split("\t")
    cherry[int(c[0])] = (int(c[1]), int(c[3] or 0))
nums = sorted(n for n in prs if len(files[n] - {FROZEN}) >= 2)
for i, a in enumerate(nums):
    fa = files[a] - {FROZEN}
    for b in nums[i + 1:]:
        if b in dep.get(a, []) or a in dep.get(b, []):
            continue
        fb = files[b] - {FROZEN}
        j = len(fa & fb) / len(fa | fb)
        if j >= 0.6 and (a, b) not in dups:
            cand[(a, b)] = "fichiers communs à %d %%" % round(j * 100)

# Exclusions des vagues.
held = {}
for n in prs:
    if n in CLOSE:
        held[n] = CLOSE[n]
    elif n in PO:
        held[n] = "décision du PO"
    elif n in OUTSIDE:
        held[n] = OUTSIDE[n]
    elif not prs[n]["draft"] and n not in LAST:
        held[n] = "hors brouillons (PR prête ou dépendance automatique)"
changed = True
while changed:
    changed = False
    for n, ps in dep.items():
        if n not in held and any(p in held for p in ps):
            held[n] = "dépend de #%s, retenue" % ",".join(
                str(p) for p in ps if p in held)
            changed = True

# Vagues : ordre de priorité, dépendances avant, aucun fichier commun.
order = [n for n in FIRST if n in prs and n not in held]
order += sorted((n for n in prs if n not in held and n not in FIRST
                 and n not in LAST), key=lambda n: (prs[n]["created"], n))
waves = []
wave_of = {}


def place(n, min_wave):
    w = min_wave
    while True:
        if w == len(waves):
            waves.append(dict(prs=[], files=set()))
        if not (files[n] & waves[w]["files"]):
            waves[w]["prs"].append(n)
            waves[w]["files"] |= files[n]
            wave_of[n] = w
            return
        w += 1


pending = list(order)
while pending:
    progressed = False
    for n in list(pending):
        ps = dep.get(n, [])
        if all(p in wave_of for p in ps):
            place(n, max([wave_of[p] + 1 for p in ps] + [0]))
            pending.remove(n)
            progressed = True
    if not progressed:
        for n in pending:
            held[n] = "dépendance circulaire ou introuvable"
        break
for n in LAST:
    if n in prs:
        waves.append(dict(prs=[n], files=files[n]))
        wave_of[n] = len(waves) - 1

# Sorties.
STATE = {}
retarget = {n for n in dep}
with open(V / "waves.tsv", "w", encoding="utf-8") as out:
    out.write("vague\tpr\tsession\tbase\tdepend_de\trecibler\tetat\t"
              "conflit_main\tnb_fichiers\ttitre\n")
    rows = sorted(prs, key=lambda n: (wave_of.get(n, 999), n))
    for n in rows:
        pr = prs[n]
        state = []
        if n in stale:
            state.append("périmée (%s)" % stale[n])
        for (a, b), why in dups.items():
            if n in (a, b):
                state.append("doublon possible de #%d (%s)" % (
                    b if n == a else a, why))
        if n in held:
            state.append("retenue : %s" % held[n])
        if FROZEN in files[n]:
            state.append("ajoute au registre lessons-learned.md")
        if n in NOTES:
            state.append(NOTES[n])
        if cherry.get(n, (1, 0))[0] == 0:
            state.append("contenu déjà sur main")
        STATE[n] = state
        out.write("\t".join([
            str(wave_of[n] + 1 + DONE_WAVES) if n in wave_of else "-", str(n), owner[n],
            pr["base"], ",".join(map(str, dep.get(n, []))) or "-",
            "oui" if n in retarget or n in stale else "non",
            " ; ".join(state) or "-",
            " ".join(conf.get(n, [])) or "-", str(len(files[n])),
            pr["title"]]) + "\n")

with open(V / "report.txt", "w", encoding="utf-8") as out:
    out.write("PR ouvertes : %d ; en vagues : %d ; retenues : %d ; vagues : %d\n"
              % (len(prs), len(wave_of), len(held), len(waves)))
    for i, w in enumerate(waves):
        out.write("vague %d (%d) : %s\n" % (i + 1 + DONE_WAVES, len(w["prs"]),
                  " ".join(map(str, w["prs"]))))
    out.write("empilées : %s\n" % " ".join(
        "%d<-%s" % (n, ",".join(map(str, ps))) for n, ps in sorted(dep.items())))
    out.write("périmées : %s\n" % " ; ".join(
        "%d %s" % (n, s) for n, s in sorted(stale.items())))
    out.write("doublons : %s\n" % " ; ".join(
        "%d/%d %s" % (a, b, w) for (a, b), w in sorted(dups.items())))
    out.write("candidats : %s\n" % " ; ".join(
        "%d/%d %s" % (a, b, w) for (a, b), w in sorted(cand.items())))
    out.write("retenues : %s\n" % " ; ".join(
        "%d %s" % (n, h) for n, h in sorted(held.items())))
    hot = {}
    for n in wave_of:
        for f in files[n]:
            hot[f] = hot.get(f, 0) + 1
    out.write("fichiers chauds : %s\n" % " ; ".join(
        "%s %d" % (f, c) for f, c in sorted(hot.items(), key=lambda x: -x[1])[:12]))

# Tableau markdown, une section par vague.
with open(V / "waves.md", "w", encoding="utf-8", newline="\n") as out:
    for i, w in enumerate(waves):
        out.write("\n### Vague %d (%d PR)\n\n" % (i + 1 + DONE_WAVES, len(w["prs"])))
        out.write("| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |\n")
        out.write("|---|---|---|---|---|---|---|---|\n")
        for n in w["prs"]:
            pr = prs[n]
            title = pr["title"].replace("|", "/")
            out.write("| #%d | %s | %s | %s | %s | %s | %s | %s |\n" % (
                n, owner[n], "main" if pr["base"] == "main" else "`%s`" % pr["base"],
                ", ".join("#%d" % p for p in dep.get(n, [])) or "-",
                "oui" if n in retarget else "non",
                ", ".join("`%s`" % f.split("/")[-1] for f in conf.get(n, [])) or "-",
                " ; ".join(STATE.get(n, [])) or "-", title))
    out.write("\n### PR retenues hors vagues\n\n| PR | Session | Raison | État | Titre |\n|---|---|---|---|---|\n")
    for n in sorted(held):
        out.write("| #%d | %s | %s | %s | %s |\n" % (
            n, owner[n], held[n], " ; ".join(STATE.get(n, [])) or "-",
            prs[n]["title"].replace("|", "/")))
