// Administration du site Kamaino. Les changements restent dans la page jusqu'à « Publier »,
// puis sont enregistrés sur GitHub (donnees.js et photos) en une seule fois.
"use strict";
const DEPOT="askali11/kama",BRANCHE="main",FICHIER="donnees.js",API="https://api.github.com/repos/"+DEPOT;
const ENTETE="// Contenu du site, modifié depuis la page admin/. Ne pas changer la première ligne de code.\nconst DONNEES = ";
const $=s=>document.querySelector(s),copie=x=>JSON.parse(JSON.stringify(x));
const el=(t,p={},...e)=>{const n=document.createElement(t);for(const[k,v]of Object.entries(p))k in n?n[k]=v:n.setAttribute(k,v);n.append(...e.filter(x=>x!=null&&x!==false));return n};
let cle="",orig=null,D=null,blobSha="",onglet="articles",filtre="tout",cherche="",occupe=false;
const nouvelles=new Map(); // photos ajoutées : chemin -> {grande, mini, url}

/* GitHub */
class Souci extends Error{}
async function api(chemin,corps,methode){
  let r;try{r=await fetch(API+chemin,{method:methode||(corps?"POST":"GET"),cache:"no-store",headers:{Authorization:"Bearer "+cle,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},body:corps&&JSON.stringify(corps)})}
  catch{throw new Souci("Pas de connexion internet. Vérifiez votre réseau, puis réessayez.")}
  if(r.ok)return r.json();
  if(r.status==401)throw new Souci("La clé d'accès est incorrecte ou a expiré. Demandez une nouvelle clé au propriétaire du site.");
  if(r.status==429||(r.status==403&&r.headers.get("x-ratelimit-remaining")=="0"))throw new Souci("Trop de demandes en peu de temps. Réessayez dans une heure.");
  if(r.status==403||r.status==404)throw new Souci("Cette clé ne permet pas de modifier le site. Le propriétaire doit donner l'autorisation « Contents : Read and write » sur le dépôt kama.");
  if(r.status==409||r.status==422)throw new Souci("Le site a été modifié au même moment. Réessayez dans un instant.");
  throw new Souci("GitHub ne répond pas correctement (erreur "+r.status+"). Réessayez plus tard.");
}
const versB64=t=>{let s="";for(const o of new TextEncoder().encode(t))s+=String.fromCharCode(o);return btoa(s)};
const deB64=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g,"")),c=>c.charCodeAt(0)));
const blobB64=b=>new Promise((ok,ko)=>{const f=new FileReader();f.onload=()=>ok(f.result.split(",")[1]);f.onerror=ko;f.readAsDataURL(b)});
function lire(t){const i=t.indexOf("const DONNEES = ");if(i<0)throw new Souci("Cette version ne peut pas être ouverte ici.");const d=JSON.parse(t.slice(i+16,t.lastIndexOf("}")+1));if(!Array.isArray(d.articles)||!Array.isArray(d.rubriques))throw new Souci("Le contenu du site est illisible.");return d}
const tete=async()=>(await api("/git/ref/heads/"+BRANCHE)).object.sha;
async function fichier(ref){const f=await api(`/contents/${FICHIER}?ref=${ref}`);return{d:lire(deB64(f.content)),sha:f.sha}}
async function charger(){const f=await fichier(await tete());orig=f.d;D=copie(f.d);blobSha=f.sha;nouvelles.clear()}

/* connexion */
const stock=(s,v)=>{try{if(v===undefined)return s.getItem("kama-admin");v===null?s.removeItem("kama-admin"):s.setItem("kama-admin",v)}catch{return null}};
async function entrer(k,verif){cle=k;if(verif)await api("/git/blobs",{content:"verification",encoding:"utf-8"});await charger();$("#connexion").hidden=true;$("#app").hidden=$("#sortir").hidden=false;dessiner()}
$("#fcle").onsubmit=async e=>{e.preventDefault();const b=$("#fcle .btn"),k=$("#cle").value.trim();$("#cmsg").textContent="";b.disabled=true;b.textContent="Connexion...";
  try{await entrer(k,true);stock($("#garder").checked?localStorage:sessionStorage,k);$("#cle").value=""}catch(x){cle="";$("#cmsg").textContent=texteErreur(x)}b.disabled=false;b.textContent="Se connecter"};
$("#sortir").onclick=()=>{const f=()=>{stock(localStorage,null);stock(sessionStorage,null);cleStats(null);orig=D=null;location.reload()};change()?demander("Se déconnecter sans publier ?","Vos changements non publiés seront perdus.","Se déconnecter",f):f()};
const texteErreur=x=>x instanceof Souci?x.message:(console.error(x),"Une erreur est survenue. Rechargez la page et réessayez.");
addEventListener("beforeunload",e=>{if(change())e.preventDefault()});

/* outils d'affichage */
let tt;const toast=t=>{$("#toast").textContent=t;clearTimeout(tt);tt=setTimeout(()=>$("#toast").textContent="",6000)};
const change=()=>!!D&&JSON.stringify(D)!=JSON.stringify(orig);
const prixTxt=a=>a.prix==null?"Sur devis":a.prix.toLocaleString("fr-FR",{minimumFractionDigits:a.prix%1?2:0})+" DH"+(a.unite?" "+a.unite:"");
const nomRub=id=>D.rubriques.find(r=>r.id==id)?.nom||"";
function image(p){const i=el("img",{alt:""});if(!p)return i;if(nouvelles.has(p)){i.src=nouvelles.get(p).url;return i}
  const f="photos/mini/"+p.split("/").pop()+(p.startsWith("ajouts/")?".jpg":".webp");i.loading="lazy";i.onerror=()=>{i.onerror=null;i.src=`https://raw.githubusercontent.com/${DEPOT}/${BRANCHE}/${f}`};i.src="../"+f;return i}
const btn=(t,f,c="")=>el("button",{type:"button",className:"btn "+c,textContent:t,onclick:f});
const dlg=$("#dlg");
function fenetre(...e){dlg.replaceChildren(...e);if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function demander(titre,texte,oui,f){fenetre(el("h2",{textContent:titre}),el("p",{textContent:texte}),el("div",{className:"pied"},btn(oui,()=>{dlg.close();f()},"rouge"),btn("Non, revenir",()=>dlg.close(),"clair")))}
const champ=(t,n,aide)=>el("label",{},t,n,aide&&el("small",{textContent:aide}));
const coche=(t,v)=>{const i=el("input",{type:"checkbox",checked:!!v});return{i,l:el("label",{className:"case"},i,t)}};
// deux façons de valider : publier tout de suite, ou garder pour plus tard
const valider=()=>[el("button",{className:"btn",value:"pub",textContent:"Valider et publier"}),el("button",{className:"btn clair",value:"garder",textContent:"Valider sans publier"})];
function fin(e,t){if(dlg.open)dlg.close();dessiner();if(!change())return toast("Rien n'a changé.");e.submitter?.value=="pub"?ouvrirPublication(true):toast(t+" Pensez à publier.")}
// la touche Entrée ne doit pas publier par accident
addEventListener("keydown",e=>{if(e.key=="Enter"&&e.target.matches?.("#dlg input,#vue input"))e.preventDefault()});
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);

