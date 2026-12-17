/* =====================================================================
   LA MAISON DES DÉLICES — les maisons (une seule source de vérité)
   Utilisé par : la bande d'infos du hero (ouvert / fermé en direct),
   le menu « Nos maisons », les liens de commande
   (Uber Eats, Deliveroo, téléphone), les cartes d'adresses et les fiches
   maison (page : croix-rousse.html / charpennes.html).

   order : lien de commande en ligne (Manageo). Vide = les boutons « Commander en ligne » restent masqués ;
   si une seule maison a un lien, il sert partout.
   Horaires : [ouverture, fermeture] pour chaque jour, 0 = dimanche … 6 = samedi.
   Une fermeture inférieure ou égale à l'ouverture (ex. 01:00) = après minuit.
   Pour un jour de fermeture, mettre null.

   À COMPLÉTER PAR LE CLIENT : les liens Uber Eats / Deliveroo de Charpennes et de
   Saint-Priest (ceux de la Croix-Rousse sont repris en attendant), le téléphone et les
   horaires de Saint-Priest, et les horaires définitifs.
   Les tableaux d'horaires de la section « Adresses » (index.html) sont à
   garder cohérents avec ce fichier.
   ===================================================================== */
window.LMDD_SITES = {
  lyon: {
    label: 'Croix-Rousse',
    kicker: 'Lyon 1er · Croix-Rousse',
    name: 'la Croix-Rousse',
    address: '63 Montée de la Grande-Côte, 69001 Lyon',
    addressShort: '63 Montée de la Grande-Côte',
    tel: 'tel:+33627949599',
    telDisplay: '06 27 94 95 99',
    hours: {
      1: ['15:30', '00:00'], 2: ['15:30', '00:00'], 3: ['15:30', '00:00'], 4: ['15:30', '00:00'],
      5: ['15:30', '01:00'], 6: ['10:00', '01:00'], 0: ['10:00', '00:00']
    },
    uber: 'https://www.ubereats.com/fr/store/la-maison-des-delices/2Ec3B1i-TbKmL2lZtXYUTg',
    deliveroo: 'https://deliveroo.fr/fr/menu/lyon/hotel-de-ville/la-maison-des-delices-l',
    instagram: 'https://www.instagram.com/lmddlyon/',
    maps: 'https://www.google.com/maps/dir/?api=1&destination=63+Mont%C3%A9e+de+la+Grande-C%C3%B4te+69001+Lyon',
    page: 'croix-rousse.html',
    /* TODO client : lien de commande en ligne Manageo de la Croix-Rousse (bouton masqué tant que vide) */
    order: ''
  },
  villeurbanne: {
    label: 'Charpennes',
    kicker: 'Villeurbanne · Charpennes',
    name: 'Charpennes',
    address: '29 rue des Charmettes, 69100 Villeurbanne',
    addressShort: '29 rue des Charmettes',
    tel: 'tel:+33632141702',
    telDisplay: '06 32 14 17 02',
    hours: {
      1: ['10:00', '00:00'], 2: ['10:00', '00:00'], 3: ['10:00', '00:00'], 4: ['10:00', '00:00'],
      5: ['10:00', '01:00'], 6: ['10:00', '01:00'], 0: ['10:00', '00:00']
    },
    /* TODO client : lien Uber Eats de Charpennes (en attendant, celui de la Croix-Rousse) ; Deliveroo trouvé en ligne */
    uber: 'https://www.ubereats.com/fr/store/la-maison-des-delices/2Ec3B1i-TbKmL2lZtXYUTg',
    deliveroo: 'https://deliveroo.fr/fr/menu/lyon/lyon-part-dieu/la-maison-des-delices-villeurbanne',
    instagram: 'https://www.instagram.com/lmddvilleurbanne/',
    maps: 'https://www.google.com/maps/dir/?api=1&destination=29+rue+des+Charmettes+69100+Villeurbanne',
    page: 'charpennes.html',
    /* TODO client : lien de commande en ligne Manageo de Charpennes */
    order: ''
  },
  stpriest: {
    label: 'Saint-Priest',
    kicker: 'Saint-Priest · Auchan Porte des Alpes',
    name: 'Saint-Priest',
    address: 'Centre commercial Auchan Porte des Alpes, boulevard André Boulloche, 69800 Saint-Priest',
    addressShort: 'Centre commercial Porte des Alpes',
    /* TODO client : téléphone de la maison de Saint-Priest (sans numéro, « Appeler » compose la Croix-Rousse) */
    /* TODO client : horaires définitifs — ici ceux de la galerie marchande (lundi–samedi 9h30–20h30, fermé le dimanche) */
    hours: {
      1: ['09:30', '20:30'], 2: ['09:30', '20:30'], 3: ['09:30', '20:30'], 4: ['09:30', '20:30'],
      5: ['09:30', '20:30'], 6: ['09:30', '20:30'], 0: null
    },
    /* TODO client : liens Uber Eats / Deliveroo de Saint-Priest (en attendant, ceux de la Croix-Rousse) */
    uber: 'https://www.ubereats.com/fr/store/la-maison-des-delices/2Ec3B1i-TbKmL2lZtXYUTg',
    deliveroo: 'https://deliveroo.fr/fr/menu/lyon/hotel-de-ville/la-maison-des-delices-l',
    instagram: 'https://www.instagram.com/lmdd.stpriest/',
    maps: 'https://www.google.com/maps/dir/?api=1&destination=Auchan+Porte+des+Alpes+Boulevard+Andr%C3%A9+Boulloche+69800+Saint-Priest',
    page: 'saint-priest.html',
    /* TODO client : lien de commande en ligne Manageo de Saint-Priest */
    order: ''
  }
};
