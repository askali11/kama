// Fonctionnement du site. Le contenu est dans donnees.js, modifiable depuis la page admin/.
{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
document.documentElement.classList.add("js");
const intl=t=>{t=String(t||"").replace(/[^\d+]/g,"").replace(/^00/,"+");return t[0]=="+"?t:t[0]=="0"?"+212"+t.slice(1):t?"+"+t:""};
// langue : arabe si choisie, avec retour au français quand une traduction manque
const ar=document.documentElement.lang=="ar",t=s=>ar&&AR[s]||s;
const D=structuredClone(DONNEES),BRUT=DONNEES.contact,K=D.contact;
// ventes flash : après la date de fin, l'ancien prix revient tout seul
const FIN=Date.parse(D.flash?.fin||"")||0,FLASH=FIN>Date.now();
D.articles.forEach(a=>{if(a.flash&&!FLASH){if(a.ancien)a.prix=a.ancien;a.promo=a.flash=false;delete a.ancien;delete a.remise}});
// tailles : prix normaux ; la remise en % s'applique à toutes, et « à partir de » est le plus petit prix
const reduit=(p,r)=>p*(100-r)/100<100?Math.round(p*(100-r))/100:Math.floor(p*(100-r)/100+1e-6);
D.articles.forEach(a=>{if(!a.tailles?.length)return;const l=a.tailles.map(x=>x.p).filter(p=>p!=null),m=l.length?Math.min(...l):null;a.unite="";if(m!=null&&a.promo&&a.remise>0){a.ancien=m;a.prix=reduit(m,a.remise)}else{a.prix=m;delete a.ancien;delete a.remise}});
D.articles.forEach(a=>{a.nomFr=a.nom;a.tout=[a.nom,a.nom_ar,a.desc,a.desc_ar,a.marque].join(" ")});
if(ar){const tr=(o,...k)=>k.forEach(c=>{if(o[c+"_ar"]?.length)o[c]=o[c+"_ar"]});D.articles.forEach(a=>{tr(a,"nom","desc","techno","confort");for(const k of["hauteur","garantie"])if(a[k])a[k]=a[k].replace(/\bcm\b/i,"سم").replace(/(\d+)\s*ans?\b/i,(m,n)=>n+(n>10?" سنة":" سنوات"))});D.rubriques.forEach(a=>tr(a,"nom","texte"));D.accueil.forEach(a=>tr(a,"titre","texte","bouton"));tr(D,"note","bandeau");tr(K,"adresse");
  document.title=t(document.title);const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){const s=n.data.trim().replace(/\s+/g," ");if(AR[s])n.data=n.data.replace(n.data.trim(),AR[s])}
  $$("[placeholder],[aria-label],[alt]").forEach(e=>["placeholder","aria-label","alt"].forEach(k=>{const s=e.getAttribute(k);if(AR[s])e.setAttribute(k,AR[s])}))}
const WHATSAPP=intl(K.whatsapp).slice(1),INSTAGRAM=K.instagram?"https://www.instagram.com/"+encodeURIComponent(K.instagram):"";
const ART=D.articles.filter(a=>!a.masque&&D.rubriques.some(c=>c.id==a.cat)),RUB=[...D.rubriques.filter(c=>!c.realisation),...D.rubriques.filter(c=>c.realisation)].filter(c=>ART.some(a=>a.cat==c.id));
const CATEGORIES=Object.fromEntries(D.rubriques.map(c=>[c.id,c.nom])),real1=id=>D.rubriques.some(c=>c.id==id&&c.realisation);
const el=(t,p={},...e)=>{const n=Object.assign(document.createElement(t),p);n.append(...e);return n};
const calme=matchMedia("(prefers-reduced-motion:reduce)").matches;
const mini=p=>"photos/mini/"+p.split("/").pop()+(p.startsWith("ajouts/")?".jpg":".webp"), grande=p=>"photos/"+p+".jpg";
const dh=n=>n.toLocaleString("fr-FR",{minimumFractionDigits:n%1?2:0})+" "+t("DH");
const prixTexte=p=>p.prix==null?t("Prix sur devis"):t("À partir de")+" "+dh(p.prix)+(p.unite?" "+p.unite:"");
const enPromo=p=>p.promo&&p.prix!=null&&p.ancien>p.prix;
const baisse=p=>p.remise?Math.max(1,Math.floor(p.remise+1e-9)):Math.max(1,Math.floor(100-p.prix/p.ancien*100+1e-9)),moins=n=>ar?n+"%":"-"+n+" %";
const barre=p=>el("s",{ariaLabel:t("Ancien prix")+" : "+dh(p.ancien),textContent:dh(p.ancien)});
// statistiques GoatCounter, sans cookies : actives seulement si un code est réglé dans admin/
const attente=[];
const compter=(quoi,p)=>{const e={path:quoi+"-"+p.id,title:p.nomFr,event:true};if(!D.stats)return;try{window.goatcounter?.count?goatcounter.count(e):attente.push(e)}catch{}};
if(/^[a-z0-9-]+$/.test(D.stats||"")){window.goatcounter={path:location.pathname};const c=el("script",{async:true,src:"https://gc.zgo.at/count.js",onload:()=>attente.splice(0).forEach(e=>{try{goatcounter.count(e)}catch{}})});c.dataset.goatcounter=`https://${D.stats}.goatcounter.com/count`;document.head.append(c)}
const accueil=!!$("#devis"), wa=/^\d{10,15}$/.test(WHATSAPP);
const lienWA=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;