/* photos : réduites dans le navigateur avant l'envoi */
function reduire(img,max){const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),c=el("canvas");c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality="high";x.drawImage(img,0,0,c.width,c.height);return new Promise((ok,ko)=>c.toBlob(b=>b?ok(b):ko(new Error("image")),"image/jpeg",.84))}
async function preparer(f){const u=URL.createObjectURL(f),i=new Image();i.src=u;try{await i.decode()}catch{URL.revokeObjectURL(u);throw new Souci("Cette photo ne peut pas être lue. Choisissez une photo JPG ou PNG.")}
  const g=await reduire(i,1600),m=await reduire(i,700),petite=Math.max(i.naturalWidth,i.naturalHeight)<800;URL.revokeObjectURL(u);const p="ajouts/photo-"+id();nouvelles.set(p,{grande:g,mini:m,url:URL.createObjectURL(m)});return{p,petite}}
function choixPhoto(depart,obligatoire,apres){let p=depart;const boite=el("div",{className:"photo"}),m=el("p",{className:"msg",role:"alert"}),e=el("input",{type:"file",accept:"image/jpeg,image/png,image/webp"});
  const zone=el("div",{},el("label",{},e,el("span",{className:"btn clair",textContent:depart?"Changer la photo":"Choisir une photo"}))),ret=btn("Retirer la photo",()=>{p="";voir()},"clair");
  const voir=()=>{boite.replaceChildren(image(p),zone,...(!obligatoire&&p?[ret]:[]),m)};
  e.onchange=async()=>{if(!e.files[0])return;m.textContent="Préparation de la photo...";try{const r=await preparer(e.files[0]);p=r.p;voir();m.textContent=r.petite?"Cette photo est petite : elle risque d'être floue.":"";apres?.()}catch(x){m.textContent=texteErreur(x)}e.value=""};
  voir();return{boite,valeur:()=>p}}

// photos d'un article : la première est la principale. Une photo provisoire est remplacée par les vraies.
const MAXP=8;
function choixPhotos(depart,estProv,apres){let l=[...depart],travail=false,neuves=false;const boite=el("div",{className:"photos"}),m=el("p",{className:"msg",role:"alert"}),e=el("input",{type:"file",accept:"image/jpeg,image/png,image/webp",multiple:true});
  const zone=el("div",{className:"photo"},el("label",{},e,el("span",{className:"btn clair",textContent:"Ajouter des photos"})),el("small",{textContent:`Face, côté, détails... ${MAXP} photos au maximum. Vous pouvez en choisir plusieurs à la fois.`}));
  const voir=()=>boite.replaceChildren(el("div",{className:"vues"},...l.map((p,i)=>el("div",{},image(p),el("small",{textContent:i?`Photo ${i+1}`:"Photo principale"}),i>0&&btn("Mettre en premier",()=>{l.splice(i,1);l.unshift(p);voir()},"clair"),l.length>1&&btn("Retirer",()=>{l.splice(i,1);voir()},"rouge")))),l.length<MAXP?zone:"",m);
  e.onchange=async()=>{const F=[...e.files];if(!F.length||travail)return;travail=true;e.disabled=true;let floues=0,rate="",trop=0,change=false;
    for(const[i,f]of F.entries()){m.textContent=`Préparation de la photo ${i+1} sur ${F.length}...`;try{if(!neuves&&!change&&estProv()?false:l.length>=MAXP){trop++;continue}const r=await preparer(f);if(!neuves&&estProv()){l=[];change=true}neuves=true;l.push(r.p);if(r.petite)floues++}catch(x){rate=texteErreur(x)}}
    if(neuves)apres();travail=e.disabled=false;e.value="";voir();m.textContent=[rate,change&&"La photo provisoire a été remplacée.",floues&&`${floues} photo${floues>1?"s":""} trop petite${floues>1?"s":""} : risque de flou.`,trop&&`${MAXP} photos au maximum : ${trop} non ajoutée${trop>1?"s":""}.`].filter(Boolean).join(" ")};
  voir();return{boite,valeur:()=>l,occupe:()=>travail}}

/* onglets */
const VUES={articles:["Articles",vArticles],rubriques:["Rubriques",vRubriques],flash:["Ventes flash",vFlash],accueil:["Grandes images d'accueil",vAccueil],contact:["Coordonnées",vContact],stats:["Statistiques",vStats],historique:["Versions précédentes",vHistorique],aide:["Aide",vAide]};
function dessiner(){$("#onglets").replaceChildren(...Object.entries(VUES).map(([k,[t]])=>el("button",{type:"button",textContent:t,ariaPressed:String(k==onglet),onclick:()=>{onglet=k;dessiner();scrollTo(0,0)}})));$("#vue").replaceChildren();VUES[onglet][1]($("#vue"));barre()}
function barre(){const c=change();$("#barre").hidden=!c;if(c)$("#etat").textContent="Vos changements ne sont pas encore visibles sur le site."}
const haut=(t,p,b)=>el("div",{className:"haut"},el("div",{},el("h2",{textContent:t}),el("p",{textContent:p})),b);

function vArticles(v){
  const liste=el("div"),nb=el("p",{role:"status"}),q=el("input",{type:"search",placeholder:"Chercher un article",ariaLabel:"Chercher un article",value:cherche});
  if(filtre!="tout"&&!nomRub(filtre))filtre="tout";
  const puces=el("div",{className:"puces",role:"group",ariaLabel:"Rubriques"});
  const maj=()=>{puces.replaceChildren(...[["tout","Toutes"],...D.rubriques.map(r=>[r.id,r.nom])].map(([k,t])=>el("button",{type:"button",ariaPressed:String(k==filtre),textContent:`${t} (${D.articles.filter(a=>k=="tout"||a.cat==k).length})`,onclick:()=>{filtre=k;maj()}})));
    const n=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase(),l=D.articles.filter(a=>(filtre=="tout"||a.cat==filtre)&&n(a.nom+" "+a.marque+" "+a.desc+" "+(a.nom_ar||"")).includes(n(cherche.trim())));
    nb.textContent=l.length?l.length+(l.length>1?" articles":" article"):"Aucun article ici.";
    liste.replaceChildren(...l.map(a=>el("div",{className:"ligne"},image(a.photo),el("div",{},el("b",{textContent:a.nom}),el("small",{textContent:[nomRub(a.cat),a.marque,a.masque&&"MASQUÉ",a.epuise&&"ÉPUISÉ",a.nouveau&&"nouveauté",a.best&&"meilleure vente",a.flash?"vente flash":a.promo&&"promo",a.photos&&`${a.photos.length+1} photos`,a.tailles&&`${a.tailles.length} taille${a.tailles.length>1?"s":""}`,a.prov&&"photo provisoire",a.vedette&&"sur l'accueil"].filter(Boolean).join(", ")}),el("div",{className:"prix"},prixTxt(a),a.promo&&a.ancien>a.prix&&" ",a.promo&&a.ancien>a.prix&&el("s",{textContent:a.ancien.toLocaleString("fr-FR")+" DH"}))),
      el("div",{className:"actions"},btn("Modifier",()=>fArticle(a),"clair"),btn("Supprimer",()=>demander("Supprimer cet article ?",`« ${a.nom} » sera retiré du site quand vous publierez.`,"Oui, supprimer",()=>{D.articles=D.articles.filter(x=>x.id!=a.id);dessiner();toast("Article supprimé. Pensez à publier.")}),"rouge")))))};
  q.oninput=()=>{cherche=q.value;maj()};
  v.append(haut("Articles","Choisissez une rubrique, puis modifiez, supprimez ou ajoutez un article.",btn("Ajouter un article",()=>fArticle(null))),q,puces,nb,liste);maj()}

