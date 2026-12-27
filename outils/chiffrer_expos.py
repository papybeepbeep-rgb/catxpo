#!/usr/bin/env python3
"""Chiffre la liste des expos de Catxpo pour le dépôt public.

Usage : python3 outils/chiffrer_expos.py <source> shows.enc
  <source> = un fichier .json (tableau des expos) ou un .html qui contient « const SHOWS=[...] »
             (par exemple l'index.html de l'artefact personnel).

Le fichier shows.enc ne peut être lu que par le serveur Cloudflare de Catxpo (clé privée),
qui ne donne les expos qu'aux téléphones en essai ou avec un code valable.
Ce script n'utilise que la clé PUBLIQUE (outils/cle_publique_expos.pem) : il ne permet pas de relire shows.enc.
Dépendance : pip install cryptography
"""
import sys, os, json, base64, gzip, hashlib, datetime
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

src, out = sys.argv[1], sys.argv[2]
txt = open(src, encoding="utf-8").read()
if src.lower().endswith((".html", ".htm")):
    i = txt.index("const SHOWS=") + len("const SHOWS=")
    shows, _ = json.JSONDecoder().raw_decode(txt, i)
else:
    shows = json.loads(txt)
assert isinstance(shows, list) and len(shows) > 20, "liste des expos vide ou invalide"
for s in shows:
    assert isinstance(s, dict) and s.get("k"), "expo sans clé k"
data = json.dumps(shows, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
pub = serialization.load_pem_public_key(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cle_publique_expos.pem"), "rb").read())
key, iv = AESGCM.generate_key(256), os.urandom(12)
enc = {
    "v": 1,
    "n": len(shows),
    "at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ") + "-" + hashlib.sha256(data).hexdigest()[:8],
    "k": base64.b64encode(pub.encrypt(key, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))).decode(),
    "iv": base64.b64encode(iv).decode(),
    "d": base64.b64encode(AESGCM(key).encrypt(iv, data, None)).decode(),
}
json.dump(enc, open(out, "w"), separators=(",", ":"))
print(f"{len(shows)} expos chiffrées -> {out} ({os.path.getsize(out)//1024} Ko), version {enc['at']}")