// les articles d'une rubrique « avec page produit », ou avec des tailles, s'ouvrent sur produit.html
const aPage=p=>!!(p.tailles?.length||D.rubriques.find(r=>r.id==p.cat)?.fiche),page=p=>"produit.html?id="+encodeURIComponent(p.id);
// la première photo est la principale ; « photos » contient les autres vues du même article
const vues=p=>[p.photo,...(p.photos||[])];
/* cartes produits */
function carte(p){
  const c=document.createElement("article");c.className="carte rv";
  c.innerHTML=`<button class="photo" type="button"><img loading="lazy" width="400" height="400"></button><div class="txt"><small></small><h3></h3><p class="desc"></p><p class="prix"></p><a>${t("Demander un devis")}</a></div>`;
  if(aPage(p)){const l=el("a",{className:"photo page",href:page(p)});l.append(...$(".photo",c).childNodes);$(".photo",c).replaceWith(l)}
  const i=$("img",c);i.src=mini(p.photo);i.alt=p.nom;
  $(".photo",c).setAttribute("aria-label",t(aPage(p)?"Voir la fiche":"Agrandir la photo")+" : "+p.nom);
  $("small",c).textContent=p.marque||CATEGORIES[p.cat];$("h3",c).textContent=p.nom;$("h3",c).dir="auto";$(".desc",c).dir="auto";p.desc?$(".desc",c).textContent=p.desc:$(".desc",c).remove();
  const x=$(".prix",c);
  if(p.prix==null)x.innerHTML="<b>"+t("Sur devis")+"</b>";
  else{x.replaceChildren(t("À partir de")+" ",...(enPromo(p)?[barre(p)]:[]),el("b",{textContent:dh(p.prix)+(p.unite?" "+p.unite:"")}))}
  const e=(t,k)=>{const s=document.createElement("span");s.className="eti "+k;s.textContent=t;$(".photo",c).append(s)};
  if(p.prov)e(t("Photo provisoire"),"");else if(p.nouveau)e(t("Nouveau"),"neuf");if(p.epuise){e(t("Épuisé"),"epuise");c.classList.add("fini")}else if(p.promo)e(enPromo(p)?t(p.flash?"Vente flash":"Promo")+" "+moins(baisse(p)):t("Promo"),"promo");
  if(p.photos?.length)e(vues(p).length+" "+t("photos"),"nbp");
  const a=$(".txt>a",c);a.href=(accueil?"":"index.html?produit="+p.id)+"#devis";
  if(aPage(p)){a.textContent=t(p.tailles?.length?"Voir les tailles et les prix":"Voir la fiche");a.href=page(p);return c}
  if(p.epuise)a.textContent=t("Demander la disponibilité");
  a.onclick=()=>{compter("devis",p);if(accueil)choisir(p.nom,p.cat)};
  return c;
}
function remplir(zone,liste){zone.replaceChildren(...liste.map(p=>{const c=carte(p);if(!aPage(p))$(".photo",c).onclick=()=>{const l=liste.filter(x=>!aPage(x));ouvrir(l,l.indexOf(p))};return c}));reveler(zone)}

/* apparition au défilement */
const io="IntersectionObserver"in window&&!calme?new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){e.target.classList.add("vu");io.unobserve(e.target)}}),{rootMargin:"0px 0px -6% 0px"}):null;
function reveler(r=document){$$(".rv:not(.vu)",r).forEach(e=>io?io.observe(e):e.classList.add("vu"))}