function fArticle(a){
  const neuf=!a;a=a||{id:"n"+id(),cat:filtre!="tout"?filtre:D.rubriques[0]?.id,nom:"",marque:"",desc:"",prix:null,unite:"",photo:"",promo:false,prov:false,vedette:false};
  if(!D.rubriques.length)return toast("Créez d'abord une rubrique.");
  const nom=el("input",{value:a.nom,maxLength:90}),cat=el("select",{},...D.rubriques.map(r=>new Option(r.nom,r.id,false,r.id==a.cat))),marque=el("input",{value:a.marque,maxLength:40}),desc=el("textarea",{value:a.desc,maxLength:400}),
    dev=el("input",{type:"radio",name:"tp",checked:!neuf&&a.prix==null}),fix=el("input",{type:"radio",name:"tp",checked:neuf||a.prix!=null}),prix=el("input",{inputMode:"decimal",value:a.prix==null?"":String(a.prix).replace(".",","),ariaLabel:"Prix en dirhams",placeholder:"Exemple : 1385"}),unite=el("input",{value:a.unite,maxLength:20,placeholder:"Exemple : le mètre"}),
    promo=coche("Article en promotion",a.promo),ancien=el("input",{inputMode:"decimal",value:a.ancien?String(a.ancien).replace(".",","):"",placeholder:"Exemple : 1600"}),epuise=coche("Article épuisé",a.epuise),masque=coche("Masquer cet article sur le site, sans le supprimer",a.masque),prov=coche("Afficher l'étiquette « Photo provisoire »",a.prov),ved=coche("Montrer cet article sur la page d'accueil, avec les prix",a.vedette),nouv=coche("Nouveauté",neuf||a.nouveau),best=coche("Meilleure vente",a.best),tr=arabe(a,[["nom_ar","Titre en arabe",90],["desc_ar","Description en arabe",400,true],["techno_ar","Technologie en arabe",80],["confort_ar","Confort en arabe",80]]),m=el("p",{className:"msg",role:"alert"});
  const mf=(k,ph)=>el("input",{value:a[k]||"",maxLength:80,placeholder:ph}),tec=mf("techno","Exemple : Ressorts ensachés"),cof=mf("confort","Exemple : Mi-ferme"),hau=mf("hauteur","Exemple : 28 cm"),gar=mf("garantie","Exemple : 7 ans"),rem=el("input",{inputMode:"decimal",value:a.remise?String(Math.round(a.remise*100)/100).replace(".",","):"",placeholder:"Exemple : 20"}),info=el("p",{className:"etat"});
  const lireSur=()=>{try{return ta.lire()}catch{return[]}},ta=editeurTailles(a,()=>prixOn());
  let averti=false;const photo=choixPhotos(a.photo?[a.photo,...(a.photos||[])]:[],()=>prov.i.checked,()=>prov.i.checked=false),zAncien=champ("Ancien prix en dirhams",ancien,"Il sera barré à côté du nouveau prix. Le champ « Prix » au-dessus est le nouveau prix."),
    zRem=champ("Remise en %",rem,"La même remise s'applique à toutes les tailles. L'ancien prix est barré."),
    prixOn=()=>{const l=lireSur(),av=l.length>0,mi=plusPetit(l);zPrix.hidden=zUnite.hidden=av;info.hidden=!av;if(av)info.textContent=mi==null?"Prix sur devis pour toutes les tailles.":`Sur le site : à partir de ${prixTxt({prix:promo.i.checked&&+rem.value.replace(",",".")>0?reduit(mi,+rem.value.replace(",",".")):mi})}. Le prix vient du tableau des tailles.`;
      const sans=av?mi==null:dev.checked;prix.disabled=unite.disabled=dev.checked;promo.i.disabled=sans;if(sans)promo.i.checked=false;zAncien.hidden=av||!promo.i.checked;zRem.hidden=!av||!promo.i.checked};rem.oninput=()=>prixOn();
  const zUnite=champ("Prix pour",unite,"Facultatif. Laissez vide si le prix est pour l'article entier."),zPrix=el("fieldset",{},el("legend",{textContent:"Prix"}),el("label",{className:"case"},fix,"Prix en dirhams (affiché « à partir de »)"),prix,el("label",{className:"case"},dev,"Sur devis")),ouvre=!!(a.tailles||D.rubriques.find(r=>r.id==a.cat)?.fiche);
  let vu=null;dev.onchange=fix.onchange=prixOn;promo.i.onchange=()=>{if(promo.i.checked&&!ancien.value)ancien.value=prix.value;prixOn()};
  const f=el("form",{noValidate:true},photo.boite,champ("Titre",nom),champ("Rubrique",cat),champ("Description",desc,"Matière, dimensions, couleurs... Facultatif."),
    el("details",{className:"arabe",open:ouvre},el("summary",{textContent:"Tailles et prix (matelas)"}),ta.boite),info,zPrix,promo.l,zAncien,zRem,zUnite,
    el("details",{className:"arabe",open:ouvre},el("summary",{textContent:"Fiche technique (facultatif)"}),el("div",{className:"champs"},champ("Technologie",tec),champ("Confort",cof),champ("Hauteur",hau),champ("Garantie",gar))),champ("Marque",marque,"Facultatif."),tr.zone,nouv.l,best.l,epuise.l,masque.l,prov.l,ved.l,m,
    el("div",{className:"pied"},...valider(),btn("Fermer sans valider",()=>dlg.close(),"clair")));prixOn();
  f.onsubmit=e=>{e.preventDefault();let tl=[],et="";try{tl=ta.lire()}catch(x){et=texteErreur(x)}
    const av=tl.length>0,mi=plusPetit(tl),memeRem=a.remise&&String(Math.round(a.remise*100)/100).replace(".",",")==rem.value.trim(),rr=av&&promo.i.checked?memeRem?a.remise:+rem.value.trim().replace(",",".").replace("%",""):0;if(av&&promo.i.checked&&!(rr>0&&rr<100))et=et||"Écrivez la remise en %, entre 1 et 99.";
    const n=nom.value.trim(),p=av?mi==null?null:rr?reduit(mi,rr):mi:lirePrix(prix.value),anc=av?rr&&mi!=null?mi:null:promo.i.checked&&ancien.value.trim()?lirePrix(ancien.value):null,fixe=!av&&fix.checked;
    const ph=photo.valeur(),err=photo.occupe()?"Attendez la fin de la préparation des photos.":et?et:!ph.length?"Choisissez une photo.":!n?"Écrivez un titre.":D.articles.some(x=>x.id!=a.id&&x.nom.toLowerCase()==n.toLowerCase())?"Un autre article porte déjà ce titre.":fixe&&p==null?"Écrivez un prix en chiffres, par exemple 1385, ou choisissez « Sur devis ».":!av&&promo.i.checked&&ancien.value.trim()&&!(anc>p)?"En promotion, l'ancien prix doit être plus élevé que le nouveau prix.":
      !neuf&&(av||fix.checked)&&a.prix!=null&&p!=null&&(p>=a.prix*2||p<=a.prix/2)&&vu!=p?(vu=p,`Attention : le prix passe de ${prixTxt(a)} à ${prixTxt({prix:p})}. Si c'est correct, touchez de nouveau le bouton.`):
      !neuf&&!averti&&((n!=a.nom&&a.nom_ar&&tr.lire().nom_ar==a.nom_ar)||(desc.value.trim()!=a.desc&&a.desc_ar&&tr.lire().desc_ar==a.desc_ar))?(averti=tr.zone.open=true,"Le texte français a changé. Vérifiez aussi la version arabe, puis touchez de nouveau le bouton."):"";
    if(err){m.textContent=err;m.scrollIntoView({block:"center"});return}
    const r={id:a.id,cat:cat.value,nom:n,marque:marque.value.trim(),desc:desc.value.trim(),prix:!av&&dev.checked?null:p,unite:av||dev.checked?"":unite.value.trim(),photo:ph[0],...(ph.length>1?{photos:ph.slice(1)}:{}),promo:promo.i.checked,prov:prov.i.checked,vedette:ved.i.checked,...(anc?{ancien:anc}:{}),...(epuise.i.checked?{epuise:true}:{}),...(masque.i.checked?{masque:true}:{}),...(nouv.i.checked?{nouveau:true}:{}),...(best.i.checked?{best:true}:{}),...(a.flash&&anc?{flash:true}:{}),...(av?{tailles:tl}:{}),...(rr?{remise:rr}:{}),...Object.fromEntries([["techno",tec],["confort",cof],["hauteur",hau],["garantie",gar]].map(([k,i])=>[k,i.value.trim()]).filter(x=>x[1])),...tr.lire()};
    const i=D.articles.findIndex(x=>x.id==a.id);i<0?D.articles.unshift(r):D.articles[i]=r;fin(e,neuf?"Article ajouté.":"Article modifié.")};
  fenetre(el("h2",{textContent:neuf?"Ajouter un article":"Modifier l'article"}),f)}
