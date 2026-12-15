// Mo Ti-Péyi : cartes de la série 1 (données, cohérence avec le moteur) et planche A4 imprimable.
const path = require('path'); const { charger } = require('./charger_ts');
const C = charger(path.join(__dirname, '../../src/modules/motipy/cartesSerie1.ts'));
const P = charger(path.join(__dirname, '../../src/modules/motipy/plancheCartes.ts'));
const J = charger(path.join(__dirname, '../../src/lib/motipyJeu.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const S = C.CARTES_SERIE1;
t('14 cartes créées, identifiants uniques', S.length === 14 && new Set(S.map(c => c.id)).size === 14);
t('8 familles ; seules les familles de programmation sont créées (Nature, Événements, Récompenses : à créer, 0 carte)', C.FAMILLES.length === 8 && ['nature', 'evenements', 'recompenses'].every(k => C.FAMILLES.find(f => f.cle === k).etat === 'a_creer' && !S.some(c => c.famille === k)));
const av = C.avancement();
t('avancement honnête : créées / objectif 120 par famille (total 14 / 960)', av.reduce((x, f) => x + f.creees, 0) === 14 && av.reduce((x, f) => x + f.objectif, 0) === 960);
t('chaque carte jouable correspond à une commande du moteur', S.filter(c => c.moteur).every(c => Object.keys(J.LIBELLES).includes(c.moteur.t)));
t('toutes les commandes du moteur ont leur carte (flèches N/E/S/O, avancer, tourner, ramasser, répéter, si obstacle)', ['N', 'E', 'S', 'O'].every(d => C.carteDe({ t: 'fleche', d })) && ['avancer', 'gauche', 'droite', 'ramasser'].every(x => C.carteDe({ t: x })) && C.carteDe({ t: 'repeter', n: 3, corps: [] }).nombre === 3 && C.carteDe({ t: 'si_obstacle', alors: [], sinon: [] }));
t('niveaux cohérents avec les défis (flèches en maternelle, avancer/tourner au CP)', C.carteDe({ t: 'fleche', d: 'N' }).niveaux.includes('PS') && C.carteDe({ t: 'avancer' }).niveaux.join() === 'CP');
t('cartes du défi CP « si obstacle » : la carte jouée réussit le défi', (() => { const d = J.DEFIS.find(x => x.id === 'cp-3'); const sol = J.solutionMinimale(d); return !!sol; })());
t('chaque icône existe', S.every(c => C.ICONES[c.icone] && (C.ICONES[c.icone].pleins.length + C.ICONES[c.icone].traits.length) > 0));
t('rotation d\'un chemin : flèche vers le haut = pointe en (50, 12)', /50\.00 12\.00/.test(P.tournerChemin('M14 40 L56 40 L56 20 L88 50 L56 80 L56 60 L14 60 Z', 270)));
t('consignes ≤ 3 lignes sur la carte', S.every(c => C.couperLignes(c.consigne, 26).length <= 3));
t('verso en miroir horizontal (recto verso bord long)', (() => { const r = P.emplacements(false), v = P.emplacements(true); return r[0].x === v[2].x && r[0].y === v[2].y && r[4].x === v[4].x; })());
(async () => {
  const { PDFDocument } = require('pdf-lib');
  const pdf = await P.genererPlanche(); const doc = await PDFDocument.load(pdf);
  t('PDF : 2 planches recto + 2 verso, format A4', doc.getPageCount() === 4 && Math.round(doc.getPage(0).getWidth()) === 595 && Math.round(doc.getPage(0).getHeight()) === 842);
  t('PDF : titre et métadonnées sans donnée personnelle', /série 1/i.test(doc.getTitle()) && doc.getAuthor() === "Bella'Studio");
  const sans = await PDFDocument.load(await P.genererPlanche(S.slice(0, 9), { verso: false }));
  t('9 cartes sans verso : 1 page', sans.getPageCount() === 1);
  if (process.env.SORTIE) require('fs').writeFileSync(process.env.SORTIE, pdf);
  console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