const partager=async(p,b)=>{const url=new URL(aPage(p)?page(p):"tarifs.html?article="+p.id,location.href).href;try{if(navigator.share)await navigator.share({title:p.nom,text:p.nom+", "+prixTexte(p),url});else{await navigator.clipboard.writeText(url);b.textContent=t("Lien copié")}}catch{}};
/* photo agrandie : flèches, glissement, pincement, double appui */
const z=document.createElement("dialog");z.id="zoom";z.setAttribute("aria-label",t("Photo agrandie"));
z.innerHTML=`<div class="vue"><img alt=""></div><div class="vues" role="group" aria-label="${t("Photos de cet article")}"></div><button class="x" type="button" aria-label="${t("Fermer")}">✕</button><button class="g" type="button" aria-label="${t("Photo précédente")}">‹</button><button class="d" type="button" aria-label="${t("Photo suivante")}">›</button><p><span></span><small></small><b></b><i class="act"><button class="pt" type="button">Partager</button><a class="pt" href="#devis"></a></i></p>`;
document.body.append(z);
const vue=$(".vue",z),im=$("img",z);let L=[],n=0,compte=null,k=1,x=0,y=0;const doigts=new Map();let dep=null,dernier=0,bouge=false;
const poser=()=>{const w=vue.clientWidth*(k-1)/2,h=vue.clientHeight*(k-1)/2;x=k>1?Math.max(-w,Math.min(w,x)):x;y=k>1?Math.max(-h,Math.min(h,y)):0;im.style.transform=`translate(${x}px,${y}px) scale(${k})`;im.style.cursor=k>1?"grab":"zoom-in"};
function montrer(i){n=(i+L.length)%L.length;k=1;x=y=0;poser();const{p,f,j}=L[n],T=vues(p);im.src=grande(f);im.alt=p.nom+(T.length>1?` (${j+1}/${T.length})`:"");
  const V=$(".vues",z);V.hidden=T.length<2;
  if(compte!=p)V.replaceChildren(...(T.length>1?T:[]).map((f,i)=>{const b=el("button",{type:"button"},el("img",{src:mini(f),alt:""}));b.setAttribute("aria-label",`${t("Image")} ${i+1}`);b.onclick=()=>montrer(L.findIndex(v=>v.p==p&&v.j==i));return b}));
  [...V.children].forEach((b,i)=>b.setAttribute("aria-current",i==j));V.children[j]?.scrollIntoView({block:"nearest",inline:"nearest"});if(T[j+1])new Image().src=grande(T[j+1]);
  $("span",z).textContent=p.nom+(p.prov?` (${t("photo provisoire")})`:"");$("small",z).textContent=p.desc||"";$("b",z).replaceChildren(prixTexte(p),...(enPromo(p)?[" ",barre(p)]:[]),p.epuise?` (${t("épuisé")})`:"");
  const a=$("a.pt",z),s=$("button.pt",z);a.textContent=t(p.epuise?"Demander la disponibilité":"Demander un devis");a.href=(accueil?"":"index.html?produit="+p.id)+"#devis";
  a.onclick=e=>{compter("devis",p);if(accueil){e.preventDefault();choisir(p.nom,p.cat);z.close();setTimeout(()=>$("#devis").scrollIntoView(),80)}};
  s.textContent=t("Partager");s.onclick=()=>partager(p,s);if(compte!=p){compte=p;compter("vu",p)}}