/* tailles d'un article : prix normaux, une ligne par taille ; prix vide = sur devis */
const COURANTES=["90x190","140x190","160x190","90x200","140x200","160x200","180x200","200x200"];
const lireTaille=t=>{t=t.trim().replace(/\s+/g," ");const m=/^(\d{2,3})\s*[x×*\/]\s*(\d{2,3})\s*(cm)?$/i.exec(t);return m?m[1]+"x"+m[2]:t};
const plusPetit=l=>{const p=(l||[]).map(x=>x.p).filter(x=>x!=null);return p.length?Math.min(...p):null};
const reduit=(p,r)=>p*(100-r)/100<100?Math.round(p*(100-r))/100:Math.floor(p*(100-r)/100+1e-6);
function editeurTailles(a,change){const z=el("div",{className:"tailles"}),L=[];
  const ligne=(t="",p="")=>{const it=el("input",{value:t,maxLength:30,placeholder:"140x190",ariaLabel:"Taille"}),ip=el("input",{value:p==null?"":String(p).replace(".",","),inputMode:"decimal",placeholder:"Prix en DH",ariaLabel:"Prix de cette taille"}),o={it,ip},d=el("div",{},it,ip,btn("Retirer",()=>{L.splice(L.indexOf(o),1);d.remove();change()},"rouge"));it.oninput=ip.oninput=change;L.push(o);z.append(d)};
  (a.tailles||[]).forEach(x=>ligne(x.t,x.p));
  return{boite:el("div",{},el("p",{textContent:"Une ligne par taille, avec son prix normal, sans remise. Laissez le prix vide pour « Sur devis »."}),z,el("div",{className:"pied"},btn("Ajouter une taille",()=>{ligne();L.at(-1).it.focus();change()},"clair"),btn("Ajouter les tailles courantes",()=>{for(const t of COURANTES)if(!L.some(o=>lireTaille(o.it.value)==t))ligne(t);change()},"clair"))),
    lire:()=>{const r=[];for(const o of L){const t=lireTaille(o.it.value),v=o.ip.value.trim();if(!t&&!v)continue;if(!t)throw new Souci("Écrivez la taille à côté du prix "+v+".");const p=v?lirePrix(v):null;if(v&&p==null)throw new Souci(`Le prix de la taille ${t} n'est pas correct. Exemple : 1385.`);if(r.some(x=>x.t==t))throw new Souci(`La taille ${t} est écrite deux fois.`);r.push({t,p})}return r}}}
// accepte 1385, 1 385, 1385,50, 1.385 et 1385 DH
function lirePrix(t){t=t.replace(/dhs?|mad/i,"").replace(/[\s\u00a0\u202f]/g,"");if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t))t=t.replace(/\./g,"");t=t.replace(",",".");return/^\d{1,7}(\.\d{1,2})?$/.test(t)&&+t>0?+t:null}

function bouger(l,i,d){const[x]=l.splice(i,1);l.splice(i+d,0,x);dessiner()}
const ordre=(l,i)=>[i>0&&btn("Monter",()=>bouger(l,i,-1),"clair"),i<l.length-1&&btn("Descendre",()=>bouger(l,i,1),"clair")];
function vRubriques(v){v.append(haut("Rubriques","Les rubriques rangent vos articles. Une rubrique sans article n'apparaît pas sur le site.",btn("Ajouter une rubrique",()=>fRubrique(null))),
  ...D.rubriques.map((r,i)=>{const n=D.articles.filter(a=>a.cat==r.id).length;return el("div",{className:"ligne"},image(r.photo),el("div",{},el("b",{textContent:r.nom}),el("small",{textContent:`${n} article${n>1?"s":""}${r.realisation?", dans « Nos réalisations »":""}`})),el("div",{className:"actions"},btn("Modifier",()=>fRubrique(r),"clair"),...ordre(D.rubriques,i),
    btn("Supprimer",()=>n?fenetre(el("h2",{textContent:"Cette rubrique contient des articles"}),el("p",{textContent:`Déplacez ou supprimez d'abord ses ${n} article(s) dans l'onglet Articles.`}),el("div",{className:"pied"},btn("D'accord",()=>dlg.close()))):demander("Supprimer cette rubrique ?",`« ${r.nom} » sera retirée du site.`,"Oui, supprimer",()=>{D.rubriques=D.rubriques.filter(x=>x!=r);dessiner()}),"rouge")))}))}
