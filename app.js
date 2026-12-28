// Fonctionnement du site. Les prix et les produits sont dans produits.js.
{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
document.documentElement.classList.add("js");
const calme=matchMedia("(prefers-reduced-motion:reduce)").matches;
const mini=p=>"photos/mini/"+p.split("/").pop()+".webp", grande=p=>"photos/"+p+".jpg";
const dh=n=>n.toLocaleString("fr-FR",{minimumFractionDigits:n%1?2:0})+" DH";
const prixTexte=p=>p.prix==null?"Prix sur devis":"À partir de "+dh(p.prix)+(p.unite?" "+p.unite:"");
const accueil=!!$("#devis"), wa=/^\d{10,15}$/.test(WHATSAPP);
const lienWA=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;

/* cartes produits */
function carte(p){
  const c=document.createElement("article");c.className="carte rv";
  c.innerHTML=`<button class="photo" type="button"><img loading="lazy" width="400" height="400"></button><div class="txt"><small></small><h3></h3><p class="prix"></p><a>Demander un devis</a></div>`;
  const i=$("img",c);i.src=mini(p.photo);i.alt=p.nom;
  $(".photo",c).setAttribute("aria-label","Agrandir la photo : "+p.nom);
  $("small",c).textContent=p.marque||CATEGORIES[p.cat];$("h3",c).textContent=p.nom;
  const x=$(".prix",c);
  if(p.prix==null)x.innerHTML="<b>Sur devis</b>";
  else{x.innerHTML="À partir de<b></b>";$("b",x).textContent=dh(p.prix)+(p.unite?" "+p.unite:"")}
  const e=(t,k)=>{const s=document.createElement("span");s.className="eti "+k;s.textContent=t;$(".photo",c).append(s)};
  if(p.prov)e("Photo provisoire","");if(p.promo)e("Promo","promo");
  const a=$("a",c);a.href=(accueil?"":"index.html?produit="+encodeURIComponent(p.nom))+"#devis";
  a.onclick=()=>{if(accueil)choisir(p.nom,p.cat)};
  return c;
}
function remplir(zone,liste){zone.replaceChildren(...liste.map(p=>{const c=carte(p);$(".photo",c).onclick=()=>ouvrir(liste,liste.indexOf(p));return c}));reveler(zone)}

/* apparition au défilement */
const io="IntersectionObserver"in window&&!calme?new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){e.target.classList.add("vu");io.unobserve(e.target)}}),{rootMargin:"0px 0px -6% 0px"}):null;
function reveler(r=document){$$(".rv:not(.vu)",r).forEach(e=>io?io.observe(e):e.classList.add("vu"))}

/* photo agrandie : flèches, glissement, pincement, double appui */
const z=document.createElement("dialog");z.id="zoom";z.setAttribute("aria-label","Photo agrandie");
z.innerHTML=`<div class="vue"><img alt=""></div><button class="x" type="button" aria-label="Fermer">✕</button><button class="g" type="button" aria-label="Photo précédente">‹</button><button class="d" type="button" aria-label="Photo suivante">›</button><p><span></span><b></b></p>`;
document.body.append(z);
const vue=$(".vue",z),im=$("img",z);let L=[],n=0,k=1,x=0,y=0;const doigts=new Map();let dep=null,dernier=0,bouge=false;
const poser=()=>{const w=vue.clientWidth*(k-1)/2,h=vue.clientHeight*(k-1)/2;x=k>1?Math.max(-w,Math.min(w,x)):x;y=k>1?Math.max(-h,Math.min(h,y)):0;im.style.transform=`translate(${x}px,${y}px) scale(${k})`;im.style.cursor=k>1?"grab":"zoom-in"};
function montrer(i){n=(i+L.length)%L.length;k=1;x=y=0;poser();const p=L[n];im.src=grande(p.photo);im.alt=p.nom;$("span",z).textContent=p.nom+(p.prov?" (photo provisoire)":"");$("b",z).textContent=prixTexte(p)}
function ouvrir(l,i){L=l;montrer(i);z.showModal();document.documentElement.style.overflow="hidden";try{history.pushState({zoom:1},"")}catch{}}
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

/* bouton de contact */
const b=$("#contact");b.href=wa?lienWA("Bonjour, je voudrais un renseignement."):INSTAGRAM;b.textContent=wa?"Commander sur WhatsApp":"Écrire sur Instagram";
const logo=n=>{const i=document.createElement("i");i.className="ic fa-brands fa-"+n;i.setAttribute("aria-hidden",true);return i};b.prepend(logo(wa?"whatsapp":"instagram"));
if(wa)$$("[data-wa]").forEach(e=>{const a=document.createElement("a");a.href=b.href;a.target="_blank";a.rel="noopener";a.append(logo("whatsapp"),"Écrire sur WhatsApp");e.replaceChildren(a)});

