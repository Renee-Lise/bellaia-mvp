// Brief Autopilot préparé CÔTÉ SERVEUR — la route réelle /api/cron/brief exécutée par le serveur Next (base simulée,
// MOCK_BRIEF_SERVEUR=1, CRON_SECRET et clé de service factices). L'heure est celle de l'exécution : le test règle
// l'heure du brief sur l'heure courante de Guyane pour déclencher la préparation. Données FICTIVES.
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const hG = process.env.BELLAIA_HORLOGE_TEST ? new Date(new Date(process.env.BELLAIA_HORLOGE_TEST).getTime() - 3 * 3600e3).getUTCHours() : (new Date(Date.now() - 3 * 3600e3)).getUTCHours();
const etat = async (b) => (await fetch(MOCK + '/rest/v1/etat_test_brief', b ? { method: 'POST', body: JSON.stringify(b) } : {})).json();
const appel = (secret = 'secret-de-test') => fetch(BASE + '/api/cron/brief', { headers: secret ? { Authorization: 'Bearer ' + secret } : {} }).then(async r => ({ s: r.status, d: await r.json() }));
(async () => {
  t('sans secret : refus 401', (await appel(null)).s === 401);
  t('mauvais secret : refus 401', (await appel('faux')).s === 401);
  const matinPossible = hG >= 5 && hG <= 11;
  await etat({ vider: true, reglages: { heure_matin: matinPossible ? hG : 5, soir_actif: !matinPossible && hG >= 17, heure_soir: hG >= 17 && hG <= 22 ? hG : 19, objectif_ca_mensuel: 3000 }, pannes: { stocks: true } });
  const attendu = matinPossible || (hG >= 17 && hG <= 22);
  const r1 = await appel();
  if (!attendu) { t(`hors créneau (${hG} h) : rien à préparer`, r1.d.action === 'rien'); }
  else {
    t('brief préparé à l\'heure réglée', r1.s === 200 && r1.d.action === 'prepare');
    const e = await etat(); const b = e.briefs[0];
    t('enregistré dans l\'historique (jour, type, texte)', e.briefs.length === 1 && /^\d{4}-\d{2}-\d{2}$/.test(b.jour) && b.texte.length > 20);
    t('table illisible signalée (stocks), jamais « 0 »', b.tables_illisibles.includes('stocks') && /illisible/.test(b.texte));
    t('rubrique sauvegardes présente (sans jeton Guardian : « aucun rapport »)', /Sauvegardes et sécurité/.test(b.texte) && /Aucun rapport de sauvegarde/.test(b.texte));
    t('objectif du mois : 1 200 € sur 3 000 € (40 %)', /40 %/.test(b.texte));
    t('push non configuré : brief JAMAIS marqué « notifié » (envoi non confirmé), aucune erreur', !b.notifie_le && r1.d.notifie === false);
    const r2 = await appel();
    t('relance le même jour : aucun doublon, aucune seconde notification', r2.d.action === 'rien' && (await etat()).briefs.length === 1);
    await etat({ vider: true, reglages: { jours_fermes: { BSH: [0,1,2,3,4,5,6], ODYSSEE: [0,1,2,3,4,5,6], FOOD: [0,1,2,3,4,5,6], STUDIO: [0,1,2,3,4,5,6] } }, pannes: {} });
    const r3 = await appel(); const b3 = (await etat()).briefs[0];
    t('tout fermé : brief préparé mais pas de notification', r3.d.action === 'prepare' && r3.d.notifie === false && !b3.notifie_le && /Fermé aujourd'hui/.test(b3.resume));
  }
  const brut = JSON.stringify(r1.d);
  t('la réponse ne contient aucune donnée métier', !/CMD-FICTIVE|Bougie|Léa|tarif/.test(brut));
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