function fRubrique(r){const neuf=!r;r=r||{id:"r"+id(),nom:"",texte:"",photo:"",realisation:false};const nom=el("input",{value:r.nom,maxLength:40}),txt=el("input",{value:r.texte,maxLength:60}),re=coche("Montrer ses articles dans « Nos réalisations » sur l'accueil",r.realisation),pp=coche("Ouvrir une page produit quand le client touche un article",r.fiche),ph=choixPhoto(r.photo,false),tr=arabe(r,[["nom_ar","Nom en arabe",40],["texte_ar","Petit texte en arabe",60]]),m=el("p",{className:"msg",role:"alert"});
  const f=el("form",{noValidate:true},ph.boite,el("small",{textContent:"Avec une photo, la rubrique apparaît dans « Nos collections » sur l'accueil."}),champ("Nom",nom),champ("Petit texte",txt,"Facultatif."),tr.zone,re.l,pp.l,m,el("div",{className:"pied"},...valider(),btn("Fermer sans valider",()=>dlg.close(),"clair")));
  f.onsubmit=e=>{e.preventDefault();const n=nom.value.trim();if(!n||D.rubriques.some(x=>x.id!=r.id&&x.nom.toLowerCase()==n.toLowerCase())){m.textContent=n?"Ce nom existe déjà.":"Écrivez un nom.";return}
    const x={id:r.id,nom:n,texte:txt.value.trim(),photo:ph.valeur(),realisation:re.i.checked,...(pp.i.checked?{fiche:true}:{}),...tr.lire()},i=D.rubriques.findIndex(y=>y.id==r.id);i<0?D.rubriques.push(x):D.rubriques[i]=x;fin(e,"Rubrique enregistrée.")};
  fenetre(el("h2",{textContent:neuf?"Ajouter une rubrique":"Modifier la rubrique"}),f)}

/* ventes flash : le prix remisé est enregistré avec l'ancien prix, qui revient à la date de fin */
const ORDRE=["id","cat","nom","marque","desc","prix","unite","photo","photos","promo","prov","vedette","ancien","epuise","masque","nouveau","best","flash","tailles","remise","techno","confort","hauteur","garantie","nom_ar","desc_ar","techno_ar","confort_ar"];
const poserArticle=(a,m)=>{const x={...a,...m},r={};for(const k of ORDRE)if(x[k]!==undefined)r[k]=x[k];D.articles[D.articles.findIndex(y=>y.id==a.id)]=r};
const remise=(p,a)=>Math.floor(100-p/a*100+1e-9);
function vFlash(v){const l=D.articles.filter(a=>a.flash),fin=D.flash?.fin,t=fin?new Date(fin):null,passe=t&&t<new Date(),loc=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,16);
  const prop=new Date(Date.now()+7*864e5);prop.setHours(20,0,0,0);const da=el("input",{type:"datetime-local",value:loc(t&&!passe?t:prop)}),md=el("p",{className:"msg",role:"alert"});
  const fd=el("form",{noValidate:true},champ("Fin des ventes flash",da,"À cette date, le compte à rebours disparaît et les anciens prix reviennent tout seuls. "+(t&&!passe?"":"Nous proposons dans 7 jours à 20 h : changez si besoin, puis validez. ")+"Heure de votre appareil."),md,el("div",{className:"pied"},...valider()));
  fd.onsubmit=e=>{e.preventDefault();const d=new Date(da.value);if(!da.value||isNaN(d)||d<=new Date()){md.textContent="Choisissez une date et une heure à venir.";return}if(d-new Date()>31*864e5){md.textContent="Une vente flash doit rester courte : 31 jours au maximum.";return}if(!l.length){md.textContent="Ajoutez d'abord un article ci-dessous.";return}D.flash={fin:d.toISOString()};fin_(e,"Date enregistrée.")};
  const etat=!l.length?"Aucun article pour l'instant : rien ne s'affiche sur le site.":!t?"Pas encore visible sur le site : validez la date de fin ci-dessous pour lancer les ventes flash.":passe?"Terminées : le site montre de nouveau les anciens prix. Pour relancer, validez une nouvelle date.":`En cours jusqu'au ${t.toLocaleString("fr-FR",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"})}. Jusqu'à -${Math.max(...l.map(a=>remise(a.prix,a.ancien)))} % : c'est la plus forte remise de votre liste.`;
  const libres=D.articles.filter(a=>!a.flash&&a.prix!=null&&!a.epuise&&!a.masque),se=el("select",{},new Option("Choisir un article",""),...libres.map(a=>new Option(`${a.nom} (${prixTxt({prix:a.promo&&a.ancien>a.prix?a.ancien:a.prix})})`,a.id))),po=el("input",{inputMode:"numeric",placeholder:"Exemple : 30"}),pr=el("input",{inputMode:"decimal",placeholder:"Exemple : 1200"}),ma=el("p",{className:"msg",role:"alert"});
  const base=()=>{const a=D.articles.find(x=>x.id==se.value);return a&&(a.promo&&a.ancien>a.prix?a.ancien:a.prix)};
  po.oninput=()=>{const b=base(),n=+po.value.replace(",",".").replace("%","");pr.value=b&&n>0&&n<100?String(b*(100-n)/100<100?Math.round(b*(100-n))/100:Math.floor(b*(100-n)/100)).replace(".",","):""};pr.oninput=()=>{const b=base(),p=lirePrix(pr.value);po.value=b&&p&&p<b?remise(p,b):""};se.onchange=()=>{po.value?po.oninput():pr.value&&pr.oninput()};
  const fa=el("form",{noValidate:true},champ("Article",se),champ("Remise en %",po),champ("Prix pendant la vente flash, en dirhams",pr),ma,el("div",{className:"pied"},el("button",{className:"btn",textContent:"Ajouter aux ventes flash"})));
  fa.onsubmit=e=>{e.preventDefault();const a=D.articles.find(x=>x.id==se.value),b=base(),p=lirePrix(pr.value);ma.textContent=!a?"Choisissez un article.":p==null?"Écrivez une remise ou un prix.":p>=b?`Le prix doit être plus bas que le prix actuel, ${prixTxt({prix:b})}.`:"";if(ma.textContent)return;poserArticle(a,{prix:p,ancien:b,promo:true,flash:true,remise:a.tailles?.length?(r=>r>0&&r<100&&reduit(b,r)==p?r:Math.floor((100-p/b*100)*1e4)/1e4)(+po.value.replace(",",".").replace("%","")):undefined});dessiner();toast(D.flash?.fin&&new Date(D.flash.fin)>new Date()?"Article ajouté. Pensez à publier.":"Article ajouté. Validez maintenant la date de fin.");scrollTo(0,0)};
  const retirer=a=>poserArticle(a,{prix:a.ancien||a.prix,ancien:undefined,promo:false,flash:undefined,remise:undefined});
  v.append(haut("Ventes flash","Une sélection d'articles en forte remise, avec un compte à rebours sur l'accueil."),el("p",{className:"etat",textContent:etat}),
    ...l.map(a=>el("div",{className:"ligne"},image(a.photo),el("div",{},el("b",{textContent:a.nom}),el("small",{textContent:`-${remise(a.prix,a.ancien)} %`+(a.epuise?", épuisé : caché des ventes flash":"")}),el("div",{className:"prix"},prixTxt(a)," ",el("s",{textContent:prixTxt({prix:a.ancien})}))),el("div",{className:"actions"},btn("Retirer",()=>{retirer(a);dessiner();toast("Ancien prix remis. Pensez à publier.")},"rouge")))),
    l.length>1?btn("Tout retirer et remettre les anciens prix",()=>demander("Arrêter les ventes flash ?","Tous les articles retrouvent leur ancien prix.","Oui, arrêter",()=>{l.forEach(retirer);dessiner()}),"rouge"):"",...(l.length?[el("h3",{textContent:"Date de fin"}),fd]:[]),el("h3",{textContent:"Ajouter un article"}),fa)}