/* carrousel d'accueil */
const s=$(".slides");
if(s){
  const S=$$(".slide",s),P=$(".pts"),pause=$("#pause");let i=0,auto=!calme,tm;
  const pts=S.map((_,j)=>{const q=document.createElement("button");q.type="button";q.setAttribute("aria-label","Image "+(j+1));q.onclick=()=>aller(j);P.insertBefore(q,pause);return q});
  const maj=()=>{S.forEach((e,j)=>e.classList.toggle("on",j==i));pts.forEach((e,j)=>e.setAttribute("aria-current",j==i))};
  const aller=j=>{i=(j+S.length)%S.length;s.scrollTo({left:i*s.clientWidth,behavior:calme?"auto":"smooth"});maj();relancer()};
  const relancer=()=>{clearInterval(tm);if(auto)tm=setInterval(()=>{if(!document.hidden&&!z.open&&!s.matches(":hover"))aller(i+1)},5000);pause.textContent=auto?"Pause":"Lecture"};
  s.addEventListener("scroll",()=>{const j=Math.round(s.scrollLeft/s.clientWidth);if(Math.abs(s.scrollLeft-j*s.clientWidth)<4&&j!=i){i=j;maj();relancer()}},{passive:true});
  s.onkeydown=e=>{if(e.key=="ArrowRight"){e.preventDefault();aller(i+1)}if(e.key=="ArrowLeft"){e.preventDefault();aller(i-1)}};
  addEventListener("resize",()=>s.scrollTo({left:i*s.clientWidth,behavior:"instant"}));
  pause.onclick=()=>{auto=!auto;relancer()};maj();relancer();
}

/* accueil : prix et réalisations */
const rail=$("#rail");
if(rail){
  remplir(rail,[2,14,0,16,4,27,20,13,33,36].map(j=>PRODUITS[j]).filter(Boolean));
  $$("[data-pas]").forEach(q=>q.onclick=()=>rail.scrollBy({left:q.dataset.pas*rail.clientWidth*.8,behavior:"smooth"}));
}
function puces(zone,cles,suite){zone.replaceChildren(...cles.map(([v,t])=>{const q=document.createElement("button");q.type="button";q.textContent=t;q.dataset.v=v;q.onclick=()=>activer(v);return q}));
  const activer=v=>{$$("button",zone).forEach(q=>q.setAttribute("aria-pressed",q.dataset.v==v));suite(v)};return activer}
const real=$("#galerie");
if(real){
  const cles=["decor","salon","canape","chambre"].map(c=>[c,CATEGORIES[c]]);
  const act=puces($("#filtres"),[["tout","Tout voir"],...cles],v=>remplir(real,REALISATIONS.filter(p=>v=="tout"||p.cat==v)));act("tout");
  $$("[data-cat]").forEach(a=>a.addEventListener("click",()=>act(a.dataset.cat)));
}

/* page des prix */
const cat=$("#catalogue");
if(cat){
  let v="tout";const tri=$("#tri"),tous=[...PRODUITS,...REALISATIONS];
  const maj=()=>{let l=tous.filter(p=>v=="tout"||p.cat==v);if(tri.value)l=[...l].sort((a,b)=>(a.prix==null)-(b.prix==null)||tri.value*(a.prix-b.prix));remplir(cat,l);$("#nb").textContent=l.length+" articles"};
  const act=puces($("#filtres"),[["tout","Tout voir"],...["matelas","banquette","linge","salon","canape","chambre","decor"].map(c=>[c,CATEGORIES[c]])],c=>{v=c;maj()});
  tri.onchange=maj;const lire=()=>act(CATEGORIES[location.hash.slice(1)]?location.hash.slice(1):"tout");addEventListener("hashchange",lire);lire();
}

/* devis */
function choisir(nom,c){if(c)$("#prod").value=CATEGORIES[c];if(!$("#msg").value.includes(nom))$("#msg").value=(nom+". "+$("#msg").value).trim()+" "}
if(accueil){
  $("#prod").replaceChildren(...[...Object.values(CATEGORIES),"Autre"].map(t=>new Option(t)));
  const q=new URLSearchParams(location.search).get("produit"),p=q&&[...PRODUITS,...REALISATIONS].find(e=>e.nom==q);if(p)choisir(p.nom,p.cat);
  $("form").onsubmit=async e=>{e.preventDefault();const t=`Bonjour, je suis ${$("#nom").value}. Devis pour : ${$("#prod").value}. ${$("#msg").value.trim()}`;
    if(wa){const a=document.createElement("a");a.href=lienWA(t);a.target="_blank";a.rel="noopener";a.textContent="Ouvrir WhatsApp avec votre message";$("#info").replaceChildren(a);a.click();return}
    let ok=true;try{await navigator.clipboard.writeText(t)}catch{ok=false}
    const o=$("#info");o.textContent=ok?"Votre message est copié. Collez-le dans une conversation sur notre ":"Envoyez-nous cette demande sur notre ";
    const a=document.createElement("a");a.href=INSTAGRAM;a.target="_blank";a.rel="noopener";a.textContent="page Instagram";o.append(a,".")};
}
reveler();
}
