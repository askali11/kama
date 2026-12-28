/* KAMAINO : réglages et produits.
   C'est le seul fichier à modifier pour changer un prix, un produit ou une photo.

   nom    : nom affiché
   prix   : en dirhams (ex. 1385). Mettre null pour afficher « Prix sur devis »
   unite  : facultatif, ex. "le mètre"
   photo  : fichier du dossier photos/, sans « .jpg »
   prov   : true = affiche l'étiquette « Photo provisoire »            */

// Numéro WhatsApp au format international, sans + ni espaces (ex. 2126XXXXXXXX).
// S'il est vide, le site renvoie vers Instagram.
const WHATSAPP = "212777251627";
const INSTAGRAM = "https://www.instagram.com/kamaino_ameublement";

const CATEGORIES = {
  decor:    "Décor de pièce complet",
  salon:    "Salons marocains",
  canape:   "Canapés",
  chambre:  "Chambres à coucher",
  matelas:  "Matelas",
  banquette:"Banquettes",
  linge:    "Linge de lit"
};

// Réalisations et meubles sur mesure
const REALISATIONS = [
  {cat:"decor",  nom:"Séjour avec meuble TV et salon sur mesure", prix:null, photo:"decor-1"},
  {cat:"decor",  nom:"Séjour avec plafond lumineux et miroir",    prix:null, photo:"decor-2"},
  {cat:"decor",  nom:"Salon avec moulures et tables basses",      prix:null, photo:"decor-3"},
  {cat:"decor",  nom:"Coin repas avec table ronde",               prix:null, photo:"decor-4"},
  {cat:"salon",  nom:"Salon marocain bleu",                       prix:null, photo:"salon-2"},
  {cat:"salon",  nom:"Salon marocain beige",                      prix:null, photo:"provisoire/salon-marocain", prov:true},
  {cat:"salon",  nom:"Banquette avec rangement en bois",          prix:null, photo:"salon-3"},
  {cat:"canape", nom:"Grand canapé d'angle gris",                 prix:null, photo:"canape-2"},
  {cat:"canape", nom:"Canapé d'angle capitonné",                  prix:null, photo:"canape-1"},
  {cat:"canape", nom:"Canapé blanc à coussins",                   prix:null, photo:"canape-3"},
  {cat:"canape", nom:"Coussins assortis",                         prix:null, photo:"canape-4"},
  {cat:"chambre",nom:"Lit capitonné bleu nuit",                   prix:null, photo:"chambre-1"},
  {cat:"chambre",nom:"Lit terracotta",                            prix:null, photo:"chambre-6"},
  {cat:"chambre",nom:"Chambre en bois foncé",                     prix:null, photo:"chambre-2"},
  {cat:"chambre",nom:"Lit beige",                                 prix:null, photo:"provisoire/chambre-beige", prov:true},
  {cat:"chambre",nom:"Lit capitonné clair",                       prix:null, photo:"provisoire/chambre-capitonnee", prov:true},
  {cat:"chambre",nom:"Lit avec grande tête de lit",               prix:null, photo:"provisoire/chambre-tete-de-lit", prov:true}
];