const fin_=(e,t)=>fin(e,t);

function vAccueil(v){v.append(haut("Grandes images d'accueil","Elles défilent en haut du site. Trois ou quatre images suffisent.",D.accueil.length<6&&btn("Ajouter une image",()=>fSlide(-1))),
  ...D.accueil.map((s,i)=>el("div",{className:"ligne"},image(s.photo),el("div",{},el("b",{textContent:s.titre}),el("small",{textContent:s.texte})),el("div",{className:"actions"},btn("Modifier",()=>fSlide(i),"clair"),...ordre(D.accueil,i),D.accueil.length>1&&btn("Supprimer",()=>demander("Supprimer cette image ?",`« ${s.titre} » sera retirée de l'accueil.`,"Oui, supprimer",()=>{D.accueil.splice(i,1);dessiner()}),"rouge")))))}
function fSlide(i){const s=D.accueil[i]||{photo:"",titre:"",texte:"",bouton:"Demander un devis",lien:"devis"},ph=choixPhoto(s.photo,true),ti=el("input",{value:s.titre,maxLength:60}),te=el("textarea",{value:s.texte,maxLength:160}),bo=el("input",{value:s.bouton,maxLength:30}),li=el("select",{},...[["devis","Demande de devis"],["realisations","Nos réalisations"],["tarifs","Tous les prix"],...D.rubriques.map(r=>[r.id,"Rubrique : "+r.nom])].map(([k,t])=>new Option(t,k,false,k==s.lien))),tr=arabe(s,[["titre_ar","Titre en arabe",60],["texte_ar","Texte en arabe",160,true],["bouton_ar","Bouton en arabe",30]]),m=el("p",{className:"msg",role:"alert"});
  const f=el("form",{noValidate:true},ph.boite,champ("Titre",ti),champ("Texte",te),champ("Texte du bouton",bo),champ("Le bouton ouvre",li),tr.zone,m,el("div",{className:"pied"},...valider(),btn("Fermer sans valider",()=>dlg.close(),"clair")));
  f.onsubmit=e=>{e.preventDefault();if(!ph.valeur()||!ti.value.trim()||!bo.value.trim()){m.textContent="Il faut une photo, un titre et un texte de bouton.";return}const x={photo:ph.valeur(),titre:ti.value.trim(),texte:te.value.trim(),bouton:bo.value.trim(),lien:li.value,...tr.lire()};i<0?D.accueil.push(x):D.accueil[i]=x;fin(e,"Image enregistrée.")};
  fenetre(el("h2",{textContent:i<0?"Ajouter une image":"Modifier l'image"}),f)}

// version arabe : champs facultatifs ; sans eux, le site arabe montre le texte français
function arabe(o,champs){const L=champs.map(([k,t,max,long])=>[k,el(long?"textarea":"input",{value:Array.isArray(o[k])?o[k].join("\n"):o[k]||"",maxLength:max,dir:"rtl",lang:"ar"}),t]);
  return{zone:el("details",{className:"arabe"},el("summary",{textContent:"Version arabe (facultatif)"}),el("div",{className:"champs"},...L.map(([,i,t])=>champ(t,i)))),lire:()=>Object.fromEntries(L.map(([k,i])=>[k,/^(adresse|bandeau)_ar$/.test(k)?i.value.split("\n").map(s=>s.trim()).filter(Boolean):i.value.trim()]).filter(([,v])=>v.length))}}
