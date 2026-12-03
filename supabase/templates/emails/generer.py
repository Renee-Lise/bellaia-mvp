"""Génère les 13 modèles d'e-mails Supabase Auth en français (Bellaïa). Usage : python3 generer.py
Mise en page en tableaux et styles en ligne (Gmail, Outlook, Apple Mail). Variables officielles Supabase (Go templates).
Aucun secret, aucune donnée personnelle. À coller dans Authentication → Emails (Templates / Security notifications)."""
import html, pathlib

NUIT, OR, BLANC, ROSE, TEXTE, DOUX = "#0f1b33", "#c9a96e", "#ffffff", "#f6e3e0", "#1d2433", "#5b6170"

def page(titre, intro, corps, bouton=None, url=None, code=False, securite=False):
    btn = ""
    if bouton and url:
        btn = f'''<tr><td align="center" style="padding:8px 32px 24px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="{OR}" style="border-radius:8px">
<a href="{url}" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:{NUIT};text-decoration:none;border-radius:8px">{bouton}</a>
</td></tr></table></td></tr>
<tr><td style="padding:0 32px 16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:{DOUX}">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br><a href="{url}" style="color:{NUIT};word-break:break-all">{url}</a></td></tr>'''
    otp = f'''<tr><td align="center" style="padding:0 32px 24px"><div style="display:inline-block;padding:12px 24px;background:{ROSE};border-radius:8px;font-family:'Courier New',monospace;font-size:28px;letter-spacing:6px;font-weight:bold;color:{NUIT}">{{{{ .Token }}}}</div></td></tr>''' if code else ""
    alerte = f'''<tr><td style="padding:0 32px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:{ROSE};border-radius:8px;padding:14px 16px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:21px;color:{TEXTE}"><b>Ce n'est pas vous ?</b> Changez immédiatement votre mot de passe depuis la page de connexion (« Mot de passe oublié ») et prévenez-nous en répondant à cet e-mail. Bellaïa ne vous demandera jamais votre mot de passe ni un code par e-mail ou par téléphone.</td></tr></table></td></tr>''' if securite else ""
    return f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>{html.escape(titre)}</title></head>
<body style="margin:0;padding:0;background:{ROSE}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{ROSE}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:{BLANC};border-radius:14px;overflow:hidden">
<tr><td style="background:{NUIT};padding:22px 32px;font-family:Georgia,'Times New Roman',serif;font-size:24px;color:{OR};letter-spacing:1px">Bellaïa</td></tr>
<tr><td style="height:3px;background:{OR};font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:28px 32px 8px;font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:28px;color:{NUIT}">{titre}</td></tr>
<tr><td style="padding:0 32px 16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:23px;color:{TEXTE}">{intro}</td></tr>
{otp}{btn}
<tr><td style="padding:0 32px 20px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:21px;color:{DOUX}">{corps}</td></tr>
{alerte}
<tr><td style="background:{NUIT};padding:18px 32px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#c9cfdb">Message automatique de Bellaïa, envoyé à {{{{ .Email }}}}. Ne transférez pas cet e-mail : ses liens sont personnels.</td></tr>
</table></td></tr></table></body></html>
'''

LIEN = "Ce lien est personnel, à usage unique et expire rapidement. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : rien ne sera modifié."
M = {
 "01_confirmation_inscription.html": ("Confirmez votre adresse e-mail", "Bienvenue sur Bellaïa. Pour activer votre compte, confirmez votre adresse e-mail.", LIEN, "Confirmer mon adresse", "{{ .ConfirmationURL }}"),
 "02_invitation.html": ("Votre invitation à rejoindre Bellaïa", "Un espace Bellaïa a été préparé pour vous. Acceptez l'invitation pour créer votre mot de passe.", "Vous choisirez vous-même votre mot de passe ; personne d'autre ne le connaîtra. " + LIEN, "Accepter l'invitation", "{{ .ConfirmationURL }}"),
 "03_lien_magique_otp.html": ("Votre lien de connexion", "Voici votre lien de connexion à Bellaïa. Vous pouvez aussi saisir le code ci-dessous.", LIEN, "Me connecter", "{{ .ConfirmationURL }}", True),
 "04_changement_adresse.html": ("Confirmez votre nouvelle adresse e-mail", "Vous avez demandé à remplacer {{ .Email }} par {{ .NewEmail }}. Confirmez ce changement.", LIEN, "Confirmer la nouvelle adresse", "{{ .ConfirmationURL }}"),
 "05_reinitialisation_mot_de_passe.html": ("Réinitialisez votre mot de passe", "Vous avez demandé à changer votre mot de passe Bellaïa.", LIEN, "Choisir un nouveau mot de passe", "{{ .ConfirmationURL }}"),
 "06_reauthentification.html": ("Confirmez qu'il s'agit bien de vous", "Pour poursuivre une opération sensible, saisissez ce code dans Bellaïa.", "Ce code expire rapidement. Si vous n'êtes pas à l'origine de cette demande, changez votre mot de passe.", None, None, True),
 "07_mot_de_passe_modifie.html": ("Votre mot de passe a été modifié", "Le mot de passe de votre compte Bellaïa ({{ .Email }}) vient d'être modifié.", "Si c'est vous, aucune action n'est nécessaire.", None, None, False, True),
 "08_adresse_modifiee.html": ("Votre adresse e-mail a été modifiée", "L'adresse de connexion de votre compte est passée de {{ .OldEmail }} à {{ .Email }}.", "Si c'est vous, aucune action n'est nécessaire.", None, None, False, True),
 "09_telephone_modifie.html": ("Votre numéro de téléphone a été modifié", "Le numéro associé à votre compte est désormais {{ .Phone }} (ancien numéro : {{ .OldPhone }}).", "Si c'est vous, aucune action n'est nécessaire.", None, None, False, True),
 "10_methode_liee.html": ("Nouvelle méthode de connexion ajoutée", "Une méthode de connexion ({{ .Provider }}) a été liée à votre compte Bellaïa.", "Si c'est vous, aucune action n'est nécessaire.", None, None, False, True),
 "11_methode_supprimee.html": ("Méthode de connexion retirée", "La méthode de connexion {{ .Provider }} a été retirée de votre compte Bellaïa.", "Si c'est vous, aucune action n'est nécessaire.", None, None, False, True),
 "12_facteur_mfa_ajoute.html": ("Double authentification : facteur ajouté", "Un facteur de double authentification ({{ .FactorType }}) a été ajouté à votre compte.", "Votre compte est mieux protégé. Si c'est vous, aucune action n'est nécessaire.", None, None, False, True),
 "13_facteur_mfa_supprime.html": ("Double authentification : facteur retiré", "Un facteur de double authentification ({{ .FactorType }}) a été retiré de votre compte.", "Si ce n'est pas vous, votre compte est peut-être menacé.", None, None, False, True),
}
for nom, a in M.items():
    titre, intro, corps, b, u, *reste = a
    code = reste[0] if reste else False
    sec = reste[1] if len(reste) > 1 else False
    pathlib.Path(nom).write_text(page(titre, intro, corps, b, u, code, sec), encoding="utf-8")
print(len(M), "modèles générés")