// Prix « à partir de », relevés sur richbond.ma et simmons.ma
const PRODUITS = [
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Sensorio",          prix:1385, photo:"provisoire/matelas-surface",  prov:true},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Nascenzo",          prix:1648, photo:"provisoire/matelas-matelasse",prov:true},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Zen",               prix:2265, photo:"matelas-2"},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Celia",             prix:2265, photo:"matelas-4", prov:true},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Ergonomique",       prix:2737, photo:"provisoire/matelas-bord",     prov:true},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Médical Extra Ferme",prix:3234,photo:"provisoire/matelas-matelasse",prov:true},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Médical Ferme",     prix:3530, photo:"provisoire/matelas-surface",  prov:true},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Équilibre",         prix:3530, photo:"provisoire/matelas-bord",     prov:true},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Prestige",          prix:4348, photo:"matelas-4", prov:true},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Confortech",        prix:4348, photo:"provisoire/matelas-matelasse",prov:true},
  {cat:"matelas",marque:"Richbond",nom:"Matelas R Luxe",              prix:4640, photo:"provisoire/matelas-surface",  prov:true},
  {cat:"matelas",marque:"Simmons", nom:"Matelas roulé S Mousse",      prix:2900, photo:"provisoire/matelas-matelasse",prov:true},
  {cat:"matelas",marque:"Simmons", nom:"Matelas roulé S Ressorts",    prix:3300, photo:"provisoire/matelas-bord",     prov:true},
  {cat:"matelas",marque:"Simmons", nom:"Softyrest Latex",             prix:3968, photo:"matelas-1", prov:true},
  {cat:"matelas",marque:"Simmons", nom:"Dorsopedic Genius Série 15 Plus", prix:4095, photo:"matelas-3", prov:true},
  {cat:"matelas",marque:"Simmons", nom:"Softyrest Visco",             prix:4643, photo:"matelas-1", prov:true},
  {cat:"matelas",marque:"Simmons", nom:"Dorsopedic Genius Série 15 Ultra",prix:4915, photo:"matelas-3", prov:true},

  {cat:"banquette",marque:"Richbond Mesidor",nom:"Essentiel à ressorts (vert, bordeaux)",prix:610, photo:"salon-1",prov:true},
  {cat:"banquette",marque:"Richbond Mesidor",nom:"Elegance à ressorts",                 prix:696, photo:"canape-3",prov:true},
  {cat:"banquette",marque:"Richbond Mesidor",nom:"Original à ressorts (vert, rouge)",   prix:711, photo:"salon-1",prov:true},
  {cat:"banquette",marque:"Richbond Mesidor",nom:"Elite à ressorts",                    prix:749, photo:"provisoire/salon-marocain",prov:true},
  {cat:"banquette",marque:"Richbond Mesidor",nom:"Prestige à ressorts",                 prix:1131,photo:"salon-2",prov:true},
  {cat:"banquette",marque:"Richbond Mesidor",nom:"Arène en mousse (bordeaux, vert, gold)",prix:473,photo:"salon-3",prov:true},
  {cat:"banquette",marque:"Richbond Mesidor",nom:"Nile en mousse (bleu, bordeaux)",     prix:514, photo:"salon-2",prov:true},
  {cat:"banquette",marque:"Richbond Mesidor",nom:"Arène Zelija en mousse",              prix:568, photo:"salon-3",prov:true},
  {cat:"banquette",marque:"Richbond Mesidor",nom:"Elixia beige en mousse",              prix:647, photo:"canape-3",prov:true},
  {cat:"banquette",marque:"Richbond Mesidor",nom:"Eden en mousse",                      prix:720, photo:"provisoire/salon-marocain",prov:true},

  {cat:"linge",marque:"Richbond",nom:"Drap plat cotonelle",               prix:119,  photo:"provisoire/draps",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Drap housse cotonelle",             prix:99,   photo:"provisoire/draps",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Drap housse bébé cotonelle blanc",  prix:80,   photo:"provisoire/parure",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Taie d'oreiller cotonelle",         prix:24.65,promo:true,photo:"provisoire/couette",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Parure de draps rayée satinée",     prix:273,  photo:"provisoire/couette",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Parure de couette imprimée ethnique, coton cardé",prix:250,photo:"provisoire/couvre-lit",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Parure de couette cotonelle",       prix:260,  photo:"provisoire/parure",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Parure de couette rayée",           prix:270,  photo:"provisoire/couette",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Parure de couette unie, coton cardé",prix:335, photo:"provisoire/parure",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Couette R blanche tempérée",        prix:289,  photo:"provisoire/chambre-beige",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Couette R blanche chaude",          prix:355,  photo:"provisoire/chambre-beige",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Couette R blanche 4 saisons",       prix:693,  photo:"provisoire/chambre-beige",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Couette R monochrome",              prix:300,  photo:"provisoire/draps",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Couette R bicolore",                prix:300,  photo:"provisoire/draps",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Couette rayée satinée",             prix:380,  photo:"provisoire/couette",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Couette R flanelle",                prix:417,  photo:"provisoire/parure",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Couvre-lit cotonelle uni",          prix:259,  photo:"provisoire/couvre-lit",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Couvre-lit vert glauque",           prix:280.5,promo:true,photo:"provisoire/couvre-lit",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Surmatelas R 500 g",                prix:279,  photo:"provisoire/matelas-surface",prov:true},
  {cat:"linge",marque:"Richbond",nom:"Surmatelas R 1000 g",               prix:459,  photo:"provisoire/matelas-matelasse",prov:true}
];