const telOk=t=>{const c=t.replace(/[^\d+]/g,"").replace(/^00/,"+");return/^0\d{9}$/.test(c)||/^\+\d{9,15}$/.test(c)};
function vContact(v){const k=D.contact,ad=el("textarea",{value:k.adresse.join("\n")}),te=el("textarea",{value:k.telephones.join("\n")}),wa=el("input",{value:k.whatsapp,inputMode:"tel"}),ml=el("input",{type:"email",value:k.email||"",autocomplete:"off",placeholder:"Exemple : contact@exemple.com"}),ig=el("input",{value:k.instagram}),no=el("textarea",{value:D.note}),bd=el("textarea",{value:(D.bandeau||[]).join("\n")}),tr=arabe({...k,note_ar:D.note_ar,bandeau_ar:D.bandeau_ar},[["bandeau_ar","Bandeau en arabe, une phrase par ligne",400,true],["adresse_ar","Adresse en arabe",300,true],["note_ar","Texte sur les prix en arabe",600,true]]),m=el("p",{className:"msg",role:"alert"});
  const f=el("form",{noValidate:true},champ("Bandeau défilant en haut du site",bd,"Une phrase par ligne : horaires, livraison, offre du moment. Laissez vide pour le cacher."),champ("Adresse",ad,"Une information par ligne. Mettez les repères entre parenthèses."),champ("Téléphones",te,"Un numéro par ligne. Un numéro qui commence par 0 est considéré comme marocain."),champ("Numéro WhatsApp",wa,"Les demandes de devis arrivent sur ce numéro. Laissez vide pour ne pas utiliser WhatsApp."),champ("E-mail pour les demandes de devis",ml,"Après chaque changement d'adresse : attendez 10 minutes, envoyez une demande d'essai depuis le site, puis cliquez sur le lien de confirmation reçu par e-mail. Laissez vide pour ne pas utiliser l'e-mail."),champ("Nom du compte Instagram",ig),champ("Texte sur les prix",no,"Affiché en haut de la page des prix."),tr.zone,m,el("div",{className:"pied"},...valider()));
  f.onsubmit=e=>{e.preventDefault();const L=x=>x.value.split("\n").map(s=>s.trim()).filter(Boolean),t=L(te),a=L(ad),w=wa.value.trim(),mail=ml.value.trim(),g=ig.value.trim().replace(/^.*instagram\.com\//,"").replace(/^@/,"").replace(/[/?].*$/,"");
    m.textContent=!a.length?"Écrivez l'adresse.":!t.length||!t.every(telOk)?"Vérifiez les téléphones : 10 chiffres, ou un numéro qui commence par +.":w&&!telOk(w)?"Vérifiez le numéro WhatsApp.":mail&&!/^[^\s@<>",;?&]+@[^\s@<>",;?&]+\.[a-z]{2,}$/i.test(mail)?"Vérifiez l'adresse e-mail.":g&&!/^[\w.]+$/.test(g)?"Vérifiez le nom du compte Instagram.":"";if(m.textContent)return;
    D.contact={adresse:a,telephones:t,whatsapp:w,...(mail||"email"in k?{email:mail}:{}),instagram:g,...(z=>z.adresse_ar?{adresse_ar:z.adresse_ar}:{})(tr.lire())};D.note=no.value.trim();const na=tr.lire().note_ar;if(na)D.note_ar=na;else delete D.note_ar;const b1=L(bd),b2=tr.lire().bandeau_ar;if(b1.length||D.bandeau)D.bandeau=b1;if(b2)D.bandeau_ar=b2;else delete D.bandeau_ar;fin(e,"Coordonnées modifiées.")};
  v.append(haut("Coordonnées","Bandeau, adresse, téléphones et réseaux : ils apparaissent sur toutes les pages."),f)}

/* statistiques : lues chez GoatCounter avec une clé de lecture gardée sur cet appareil, jamais publiée */
const cleStats=v=>{const n="kama-stats",s=[localStorage,sessionStorage];try{if(v===undefined)return s[0].getItem(n)||s[1].getItem(n)||"";s.forEach(x=>x.removeItem(n));if(v)(stock(localStorage)?s[0]:s[1]).setItem(n,v)}catch{return""}};
let periode=30;
async function goat(chemin,q){let r;try{r=await fetch(`https://${D.stats}.goatcounter.com/api/v0/stats/${chemin}?${q}`,{cache:"no-store",headers:{Authorization:"Bearer "+cleStats(),"Content-Type":"application/json"}})}catch{throw new Souci("Impossible de joindre GoatCounter. Vérifiez le code et votre connexion.")}
  if(r.status==401||r.status==403)throw new Souci("La clé de lecture est refusée. Vérifiez qu'elle est bien copiée et qu'elle permet de lire les statistiques.");
  if(r.status==404)throw new Souci("Ce code GoatCounter n'existe pas.");if(r.status==429)throw new Souci("Trop de demandes. Attendez quelques secondes, puis réessayez.");if(!r.ok)throw new Souci("GoatCounter ne répond pas correctement (erreur "+r.status+").");return r.json()}
async function lireStats(){const f=new Date(),d=new Date(f-periode*864e5),base=()=>new URLSearchParams({start:d.toISOString(),end:f.toISOString()}),h=[];
  for(let i=0;i<6;i++){const q=base();q.set("limit",100);h.forEach(x=>q.append("exclude_paths",x.path_id));const r=await goat("hits",q);h.push(...(r.hits||[]));if(!r.more||!r.hits?.length)break;await new Promise(ok=>setTimeout(ok,350))}
  const vus={},devis={};let pages=0;for(const x of h){const m=/^\/?(vu|devis)-(.+)$/.exec(x.path);if(x.event&&m)(m[1]=="vu"?vus:devis)[m[2]]=((m[1]=="vu"?vus:devis)[m[2]]||0)+x.count;else if(!x.event)pages+=x.count}return{vus,devis,pages}}
function vStats(v){const pret=D.stats&&cleStats();v.append(haut("Statistiques","Les articles les plus regardés et les plus demandés."));
  const reglage=()=>{const co=el("input",{value:D.stats||"",placeholder:"Exemple : kamaino",autocomplete:"off"}),cl=el("input",{type:"password",value:"",autocomplete:"off",placeholder:cleStats()?"Clé déjà enregistrée":""}),m=el("p",{className:"msg",role:"alert"});
    const f=el("form",{noValidate:true},champ("Code GoatCounter",co,"Le début de votre adresse : kamaino si elle est kamaino.goatcounter.com."),champ("Clé de lecture",cl,"Elle reste sur cet appareil et n'est jamais publiée."),m,el("div",{className:"pied"},...valider()));
    f.onsubmit=e=>{e.preventDefault();const c=co.value.trim().toLowerCase().replace(/^https?:\/\//,"").replace(/\.goatcounter\.com.*$/,"");if(c&&!/^[a-z0-9-]+$/.test(c)){m.textContent="Le code contient seulement des lettres, des chiffres et des tirets.";return}
      if(cl.value.trim())cleStats(cl.value.trim());if(c!=(D.stats||""))D.stats=c;if(change())fin(e,"Réglage enregistré.");else dessiner()};return f};
  if(!pret){v.append(el("p",{textContent:D.stats?"Le compteur est actif. Collez la clé de lecture pour voir les chiffres sur cet appareil.":"Le compteur n'est pas encore activé. Créez un compte gratuit sur goatcounter.com, puis remplissez ces deux cases."}),reglage());return}
  const z=el("div"),p=el("div",{className:"puces",role:"group",ariaLabel:"Période"},...[[7,"7 jours"],[30,"30 jours"],[365,"12 mois"]].map(([j,t])=>el("button",{type:"button",textContent:t,ariaPressed:String(j==periode),onclick:()=>{periode=j;dessiner()}})));
  const moi=coche("Ne pas compter mes propres visites depuis cet appareil",(()=>{try{return localStorage.getItem("skipgc")=="t"}catch{}})());moi.i.onchange=()=>{try{moi.i.checked?localStorage.setItem("skipgc","t"):localStorage.removeItem("skipgc")}catch{}};
  v.append(p,z,el("details",{},el("summary",{textContent:"Réglages du compteur"}),moi.l,reglage(),el("p",{},el("a",{href:`https://${D.stats}.goatcounter.com`,target:"_blank",rel:"noopener",textContent:"Ouvrir GoatCounter"}))));
  z.textContent="Chargement...";const pour=periode;lireStats().then(s=>{if(pour!=periode)return;
    const l=D.articles.map(a=>({a,n:s.vus[a.id]||0,d:s.devis[a.id]||0})),t=l.filter(x=>x.n||x.d).sort((x,y)=>y.n-x.n||y.d-x.d),zero=l.filter(x=>!x.n&&!x.d),max=Math.max(1,...t.map(x=>x.n)),som=k=>t.reduce((q,x)=>q+x[k],0),nb=x=>x.toLocaleString("fr-FR");
    z.replaceChildren(el("div",{className:"chiffres"},...[[s.pages,"visites de pages"],[som("n"),"vues d'articles"],[som("d"),"clics sur « devis »"]].map(([n,x])=>el("div",{},el("b",{textContent:nb(n)}),x))),
      t.length?el("ol",{className:"classement"},...t.map(x=>el("li",{},image(x.a.photo),el("div",{},el("b",{textContent:x.a.nom}),el("small",{textContent:`${nb(x.n)} vue${x.n>1?"s":""}, ${nb(x.d)} clic${x.d>1?"s":""} sur « devis »`}),el("meter",{min:0,max,value:x.n,ariaLabel:"Vues"}))))):el("p",{textContent:"Aucun article regardé sur cette période. Les premiers chiffres arrivent après la visite de clients."}),
      zero.length&&t.length?el("details",{},el("summary",{textContent:`${zero.length} articles jamais regardés sur cette période`}),el("ul",{className:"aide"},...zero.map(x=>el("li",{textContent:x.a.nom})))):"")}).catch(x=>{z.replaceChildren(el("p",{className:"msg",textContent:texteErreur(x)}))})}
async function vHistorique(v){const z=el("div",{textContent:"Chargement..."});v.append(haut("Versions précédentes","En cas d'erreur, rouvrez une ancienne version, vérifiez-la, puis publiez."),z);
  try{const l=await api(`/commits?sha=${BRANCHE}&path=${FICHIER}&per_page=20`);z.replaceChildren(...l.map((c,i)=>el("div",{className:"ligne"},el("div"),el("div",{},el("b",{textContent:new Date(c.commit.committer.date).toLocaleString("fr-FR",{dateStyle:"long",timeStyle:"short"})}),el("small",{textContent:c.commit.message.split("\n")[0]})),el("div",{className:"actions"},i?btn("Rouvrir",()=>{const f=async()=>{try{D=(await fichier(c.sha)).d;onglet="articles";dessiner();toast("Ancienne version ouverte. Vérifiez, puis publiez.")}catch(x){toast(texteErreur(x))}};change()?demander("Remplacer vos changements ?","Vos changements non publiés seront perdus.","Oui, remplacer",f):f()},"clair"):"Version actuelle"))))}catch(x){z.textContent=texteErreur(x)}}
function vAide(v){v.append(haut("Aide","Ce qu'il faut savoir pour gérer le site."),el("ol",{className:"aide"},...["Dans « Articles », touchez « Modifier » pour changer la photo, le titre, la description ou le prix.","Touchez « Valider et publier », puis attendez le message « C'est publié ».","Pour changer plusieurs articles à la fois, touchez « Valider sans publier » à chaque fois, puis « Publier sur le site » en bas de l'écran.","Attendez environ 2 minutes, puis actualisez le site pour voir le résultat.","« Nouveauté » et « Meilleure vente » : cochez ces cases dans la fiche pour ranger l'article dans ces deux rubriques.","Pour la version arabe : ouvrez « Version arabe » dans la fiche et écrivez le titre et la description.","Pour des ventes flash : ouvrez l'onglet « Ventes flash », ajoutez des articles avec leur remise, puis choisissez la date de fin.","Pour une promotion : cochez « Article en promotion », vérifiez l'ancien prix, puis écrivez le nouveau prix dans « Prix ».","Plusieurs photos par article : dans la fiche, touchez « Ajouter des photos ». La première est celle que le client voit dans la liste.","Matelas : dans la fiche, ouvrez « Tailles et prix » et écrivez le prix normal de chaque taille. Le site affiche « à partir de » avec le plus petit prix. Une remise s'applique à toutes les tailles.","Pour une belle photo : bonne lumière, téléphone bien stable, meuble en entier.","En cas d'erreur après publication, allez dans « Versions précédentes ».","Ne donnez votre clé d'accès à personne. Si vous perdez votre téléphone, prévenez tout de suite le propriétaire du site."].map(t=>el("li",{textContent:t}))))}

/* publication */
function resume(){const r=[],o=new Map(orig.articles.map(a=>[a.id,a])),n=new Set(D.articles.map(a=>a.id));
  for(const a of D.articles){const b=o.get(a.id);if(!b)r.push(`Ajouté : ${a.nom} (${prixTxt(a)})`);else if(JSON.stringify(a)!=JSON.stringify(b))r.push(`Modifié : ${a.nom}`+(prixTxt(a)!=prixTxt(b)?`, prix ${prixTxt(b)} → ${prixTxt(a)}`:"")+(!a.promo!=!b.promo?a.promo?", en promotion":", fin de promotion":"")+(!a.epuise!=!b.epuise?a.epuise?", épuisé":", de nouveau disponible":"")+(!a.masque!=!b.masque?a.masque?", masqué":", visible de nouveau":""))}
  for(const b of orig.articles)if(!n.has(b.id))r.push("Supprimé : "+b.nom);
  for(const[k,t]of[["rubriques","Rubriques modifiées"],["accueil","Images d'accueil modifiées"],["contact","Coordonnées modifiées"],["note","Texte sur les prix modifié"],["note_ar","Texte arabe sur les prix modifié"],["stats","Compteur de visites modifié"],["bandeau","Bandeau modifié"],["flash","Date des ventes flash modifiée"],["bandeau_ar","Bandeau arabe modifié"]])if(JSON.stringify(D[k])!=JSON.stringify(orig[k]))r.push(t);
  return r.length?r:["Ordre des articles modifié"]}
$("#annuler").onclick=()=>demander("Annuler tous vos changements ?","Tout ce qui n'est pas publié sera perdu.","Oui, tout annuler",()=>{D=copie(orig);nouvelles.clear();dessiner()});
$("#publier").onclick=()=>ouvrirPublication(false);
// direct : publie sans redemander quand il n'y a qu'un seul changement
// une vente flash sans date de fin ne s'affiche pas : on la demande avant de publier
const sansDate=()=>{const f=Date.parse(D.flash?.fin||"")||0,avant=new Set(orig.articles.filter(a=>a.flash).map(a=>a.id));return f<=Date.now()&&D.articles.some(a=>a.flash&&!avant.has(a.id))};
function ouvrirPublication(direct){if(sansDate()){onglet="flash";dessiner();scrollTo(0,0);fenetre(el("h2",{textContent:"Il manque la date de fin"}),el("p",{textContent:"Sans date de fin, les ventes flash ne s'affichent pas sur le site. Vérifiez la date proposée, puis touchez « Valider et publier »."}),el("div",{className:"pied"},btn("Choisir la date",()=>dlg.close())));return}
  const r=resume(),m=el("p",{className:"msg",role:"alert"}),non=btn("Pas encore",()=>dlg.close(),"clair"),oui=btn("Oui, publier",async()=>{
    if(occupe)return;occupe=oui.disabled=non.disabled=true;oui.textContent="Publication en cours...";m.textContent="";
    try{await publier(r);dessiner();fenetre(el("h2",{textContent:"C'est publié"}),el("p",{textContent:"Attendez 2 minutes, puis actualisez le site pour voir le résultat. Parfois, il faut un peu plus de temps."}),el("div",{className:"pied"},btn("D'accord",()=>dlg.close())))}catch(x){m.textContent=texteErreur(x);oui.textContent="Réessayer"}occupe=oui.disabled=non.disabled=false});
  fenetre(el("h2",{textContent:"Publier ces changements ?"}),el("ul",{},...r.slice(0,40).map(t=>el("li",{textContent:t})),r.length>40&&el("li",{textContent:`et ${r.length-40} autres`})),m,el("div",{className:"pied"},oui,non));if(direct&&r.length==1)oui.click()}
dlg.addEventListener("cancel",e=>{if(occupe)e.preventDefault()});
async function publier(r){
  const parent=await tete(),actuel=await api(`/contents/${FICHIER}?ref=${parent}`);
  if(actuel.sha!=blobSha)throw new Souci("Une autre personne a publié des changements entre-temps. Notez les vôtres, touchez « Tout annuler », puis rechargez la page.");
  const texte=ENTETE+JSON.stringify(D,null,1)+";\n",arbre=[],blob=async(path,content)=>arbre.push({path,mode:"100644",type:"blob",sha:(await api("/git/blobs",{content,encoding:"base64"})).sha});
  for(const[p,f]of nouvelles)if(JSON.stringify(D).includes(`"${p}"`)){await blob(`photos/${p}.jpg`,await blobB64(f.grande));await blob(`photos/mini/${p.split("/").pop()}.jpg`,await blobB64(f.mini))}
  await blob(FICHIER,versB64(texte));const sha=arbre.at(-1).sha;
  const base=(await api("/git/commits/"+parent)).tree.sha,t=await api("/git/trees",{base_tree:base,tree:arbre});
  const c=await api("/git/commits",{message:("Admin : "+r.join(" ; ")).slice(0,200),tree:t.sha,parents:[parent]});
  await api("/git/refs/heads/"+BRANCHE,{sha:c.sha,force:false},"PATCH");orig=copie(D);blobSha=sha}

const k0=stock(sessionStorage)||stock(localStorage);if(k0)entrer(k0).catch(x=>{cle="";$("#cmsg").textContent=texteErreur(x)});