function ouvrir(l,i,vue=0){L=l.flatMap(p=>vues(p).map((f,j)=>({p,f,j})));compte=null;z.showModal();montrer(L.findIndex(v=>v.p==l[i]&&v.j==vue));document.documentElement.style.overflow="hidden";try{history.pushState({zoom:1},"")}catch{}}
z.addEventListener("close",()=>{document.documentElement.style.overflow="";doigts.clear();if(history.state?.zoom)history.back()});
addEventListener("popstate",()=>{if(z.open)z.close()}); // le bouton Retour du téléphone ferme la photo
$(".x",z).onclick=()=>z.close();$(".g",z).onclick=()=>montrer(n-1);$(".d",z).onclick=()=>montrer(n+1);
z.onkeydown=e=>{if(e.key=="ArrowLeft")montrer(n-1);if(e.key=="ArrowRight")montrer(n+1)};
const ecart=()=>{const[a,b]=[...doigts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
vue.onpointerdown=e=>{vue.setPointerCapture(e.pointerId);doigts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(doigts.size==1)bouge=false;dep={x:e.clientX-x,y:e.clientY-y,cx:e.clientX,d:doigts.size==2?ecart():0,k}};
vue.onpointermove=e=>{if(!doigts.has(e.pointerId)||!dep)return;doigts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(doigts.size==2){bouge=true;k=Math.max(1,Math.min(5,dep.k*ecart()/dep.d))}
  else{if(Math.abs(e.clientX-dep.cx)>8)bouge=true;x=e.clientX-dep.x;y=e.clientY-dep.y}poser()};
const lever=e=>{if(!doigts.delete(e.pointerId))return;
  if(doigts.size){const a=[...doigts.values()][0];dep={x:a.x-x,y:a.y-y,cx:a.x,d:0,k};return}
  if(k<=1){const dx=x;x=0;poser();if(e.type=="pointerup"&&dep&&dep.k==1&&Math.abs(dx)>60){montrer(n+(dx<0?1:-1));return}}
  if(!bouge&&e.type=="pointerup"){const t=e.timeStamp;if(t-dernier<350||e.pointerType=="mouse"){k=k>1?1:2.5;x=k>1?(vue.clientWidth/2-e.clientX)*1.5:0;y=k>1?(vue.clientHeight/2-e.clientY)*1.5:0;poser();dernier=0}else dernier=t}};
vue.onpointerup=vue.onpointercancel=lever;
vue.onwheel=e=>{e.preventDefault();k=Math.max(1,Math.min(5,k*(e.deltaY<0?1.15:.87)));if(k==1)x=0;poser()};

/* menu et en-tête */
const h=$("header");addEventListener("scroll",()=>h.classList.toggle("bas",scrollY>30),{passive:true});
$("#menu").onclick=e=>e.currentTarget.setAttribute("aria-expanded",h.classList.toggle("ouvert"));
$$("nav a").forEach(a=>a.addEventListener("click",()=>{h.classList.remove("ouvert");$("#menu").setAttribute("aria-expanded",false)}));

/* bandeau défilant : une copie lisible, les autres seulement pour l'effet ; un appui le met en pause */
const vf=ART.filter(a=>a.flash&&enPromo(a)&&!a.epuise),offre=vf.length?t("Jusqu'à")+" "+moins(Math.max(...vf.map(baisse)))+" "+t("sur une sélection d'articles"):"";
const bd=$("#bandeau"),ms=[...(offre?[t("Ventes flash")+(ar?": ":" : ")+(ar?offre:offre[0].toLowerCase()+offre.slice(1))]:[]),...(D.bandeau||[])];
if(!ms.length)bd.hidden=true;else{
  const groupe=c=>{const p=el("p",{},...ms.map(m=>el("span",{textContent:m,dir:"auto"})));if(c)p.setAttribute("aria-hidden","true");return p};
  const un=groupe(false);bd.replaceChildren(un);
  if(!calme){const piste=el("div",{className:"piste"},un);bd.replaceChildren(piste);
    const n=Math.ceil(Math.max(2600,innerWidth)/Math.max(100,un.getBoundingClientRect().width));piste.append(...Array.from({length:n*2-1},()=>groupe(true)));
    piste.style.animationDuration=piste.scrollWidth/2/45+"s";bd.onclick=()=>bd.classList.toggle("stop")}
}

/* recherche et langue */
const loupe=$("#loupe"),boite=$("#cherche");loupe.onclick=()=>{const q=$("#q");if(q){q.scrollIntoView({block:"center"});q.focus();return}boite.hidden=!boite.hidden;loupe.setAttribute("aria-expanded",!boite.hidden);if(!boite.hidden)$("input",boite).focus()};
const lg=$("#langue");lg.textContent=ar?"Français":"العربية";lg.lang=ar?"fr":"ar";lg.onclick=()=>{const v=ar?"fr":"ar";try{localStorage.setItem("kama-langue",v)}catch{}const u=new URL(location.href);u.searchParams.set("lang",v);location.href=u.href;if(u.hash)location.reload()};
const speciales=[["ventes-flash","Ventes flash",p=>vf.includes(p)],["nouveautes","Nouveautés",p=>p.nouveau],["meilleures-ventes","Meilleures ventes",p=>p.best]].map(([id,nom,f])=>({id,nom:t(nom),l:ART.filter(f)})).filter(x=>x.l.length);
$$("[data-si]").forEach(e=>e.hidden=!speciales.some(x=>x.id==e.dataset.si));

/* textes modifiables : adresse, téléphones, Instagram, carrousel, collections */
const lien=(a,v)=>{if(v=="realisations")a.href="#realisations";else if(v=="devis")a.href="#devis";else if(real1(v)){a.href="#realisations";a.dataset.cat=v}else a.href=CATEGORIES[v]?"tarifs.html#"+v:"tarifs.html";return a};
const carteURL="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(BRUT.adresse.filter(l=>!l.trim().startsWith("(")).join(" "));
$$("[data-adresse]").forEach(e=>e.replaceChildren(...K.adresse.flatMap((l,i)=>i?[el("br"),l]:[l])));
$$("[data-adresse1]").forEach(e=>e.textContent=K.adresse[0]||"");$$("[data-carte]").forEach(e=>e.href=carteURL);
$$(".num").forEach(e=>{if(!K.telephones.length)return e.remove();e.replaceChildren(e.firstElementChild,...K.telephones.flatMap((t,i)=>{const a=el("a",{href:"tel:"+intl(t),textContent:t,dir:"ltr"});return i?[el("span",{textContent:"|",ariaHidden:"true"}),a]:[a]}))});
$$("[data-insta]").forEach(e=>{if(!INSTAGRAM)return e.remove();e.href=INSTAGRAM;e.lastChild.textContent=K.instagram});
$$("[data-note]").forEach(e=>e.textContent=D.note);
if($(".slides")&&D.accueil.length)$(".slides").replaceChildren(...D.accueil.map((d,i)=>el("div",{className:"slide"+(i?"":" on")},el("div",{},el(i?"h2":"h1",{textContent:d.titre}),el("p",{textContent:d.texte}),lien(el("a",{className:"btn",textContent:d.bouton}),d.lien)),el("img",{src:grande(d.photo),alt:""}))));
if($(".tuiles"))$(".tuiles").replaceChildren(...D.rubriques.filter(c=>c.photo&&RUB.includes(c)).map(c=>lien(el("a",{className:"tuile rv"},el("img",{src:grande(c.photo),alt:"",loading:"lazy"}),el("div",{},el("h3",{textContent:c.nom}),el("span",{textContent:c.texte}))),c.id)));

/* bouton de contact */
const b=$("#contact");b.href=wa?lienWA(t("Bonjour, je voudrais un renseignement.")):INSTAGRAM||"tel:"+intl(K.telephones[0]);b.textContent=t(wa?"Commander sur WhatsApp":INSTAGRAM?"Écrire sur Instagram":"Appeler");
const logo=n=>{const i=document.createElement("i");i.className="ic fa-"+(n=="phone"?"solid":"brands")+" fa-"+n;i.setAttribute("aria-hidden",true);return i};b.prepend(logo(wa?"whatsapp":INSTAGRAM?"instagram":"phone"));
if(wa)$$("[data-wa]").forEach(e=>{const a=document.createElement("a");a.href=b.href;a.target="_blank";a.rel="noopener";a.append(logo("whatsapp"),t("Écrire sur WhatsApp"));e.replaceChildren(a)});

if($("#fiche"))b.hidden=true;

/* carrousel d'accueil */
const s=$(".slides");
if(s){
  const S=$$(".slide",s),P=$(".pts"),pause=$("#pause");let i=0,auto=!calme,tm;
  const pts=S.map((_,j)=>{const q=document.createElement("button");q.type="button";q.setAttribute("aria-label",t("Image")+" "+(j+1));q.onclick=()=>aller(j);P.insertBefore(q,pause);return q});
  const maj=()=>{S.forEach((e,j)=>e.classList.toggle("on",j==i));pts.forEach((e,j)=>e.setAttribute("aria-current",j==i))};
  const aller=j=>{i=(j+S.length)%S.length;s.scrollTo({left:i*s.clientWidth,behavior:calme?"auto":"smooth"});maj();relancer()};
  const relancer=()=>{clearInterval(tm);if(auto)tm=setInterval(()=>{if(!document.hidden&&!z.open&&!s.matches(":hover"))aller(i+1)},5000);pause.textContent=t(auto?"Pause":"Lecture")};
  s.addEventListener("scroll",()=>{const j=Math.round(s.scrollLeft/s.clientWidth);if(Math.abs(s.scrollLeft-j*s.clientWidth)<4&&j!=i){i=j;maj();relancer()}},{passive:true});
  s.onkeydown=e=>{if(e.key=="ArrowRight"){e.preventDefault();aller(i+1)}if(e.key=="ArrowLeft"){e.preventDefault();aller(i-1)}};
  addEventListener("resize",()=>s.scrollTo({left:i*s.clientWidth,behavior:"instant"}));
  pause.onclick=()=>{auto=!auto;relancer()};maj();relancer();
}

/* accueil : prix et réalisations */
if(offre&&$("#compte")){
  $("#jusqua").textContent=offre;const cz=$("#compte"),un=["jours","heures","min","s"].map(u=>{const b=el("b");cz.append(el("span",{},b,t(u)));return b});
  const tic=()=>{const r=Math.floor((FIN-Date.now())/1000);if(r<=0){clearInterval(ti);location.reload();return}[Math.floor(r/86400),Math.floor(r/3600)%24,Math.floor(r/60)%60,r%60].forEach((v,i)=>un[i].textContent=i?String(v).padStart(2,"0"):v)},ti=setInterval(tic,1000);tic()}
const rail=$("#rail");
if(rail){
  remplir(rail,ART.filter(p=>p.vedette));speciales.forEach(x=>remplir($(`[data-rail="${x.id}"]`),x.l));
  $$("[data-pas]").forEach(q=>q.onclick=()=>{const r=$(".rail",q.closest("section"));r.scrollBy({left:q.dataset.pas*r.clientWidth*(ar?-.8:.8),behavior:"smooth"})});
}
function puces(zone,cles,suite){zone.replaceChildren(...cles.map(([v,t])=>{const q=document.createElement("button");q.type="button";q.textContent=t;q.dataset.v=v;q.onclick=()=>activer(v);return q}));
  const activer=v=>{$$("button",zone).forEach(q=>q.setAttribute("aria-pressed",q.dataset.v==v));suite(v)};return activer}
const real=$("#galerie");
if(real){
  const cles=RUB.filter(c=>c.realisation).map(c=>[c.id,c.nom]);
  const act=puces($("#filtres"),[["tout",t("Tout voir")],...cles],v=>remplir(real,ART.filter(p=>real1(p.cat)&&(v=="tout"||p.cat==v))));act("tout");
  $$("[data-cat]").forEach(a=>a.addEventListener("click",()=>act(a.dataset.cat)));
}

/* page des prix */
const cat=$("#catalogue");
if(cat){
  let v="tout",mots=[];const tri=$("#tri"),qi=$("#q"),tous=RUB.flatMap(c=>ART.filter(a=>a.cat==c.id));
  // recherche sans accents ni majuscules, en français et en arabe
  const norme=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[’']/g," ");
  const rubs=Object.fromEntries(DONNEES.rubriques.map(c=>[c.id,c.nom+" "+(c.nom_ar||"")]));tous.forEach(p=>p.index=norme(p.tout+" "+rubs[p.cat]));
  const chercher=()=>{mots=norme(qi.value).split(/\s+/).filter(Boolean).map(m=>m.length>3?m.replace(/[sx]$/,"").replace(/^ال/,""):m);v="tout";$$("#filtres button").forEach(q=>q.setAttribute("aria-pressed",q.dataset.v=="tout"));maj()};
  const maj=()=>{const sp=speciales.find(x=>x.id==v);let l=(sp?tous.filter(p=>sp.l.includes(p)):tous.filter(p=>v=="tout"||p.cat==v)).filter(p=>mots.every(m=>p.index.includes(m)));if(tri.value)l=[...l].sort((a,b)=>(a.prix==null)-(b.prix==null)||tri.value*(a.prix-b.prix));remplir(cat,l);$("#nb").textContent=l.length+" "+t(l.length>1?"articles":"article");
    if(!l.length)cat.append(el("p",{className:"vide"},el("b",{textContent:t("Aucun article trouvé.")}),el("a",{href:b.href,target:"_blank",rel:"noopener",textContent:t("Essayez un autre mot, ou demandez-nous directement.")})))};
  const act=puces($("#filtres"),[["tout",t("Tout voir")],...speciales.map(x=>[x.id,x.nom]),...RUB.map(c=>[c.id,c.nom])],c=>{v=c;qi.value="";mots=[];maj()});
  tri.onchange=maj;const lire=()=>act(CATEGORIES[location.hash.slice(1)]||speciales.some(x=>x.id==location.hash.slice(1))?location.hash.slice(1):"tout");addEventListener("hashchange",lire);lire();
  qi.oninput=chercher;qi.form.onsubmit=e=>{e.preventDefault();qi.blur()};const dem=new URLSearchParams(location.search).get("q");if(dem){qi.value=dem;chercher()}
  // lien partagé vers un article : tarifs.html?article=ID
  const voulu=ART.find(a=>a.id==new URLSearchParams(location.search).get("article"));if(voulu&&aPage(voulu))location.replace(page(voulu));else if(voulu){act(voulu.cat);const l=ART.filter(a=>a.cat==voulu.cat);setTimeout(()=>ouvrir(l,l.indexOf(voulu)),0)}
}

/* page produit : photos, fiche technique, tailles et prix, commande par WhatsApp */
const tailleTxt=x=>/^\d+x\d+$/.test(x)?x+" "+(ar?"سم":"cm"):x;
const fiche=$("#fiche");
if(fiche){
  const p=ART.find(a=>a.id==new URLSearchParams(location.search).get("id"));
  if(!p)fiche.replaceChildren(el("div",{className:"vide"},el("h1",{textContent:t("Cet article n'est plus disponible.")}),el("a",{className:"btn",href:"tarifs.html",textContent:t("Voir tous les prix")})));
  else{
    document.title=p.nom+" | Kamaino Ameublement";
    const V=vues(p);let vue=0,tl=p.tailles?.length?p.tailles.find(x=>x.p!=null)||p.tailles[0]:null,nb=1;
    const prixDe=x=>x?x.p==null?null:enPromo(p)?reduit(x.p,p.remise):x.p:p.prix,ancienDe=x=>enPromo(p)?x?x.p:p.ancien:null;
    const im=el("img",{alt:p.nom}),gr=el("button",{type:"button",className:"photo",onclick:()=>ouvrir([p],0,vue)},im);gr.setAttribute("aria-label",t("Agrandir la photo")+" : "+p.nom);
    const eti=(x,k)=>gr.append(el("span",{className:"eti "+k,textContent:x}));
    if(p.prov)eti(t("Photo provisoire"),"");else if(p.nouveau)eti(t("Nouveau"),"neuf");
    if(p.epuise)eti(t("Épuisé"),"epuise");else if(p.promo)eti(enPromo(p)?t(p.flash?"Vente flash":"Promo")+" "+moins(baisse(p)):t("Promo"),"promo");
    const vg=el("div",{className:"vignettes"},...(V.length>1?V:[]).map((f,i)=>{const b=el("button",{type:"button",onclick:()=>voir(i)},el("img",{src:mini(f),alt:""}));b.setAttribute("aria-label",t("Image")+" "+(i+1));return b}));
    const voir=i=>{vue=(i+V.length)%V.length;im.src=grande(V[vue]);[...vg.children].forEach((b,j)=>b.setAttribute("aria-current",j==vue))};voir(0);
    // glisser le doigt sur la photo pour passer à la suivante
    let x0=null,gl=false;gr.addEventListener("touchstart",e=>{x0=e.touches[0].clientX;gl=false},{passive:true});gr.addEventListener("touchend",e=>{const d=e.changedTouches[0].clientX-x0;if(V.length>1&&Math.abs(d)>50){gl=true;voir(vue+(d<0?1:-1))}});gr.addEventListener("click",e=>{if(gl){gl=false;e.stopImmediatePropagation()}},true);
    const caract=[["Technologie",p.techno],["Confort",p.confort],["Hauteur",p.hauteur],["Garantie",p.garantie]].filter(x=>x[1]);
    const px=el("p",{className:"prix"}),cmd=el("a",{className:"btn grand",target:"_blank",rel:"noopener"}),dv=el("a",{className:"btn clair"}),q=el("output",{textContent:"1"});
    const rc=RUB.find(c=>c.id==p.cat),maj=()=>{
      const n=prixDe(tl),o=ancienDe(tl),nt=tl?tailleTxt(tl.t):"",total=n==null?null:n*nb;
      px.replaceChildren(...(n==null?[el("b",{textContent:t("Sur devis")})]:[...(tl?[]:[t("À partir de")+" "]),...(o>n?[el("s",{ariaLabel:t("Ancien prix")+" : "+dh(o),textContent:dh(o)})]:[]),el("b",{textContent:dh(n)+(p.unite?" "+p.unite:"")}),...(nb>1?[el("small",{textContent:t("Total")+" : "+dh(total)})]:[])]));
      q.textContent=nb;const url=new URL(page(p),location.href);url.search="?id="+p.id;
      cmd.href=lienWA([t(p.epuise?"Bonjour, cet article est-il disponible ?":"Bonjour, je voudrais commander :"),"- "+p.nom+(nt?", "+nt:""),"- "+t("Quantité")+" : "+nb,...(total==null?[]:["- "+t("Prix affiché")+" : "+dh(total)]),url.href].join("\n"));
      dv.href="index.html?produit="+p.id+(tl?"&taille="+encodeURIComponent(tl.t):"")+"#devis"};
    const ch=tl?el("fieldset",{className:"tailles"},el("legend",{textContent:t("Choisissez la taille")}),...p.tailles.map(x=>{const r=el("input",{type:"radio",name:"taille",checked:x==tl,onchange:()=>{tl=x;maj()}}),n=prixDe(x);return el("label",{},r,el("span",{},el("b",{dir:"ltr",textContent:tailleTxt(x.t)}),n==null?t("Sur devis"):dh(n)))})):"";
    const qt=el("div",{className:"qte"},el("span",{textContent:t("Quantité")}),...[["−",-1,"Moins"],["+",1,"Plus"]].map(([s,d,l])=>el("button",{type:"button",textContent:s,ariaLabel:t(l),onclick:()=>{nb=Math.max(1,Math.min(20,nb+d));maj()}})));qt.insertBefore(q,qt.lastChild);
    cmd.append(...(wa?[logo("whatsapp")]:[]),t(p.epuise?"Demander la disponibilité":"Commander sur WhatsApp"));dv.textContent=t("Demander un devis");
    cmd.onclick=dv.onclick=()=>compter("devis",p);
    const part=el("button",{type:"button",className:"lien",textContent:t("Partager")});part.onclick=()=>partager(p,part);
    const fin=p.flash&&enPromo(p)?el("p",{className:"jusqu",textContent:t("Vente flash jusqu'au")+" "+new Date(FIN).toLocaleString(ar?"ar-MA-u-nu-latn":"fr-FR",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"})}):"";
    fiche.replaceChildren(el("div",{className:"fil",role:"navigation",ariaLabel:t("Vous êtes ici")},el("a",{href:"index.html",textContent:t("Accueil")}),el("span",{textContent:"›",ariaHidden:"true"}),el("a",{href:"tarifs.html#"+p.cat,textContent:rc.nom}),el("span",{textContent:"›",ariaHidden:"true"}),el("span",{textContent:p.nom,dir:"auto"})),
      el("div",{className:"deux"},el("div",{className:"galerie"},gr,vg),
      el("div",{className:"infos"},...(p.marque?[el("p",{className:"marque",textContent:p.marque})]:[]),el("h1",{textContent:p.nom,dir:"auto"}),...(p.desc?[el("p",{className:"desc",textContent:p.desc,dir:"auto"})]:[]),
        ...(caract.length?[el("dl",{},...caract.map(([k,v])=>el("div",{},el("dt",{textContent:t(k)}),el("dd",{textContent:v,dir:"auto"}))))]:[]),
        ch,px,fin,...(p.epuise?[]:[qt]),el("div",{className:"agir"},...(wa?[cmd]:[]),dv,part),el("p",{className:"petit",textContent:t("Prix à confirmer avec nous avant la commande.")}))));
    maj();compter("vu",p);
    const m=ART.filter(a=>a.cat==p.cat&&a!=p&&!a.epuise).sort((a,b)=>Math.abs((a.prix??1e9)-(p.prix??0))-Math.abs((b.prix??1e9)-(p.prix??0))).slice(0,8);
    if(m.length){$("#proches").hidden=false;remplir($("#proches .rail"),m);$$("#proches [data-pas]").forEach(b=>b.onclick=()=>{const r=$("#proches .rail");r.scrollBy({left:b.dataset.pas*r.clientWidth*(ar?-.8:.8),behavior:"smooth"})})}
  }
}

/* devis */
function choisir(nom,c){if(c)$("#prod").value=CATEGORIES[c];if(!$("#msg").value.includes(nom))$("#msg").value=(nom+". "+$("#msg").value).trim()+" "}
if(accueil){
  $("#prod").replaceChildren(...[...Object.values(CATEGORIES),t("Autre")].map(x=>new Option(x)));
  const q=new URLSearchParams(location.search).get("produit"),p=q&&ART.find(e=>e.id==q||e.nomFr==q);if(p){const x=new URLSearchParams(location.search).get("taille");choisir(p.nom+(x&&p.tailles?.some(z=>z.t==x)?", "+tailleTxt(x):""),p.cat)}
  // envoi par WhatsApp, par e-mail, ou les deux, selon les coordonnées réglées dans admin/
  const mail=(K.email||"").trim(),B=$("#devis form .btn"),BM=$("#parmail");
  if(mail){if(wa){B.textContent=t("Envoyer par WhatsApp");BM.hidden=false}else{B.textContent=t("Envoyer par e-mail");B.value="mail"}}
  // e-mail envoyé par formsubmit.co ; en cas d'échec, on propose la messagerie du client
  const envoyer=async(b,corps)=>{const o=$("#info"),nom=b.textContent,sujet=t("Demande de devis")+" : "+$("#prod").value,k=$("#joindre").value.trim();
    b.disabled=true;b.textContent=t("Envoi en cours...");o.textContent="";let ok=false;
    try{const r=await fetch("https://formsubmit.co/ajax/"+encodeURIComponent(mail),{method:"POST",signal:AbortSignal.timeout(20000),headers:{"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify({_subject:sujet,_template:"table",_honey:$("#site").value,Nom:$("#nom").value,Contact:k,Produit:$("#prod").value,Besoin:$("#msg").value.trim(),...(/^\S+@\S+\.\S+$/.test(k)?{_replyto:k}:{})})});
      const d=await r.json();ok=r.ok&&String(d.success)=="true"}catch{}
    b.disabled=false;b.textContent=nom;
    if(ok){o.textContent=t("Merci, votre demande est envoyée. Nous vous répondrons bientôt.");$("#msg").value=""}
    else o.replaceChildren(t("L'envoi n'a pas fonctionné.")+" ",el("a",{href:"mailto:"+encodeURIComponent(mail).replace("%40","@")+"?subject="+encodeURIComponent(sujet)+"&body="+encodeURIComponent(corps),textContent:t("Envoyez votre demande depuis votre messagerie")}),wa?" "+t("ou utilisez WhatsApp."):".")};
  if(mail)$("#avis").hidden=false;
  $("#devis form").onsubmit=async e=>{e.preventDefault();const msg=`${t("Bonjour, je suis")} ${$("#nom").value}. ${t("Devis pour :")} ${$("#prod").value}. ${$("#msg").value.trim()} ${t("Pour me joindre :")} ${$("#joindre").value.trim()}`;
    if(mail&&e.submitter?.value=="mail"){envoyer(e.submitter,msg);return}
    if(wa){const a=document.createElement("a");a.href=lienWA(msg);a.target="_blank";a.rel="noopener";a.textContent=t("Ouvrir WhatsApp avec votre message");$("#info").replaceChildren(a);a.click();return}
    if(!INSTAGRAM){$("#info").textContent=t("Appelez-nous pour finaliser votre demande.");return}
    let ok=true;try{await navigator.clipboard.writeText(msg)}catch{ok=false}
    const o=$("#info");o.textContent=t(ok?"Votre message est copié. Collez-le dans une conversation sur notre":"Envoyez-nous cette demande sur notre")+" ";
    const a=document.createElement("a");a.href=INSTAGRAM;a.target="_blank";a.rel="noopener";a.textContent=t("page Instagram");o.append(a,".")};
}
reveler();
}
