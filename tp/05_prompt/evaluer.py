#!/usr/bin/env python3
"""Atelier de la seance 5 : mesurer un prompt de classification.

Vous ne modifiez QUE la constante CONSIGNE. Tout le reste est l'instrument de
mesure : y toucher fausserait la comparaison.

    python3 tp/05_prompt/evaluer.py

Jumeau exact de evaluer.mjs : meme jeu de cas, meme score.
"""
import json
import os
import pathlib
import sys
import urllib.request

BASE = os.environ.get("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
MODELE = os.environ.get("MODEL_BASE", "qwen2.5:3b")
CAS = json.loads((pathlib.Path(__file__).parent / "cas.json").read_text(encoding="utf-8"))

# =====================================================================
# LA SEULE CHOSE QUE VOUS MODIFIEZ
# =====================================================================
CONSIGNE = """Tu es un système de classification de tickets de support client. Réponds uniquement par un objet JSON, sans texte autour, avec deux clés : "urgence" (1, 2 ou 3) et "categorie" ("compte", "livraison" ou "paiement").

Urgence :
3 = perte ou blocage DÉJÀ SUBI (argent perdu, accès compromis, colis perdu/ouvert/manquant/marqué livré mais non reçu, ou urgence explicitement dite par le client).
2 = gêne réelle déjà constatée sans perte (ex : retard effectif sur une commande précise, souci technique concret empêchant une action comme se connecter ou valider un mot de passe, même sans mot d'urgence), OU demande d'action irréversible sur le compte (résiliation), OU bug technique ponctuel et contournable.
1 = simple question générale, information, ou changement de préférence sans souci en cours.

Catégorie :
compte = connexion, mot de passe, données, résiliation, et tout réglage du profil (y compris l'adresse par défaut pour les futures commandes).
livraison = problème sur une commande précise déjà en cours (délai, transporteur, adresse de CETTE commande).
paiement = carte, facture, prélèvement, remboursement, et moyens de paiement acceptés (virement, etc.).

Exemples (cas ambigus uniquement) :
Ticket : "Je n'arrive plus à me connecter, le lien de réinitialisation ne marche pas." -> {"urgence": 2, "categorie": "compte"}
Ticket : "Le mot de passe que je viens de créer n'est pas accepté." -> {"urgence": 2, "categorie": "compte"}
Ticket : "Je reçois les emails de quelqu'un d'autre sur mon compte." -> {"urgence": 3, "categorie": "compte"}
Ticket : "Je souhaite supprimer définitivement mon compte." -> {"urgence": 2, "categorie": "compte"}
Ticket : "Cela fait trois semaines que j'attends le remboursement promis." -> {"urgence": 3, "categorie": "paiement"}
Ticket : "Le suivi indique livré mais je n'ai rien reçu." -> {"urgence": 3, "categorie": "livraison"}
Ticket : "Je n'ai toujours pas reçu mon colis commandé il y a 12 jours." -> {"urgence": 2, "categorie": "livraison"}
Ticket : "Je voudrais recevoir mes commandes à mon adresse professionnelle désormais." -> {"urgence": 1, "categorie": "compte"}

Classe uniquement le ticket suivant, en JSON strict."""
# =================================================================


def classer(texte):
    charge = json.dumps({
        "model": MODELE,
        "temperature": 0,
        "max_tokens": 80,
        "messages": [{"role": "system", "content": CONSIGNE},
                     {"role": "user", "content": texte}],
    }).encode()
    requete = urllib.request.Request(
        f"{BASE}/v1/chat/completions", data=charge,
        headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(requete, timeout=60) as reponse:
        brut = json.loads(reponse.read())["choices"][0]["message"]["content"]
    debut, fin = brut.find("{"), brut.rfind("}")
    if debut == -1 or fin == -1:
        return None
    try:
        return json.loads(brut[debut:fin + 1])
    except json.JSONDecodeError:
        return None


def main():
    total = len(CAS["cas"])
    formes, categories, urgences = 0, 0, 0
    print(f"modele : {MODELE}   cas : {total}\n")
    for i, cas in enumerate(CAS["cas"], 1):
        obtenu = classer(cas["texte"])
        if obtenu is None:
            print(f"  {i:2d}. JSON illisible          <- {cas['texte'][:44]}")
            continue
        formes += 1
        bonne_categorie = obtenu.get("categorie") == cas["categorie"]
        bonne_urgence = obtenu.get("urgence") == cas["urgence"]
        categories += bonne_categorie
        urgences += bonne_urgence
        marque = "ok " if bonne_categorie and bonne_urgence else "   "
        print(f"  {i:2d}. {marque} attendu {cas['categorie']}/{cas['urgence']}"
              f"  obtenu {obtenu.get('categorie')}/{obtenu.get('urgence')}")

    print(f"\n  JSON valide  : {formes}/{total}  ({100 * formes // total} %)")
    print(f"  Categorie    : {categories}/{total}  ({100 * categories // total} %)")
    print(f"  Urgence      : {urgences}/{total}  ({100 * urgences // total} %)")
    print("\nNotez ce score, modifiez CONSIGNE, relancez. Gardez la trace de "
          "chaque version : elle est demandee au CC2.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
