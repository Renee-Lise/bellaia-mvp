# Bella'Food — brouillon d'offre du jour à publier juste après 0143 (03/12/2026)

**Non publié.** Rien n'est écrit en production. Publication : par vous, dans Bella'Food › Pilotage › Offre du jour, le jour de la vague V4, juste après l'application de 0143 (sinon le catalogue public est vide). Les prix restent ceux du catalogue (aucun prix nouveau proposé).

## 1. Constat sur le catalogue public actuel (lecture seule, 03/12)
116 produits Food sont visibles des clientes. **12 enfreignent la règle d'exclusion** (porc, alcool, canard, foie gras) et sont **publics aujourd'hui** : à retirer de la vente sur votre décision (aucune modification faite) :

| Produit | Motif |
|---|---|
| Crêpe Jambon + Fromage ; Crêpe Jambon + Fromage + Béchamel ; Lot de 4 crêpes Jambon + Fromage ; Lot de 4 crêpes Jambon + Fromage + Béchamel | jambon (porc, sauf précision contraire de votre part) |
| Crêpe Lardon + Fromage + Béchamel ; Lot de 4 crêpes Lardon + Fromage + Béchamel | lardons (porc) |
| Liqueur d'Ananas ; Liqueur de Cerise ; Liqueur de Maracudja ; Punch Coco | alcool |
| Chandon Brut (Argentine) ; JP. Chenet Ice Edition (demi-sec) | vin effervescent, alcool |

## 2. Offre proposée : 104 produits
Tous les autres produits publics actuels, dont les boissons explicitement « sans alcool ». **À vérifier par vous avant publication** (composition non précisée par le nom) :
- Barquette duo saucisse et merguez (frites maison / frites nature) : la saucisse est-elle de volaille ?
- Mini pizza ; Quiches ; Mini quiche : garniture sans porc ?
- Supplément double portion de viande : viandes concernées ?

## 3. Construction de l'offre au moment de la publication (déterministe)
La liste est reconstruite le jour même à partir du catalogue, pour tenir compte de vos changements (requête de lecture ; l'écran Pilotage enregistre ensuite l'offre) :

```sql
select jsonb_agg(jsonb_build_object('type','plat','produit_id',id,'nom',nom) order by nom)
from public.catalogue_produits
where business_unit = 'FOOD' and visible_client and disponible and statut = 'actif'
  and not (nom ~* '(porc|cochon|jambon|lardon|bacon|chorizo|canard|foie gras|liqueur|punch|rhum|brut|chenet|vin |bière|biere)'
           and nom !~* 'sans alcool');
```
Format attendu par 0143 : éléments `{"type":"plat","produit_id":"<uuid>"}` dans `food_menu_jour.items`, statut `publie`, date du jour (heure de Guyane).

## 4. Contrôle après publication
Le catalogue client affiche exactement les produits de l'offre ; une commande d'essai (données isolées, sans encaissement) n'accepte que ces produits.
