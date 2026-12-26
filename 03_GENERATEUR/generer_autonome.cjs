/* FOR ENGAGEMENT — SDK V006. Générateur local adapté du générateur validé V006, sans dépendance npm.
   Node.js 20+ ; n'écrit jamais dans le projet maître. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const DEFAULT_SOURCE=path.join(__dirname,'..','01_CODE_SOURCE');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=x=>JSON.stringify(x).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const clone=x=>JSON.parse(JSON.stringify(x));
function readData(p){const s=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(p)),m=s.match(/window\.FE_\w+\s*=\s*([\s\S]*);\s*$/);if(!m)throw Error('Données JSON locales attendues : '+p);return JSON.parse(m[1]);}
function load(source,mode){
  const folder=fs.realpathSync(path.resolve(source,'..','02_DONNEES_DEMONSTRATION')),w={};
  function data(name){const file=fs.realpathSync(path.join(folder,name+'.js'));if(!file.startsWith(folder+path.sep))throw Error('Donnée hors répertoire autorisé : '+name);return readData(file);}
  for(const n of ['config','regiments','metiers','postes','geographie'])w[n]=data(n);
  if(mode==='documentaire'&&fs.existsSync(path.join(folder,'presentation.js')))w.presentation=data('presentation');
  return w;
}
function unique(items){const ids=items.map(x=>x.id);if(ids.length!==new Set(ids).size)throw Error('Identifiants en double');}
function selectData(input,mode){
  const w=clone(input);for(const n of ['regiments','metiers','postes'])unique(w[n]);
  // Les exemples graphiques ne sont jamais des métiers ni des associations réelles.
  // Ils sont supprimés physiquement avant toute génération non documentaire.
  if(mode!=='documentaire')delete w.presentation;
  if(mode==='demo'){
    if(w.config.mode!=='demonstration'||[...w.regiments,...w.metiers,...w.postes].some(x=>x.fictif!==true))throw Error('Le jeu DEMO doit être exclusivement fictif.');
    const selected=new Set(w.config.selectionRegiments);w.regiments=w.regiments.filter(r=>r.actif&&selected.has(r.id));
    const ids=new Set(w.regiments.map(r=>r.id)),jobs=new Set(w.metiers.filter(m=>m.actif).map(m=>m.id));
    w.postes=w.postes.filter(p=>p.actif&&ids.has(p.regiment)&&jobs.has(p.metier));
    const used=new Set(w.postes.map(p=>p.metier));w.metiers=w.metiers.filter(m=>used.has(m.id));
    w.config.selectionRegiments=w.regiments.map(r=>r.id);
  }else if(mode==='documentaire'){
    if(w.config.mode!=='documentaire'||[...w.regiments,...w.metiers,...w.postes].some(x=>x.fictif!==false))throw Error('Le mode documentaire doit rester distinct du jeu fictif.');
    // L'aperçu interne conserve les fiches et les visas source sans les activer.
  }else if(mode==='publication'){
    const selected=w.config.selectionRegiments,all=new Map(w.regiments.map(r=>[r.id,r]));
    const good=r=>r&&r.fictif===false&&r.actif===true&&r.publication_autorisee===true&&r.repereConfirme===true&&typeof r.texteCommunication==='string'&&r.texteCommunication.trim()&&(!r.photo||r.photoAutorisee===true)&&(!r.insigne||r.insigneAutorise===true);
    if(!Array.isArray(selected)||selected.length!==9||new Set(selected).size!==9||!selected.every(id=>good(all.get(id))))throw Error('DIFFUSION REFUSÉE : neuf unités sélectionnées, repères, textes et autorisations explicites requis.');
    const regs=selected.map(id=>all.get(id)),ids=new Set(selected);
    const jobs=new Map(w.metiers.filter(m=>m.fictif===false&&m.actif===true&&m.publication_autorisee===true&&typeof m.texteCommunication==='string'&&m.texteCommunication.trim()&&(!m.photo||m.photoAutorisee===true)&&(!m.pdf||m.pdfAutorise===true)).map(m=>[m.id,m]));
    const posts=w.postes.filter(p=>p.fictif===false&&p.actif===true&&p.validee===true&&ids.has(p.regiment)&&jobs.has(p.metier)),used=new Set(posts.map(p=>p.metier));
    // Liste blanche : notes, sources internes et contenu non sélectionné ne passent pas.
    w.regiments=regs.map(r=>({id:r.id,actif:true,publication_autorisee:true,fictif:false,nom:r.nom,sigle:r.sigle,categorie:r.categorie,commune:r.commune,communeNom:r.communeNom,region:r.region,departement:r.departement,repereConfirme:true,presentation:r.texteCommunication,photo:r.photo||'',insigne:r.insigne||'',photoCredit:r.photoCredit||'',insigneCredit:r.insigneCredit||''}));
    w.metiers=[...used].map(id=>{const m=jobs.get(id);return {id:m.id,actif:true,publication_autorisee:true,fictif:false,titre:m.titre,famille:m.famille,accroche:m.accroche,description:m.texteCommunication,activites:m.activites,qualites:m.qualites,formation:m.formation,conditionsAcces:m.conditionsAcces,photo:m.photo||'',pdf:m.pdf||'',photoCredit:m.photoCredit||'',pdfCredit:m.pdfCredit||''};});
    w.postes=posts.map(p=>({id:p.id,actif:true,fictif:false,validee:true,regiment:p.regiment,metier:p.metier,precision:p.texteCommunication||''}));
    w.config={mode:'publication',titre:'FOR ENGAGEMENT',publicationPrete:true,selectionRegiments:selected,version:'INTERACTIF-006'};
  }else throw Error('Mode accepté : demo, documentaire ou publication');
  const codes=new Set(w.regiments.map(r=>r.commune));w.geographie.communes=w.geographie.communes.filter(c=>codes.has(c.code));
  return w;
}
function build(source,mode,override){
  source=fs.realpathSync(source);const site=fs.realpathSync(path.join(source,'site')),dataRoot=fs.realpathSync(path.resolve(source,'..','02_DONNEES_DEMONSTRATION')),inputs=new Map(),assets=new Map();
  // Les ressources restent dans le site ; seuls les six modules de données
  // nommés ci-dessous sont autorisés dans le dossier frère du kit.
  function local(relative){
    const match=/^data\/(?:demo\/)?(config|geographie|regiments|metiers|postes|presentation)\.js$/.exec(relative);
    const base=match?dataRoot:site,logical=match?match[1]+'.js':relative;
    const p=fs.realpathSync(path.resolve(base,logical));
    if(!p.startsWith(base+path.sep))throw Error('Ressource hors répertoire autorisé : '+relative);
    return p;
  }
  function read(relative){const p=local(relative),b=fs.readFileSync(p);inputs.set(relative,{chemin_kit:path.relative(path.dirname(source),p).split(path.sep).join('/'),octets:b.length,sha256:hash(b)});return b;}
  const types={'.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf','.pdf':'application/pdf'};
  function embed(relative){
    if(assets.has(relative))return assets.get(relative).uri;
    if(/^(?:[a-z]+:|\/\/)/i.test(relative)||relative.includes('..'))throw Error('Ressource non locale : '+relative);
    const mime=types[path.extname(relative).toLowerCase()];if(!mime)throw Error('Format non pris en charge : '+relative);
    const b=read(relative);
    if(mime==='image/svg+xml'){
      const svg=b.toString('utf8');if(/<script\b|\bon\w+\s*=|<!ENTITY|<foreignObject\b/i.test(svg))throw Error('SVG actif refusé : '+relative);
      for(const m of svg.matchAll(/(?:href|src)\s*=\s*["']([^"']+)|url\(\s*["']?([^\s)"']+)/gi)){const u=m[1]||m[2];if(!u.startsWith('#'))throw Error('Référence imbriquée SVG à incorporer : '+relative);}
    }
    const uri='data:'+mime+';base64,'+b.toString('base64');assets.set(relative,{uri,mime,octets:b.length,sha256:hash(b)});return uri;
  }
  const input=override||load(source,mode),w=selectData(input,mode);
  const volumetrique=mode==='demo'&&w.config.scenarioVolumetrique===true;
  const titreExport=mode==='documentaire'?'Aperçu documentaire interne':volumetrique?'Test volumétrique fictif':mode==='demo'?'Démonstration autonome':'Catalogue autonome';
  // Vérifier les chemins logiques avant de substituer les médias au rendu.
  const modelCode=read('assets/js/content-model.js').toString('utf8'),ctx={window:{}};vm.createContext(ctx);vm.runInContext(modelCode,ctx);
  ctx.window.FE_MODEL.create(w.config,w.geographie,w.regiments,w.metiers,w.postes,w.presentation);
  for(const n of ['config','regiments','metiers','postes'])if(!override)read((mode==='demo'?'data/demo/':'data/')+n+'.js');
  if(!override&&w.presentation)read('data/presentation.js');
  read('data/geographie.js');
  const mediaPaths=new Set(['assets/images/photo-attente.svg','assets/images/insigne-attente.svg']);
  if(mode==='demo'){mediaPaths.add('assets/images/photo-demo.svg');mediaPaths.add('assets/images/insigne-demo.svg');}
  const credits=[];
  for(const item of [...w.regiments,...w.metiers,...(w.presentation?.exemples||[])])for(const field of ['photo','insigne','pdf'])if(item[field]){
    if(mode==='publication'&&!String(item[field+'Credit']||'').trim())throw Error('Crédit ou mention de provenance requis : '+item.id+' / '+field);
    mediaPaths.add(item[field]);if(item[field+'Credit'])credits.push((item.nom||item.titre)+' — '+field+': '+item[field+'Credit']);
  }
  const media={};for(const p of [...mediaPaths].sort())media[p]=embed(p);
  function css(relative){let s=read(relative).toString('utf8');if(/@import\b/i.test(s))throw Error('Importer la feuille CSS dans le maître avant export : '+relative);return s.replace(/url\(\s*(["']?)(.*?)\1\s*\)/g,(all,q,url)=>{
    if(url.startsWith('data:')||url.startsWith('#'))return all;
    return 'url("'+embed(path.posix.normalize(path.posix.join(path.posix.dirname(relative),url)))+'")';
  });}
  // Le SDK utilise le gabarit cartographique demo pour tous les modes ; index est sa notice d’entrée.
  let html=read('demo.html').toString('utf8');
  html=html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\s*/i,'').replace(/<script\b[^>]*src="[^"]+"[^>]*><\/script>\s*/g,'');
  html=html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,(_,p)=>'<style>'+css(p)+'</style>');
  html=html.replace(/<link\b[^>]*rel="icon"[^>]*href="([^"]+)"[^>]*>/g,(_,p)=>'<link rel="icon" href="'+embed(p)+'">');
  html=html.replaceAll('href="informations.html"','href="#sources" data-fe-sources="true"');
  html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>FOR ENGAGEMENT — '+(mode==='demo'?'Démonstration autonome':'Catalogue autonome')+'</title>');
  html=html.replace(/<meta name="description"[^>]*>/,'<meta name="description" content="FOR ENGAGEMENT — carte interactive autonome '+(mode==='demo'?'avec exemples fictifs':'avec contenus approuvés')+'">');
  html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>FOR ENGAGEMENT — '+titreExport+'</title>').replace(/<meta name="description"[^>]*>/,'<meta name="description" content="FOR ENGAGEMENT — '+titreExport+'">');
  let panels=read('assets/js/panels.js').toString('utf8');
  panels=panels.replace("  'use strict';","  'use strict';\n  const media=p=>window.FE_EMBEDDED_MEDIA[p]||'';");
  const replacements=[
    ["esc(r.photo||'assets/images/'+fallback)","esc(media(r.photo||'assets/images/'+fallback))"],
    ["esc(r.insigne||'assets/images/'+insigne)","esc(media(r.insigne||'assets/images/'+insigne))"],
    ["img.src='assets/images/'+(img.className==='photo'?fallback:insigne)","img.src=media('assets/images/'+(img.className==='photo'?fallback:insigne))"],
    ["esc(m.photo||'assets/images/photo-attente.svg')","esc(media(m.photo||'assets/images/photo-attente.svg'))"],
    ["photo.src='assets/images/photo-attente.svg'","photo.src=media('assets/images/photo-attente.svg')"],
    ["esc(m.pdf)","esc(media(m.pdf))"],
    ['target="_blank" rel="noopener">Consulter le PDF local','download="fiche-metier.pdf">Télécharger le PDF incorporé'],
    ['href="informations.html"','href="#sources" data-fe-sources="true"'],
    ['Source officielle (en ligne)','Source officielle (Internet requis)']
  ];
  for(const [a,b] of replacements){if(!panels.includes(a))throw Error('Le modèle des fiches a changé : adaptation requise pour '+a);panels=panels.replaceAll(a,b);}
  const navStart=panels.indexOf("+(model.mode!=='publication'?"),navEnd=panels.indexOf("+'<p class=\"footer-note\"><a href=\"#sources",navStart);
  if(navStart<0||navEnd<0)throw Error('Navigation des jeux inconnue');panels=panels.slice(0,navStart)+panels.slice(navEnd);
  const license=read('assets/vendor/leaflet/LICENSE.txt').toString('utf8');
  const provenance='<section id="fe-sources" role="dialog" aria-modal="true" aria-labelledby="fe-sources-title" hidden><div class="fe-source-content"><button id="fe-close-sources" type="button">Revenir à la carte</button><h2 id="fe-sources-title">Sources et licences</h2><p>FOR ENGAGEMENT · INTERACTIF-005 · Export autonome '+(mode==='demo'?'de démonstration. Unités, métiers et associations fictifs, aucune offre réelle.':'de contenus approuvés. Aucune publication Internet réalisée par ce générateur.')+'</p><p>Fond conservé du prototype 004 : 18 départements, Auvergne-Rhône-Alpes et Provence-Alpes-Côte d’Azur. IGN ADMIN EXPRESS, édition du 15 novembre 2023 ; limites généralisées à 100 m, chefs-lieux communaux publics. Aucun détail d’emprise militaire.</p><p><a href="https://geoservices.ign.fr/adminexpress" target="_blank" rel="noopener noreferrer">Source IGN (Internet requis)</a> · Licence Ouverte Etalab 2.0 · <a href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/" target="_blank" rel="noopener noreferrer">Conditions de réutilisation (Internet requis)</a>.</p><p>Toutes les ressources nécessaires sont incorporées. Les liens externes sont facultatifs. Les emplacements graphiques neutres du prototype ne représentent aucun média officiel.</p>'+(credits.length?'<h3>Crédits des médias</h3><ul>'+credits.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ul>':'')+'<h3>Leaflet 1.9.4 — licence intégrale</h3><pre>'+esc(license)+'</pre></div></section>';
  const extraCSS='#fe-sources{position:fixed;inset:0;z-index:9000;overflow:auto;background:#f3f6f3;padding:24px;color:var(--fe-ink)}#fe-sources[hidden]{display:none}.fe-source-content{max-width:880px;margin:auto;background:white;padding:28px;line-height:1.6}.fe-source-content pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}.fe-source-content button{min-height:44px;padding:8px 16px}.fe-source-content a{overflow-wrap:anywhere}';
  const provenanceFinale=provenance.replace('INTERACTIF-005 ·','SDK V006 ·').replace('Fond conservé du prototype 004 :','Fond public conservé de V006 :').replace('de contenus approuvés. Aucune publication Internet réalisée par ce générateur.',mode==='documentaire'?'documentaire construit à partir des seules données explicitement fournies au générateur. Le kit extérieur ne contient aucun vivier documentaire réel. Les exemples de présentation sont exclus du mode publication.':'de contenus passant les contrôles d’autorisation du générateur. Aucune publication Internet réalisée.');
  const glue=`(function(){let previous=null;const box=document.getElementById('fe-sources'),close=document.getElementById('fe-close-sources');function hide(){box.hidden=true;if(previous&&previous.isConnected)previous.focus();}document.addEventListener('click',e=>{const a=e.target.closest('[data-fe-sources]');if(!a)return;e.preventDefault();previous=a;box.hidden=false;close.focus();},true);close.addEventListener('click',hide);document.addEventListener('keydown',e=>{if(box.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();hide();}if(e.key==='Tab'){const items=Array.from(box.querySelectorAll('button,a[href]'));if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus();}else if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus();}}},true);})();`;
  const leaflet=read('assets/vendor/leaflet/leaflet.js').toString('utf8').replace(/\/\/# sourceMappingURL=.*$/gm,'');
  const dataCode=['config','geographie','regiments','metiers','postes',...(w.presentation?['presentation']:[])].map(n=>'window.FE_'+n.toUpperCase()+'='+json(w[n])+';').join('\n');
  const clockStart="const feBuildStart=performance.now();";
  const clockEnd=`(function(){const root=document.documentElement;root.dataset.feScriptMs=(performance.now()-feBuildStart).toFixed(2);requestAnimationFrame(()=>requestAnimationFrame(()=>{root.dataset.feReadyMs=performance.now().toFixed(2);}));window.addEventListener('load',()=>{root.dataset.feLoadMs=performance.now().toFixed(2);});let lastInput=0;document.addEventListener('click',()=>{lastInput=performance.now();},true);window.addEventListener('hashchange',()=>{const t=lastInput||performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>{root.dataset.feNavMs=(performance.now()-t).toFixed(2);root.dataset.feNavHash=location.hash;}));});})();`;
  const testLabel=volumetrique?"document.querySelector('.demo-strip').textContent='TEST VOLUMÉTRIQUE FICTIF · 21 unités fictives · Aucune offre réelle';document.querySelector('.prototype').innerHTML='TEST<span>VOLUMÉTRIQUE</span>';":'';
  const bundle=[clockStart,leaflet,dataCode,'window.FE_EMBEDDED_MEDIA='+json(media)+';',modelCode,panels,read('assets/js/app.js').toString('utf8'),glue,testLabel,clockEnd].join('\n;\n').replace(/<\/script/gi,'<\\/script').replace(/\r\n?/g,'\n');
  const digest=crypto.createHash('sha256').update(bundle).digest('base64');
  const csp="default-src 'none'; script-src 'sha256-"+digest+"'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
  html=html.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="'+csp+'">').replace('</head>','<style>'+extraCSS+'</style></head>').replace('</body>',provenanceFinale+'<script>'+bundle+'</script></body>');
  if(/<script[^>]+src=|<link[^>]+href="(?!data:)/i.test(html))throw Error('Ressource HTML externe restante');
  const report={version:'INTERACTIF-005',mode,octets:Buffer.byteLength(html),Mo_decimaux:Math.round(Buffer.byteLength(html)/1e4)/100,objectif_10_Mo:Buffer.byteLength(html)<10000000,sha256:hash(html),unites:w.regiments.length,metiers:w.metiers.length,associations:w.postes.length,departements:w.geographie.departements.features.length,communes_utiles:w.geographie.communes.length,ressources:[...assets].map(([nom,a])=>({nom,mime:a.mime,octets:a.octets,sha256:a.sha256})),sources:Object.fromEntries(inputs),politique_reseau:"connect-src 'none'; aucune ressource externe autorisée ; liens Internet facultatifs",publication:false};
  report.version='SDK-V006';report.scenario_volumetrique=volumetrique;
  report.exemples_presentation=w.presentation?.exemples?.length||0;
  report.ressources_brutes_octets=report.ressources.reduce((s,r)=>s+r.octets,0);
  report.medias_base64_octets=[...assets.values()].reduce((s,a)=>s+Buffer.byteLength(a.uri),0);
  report.par_type=Object.fromEntries([...new Set(report.ressources.map(r=>r.mime))].map(type=>[type,{nombre:report.ressources.filter(r=>r.mime===type).length,octets:report.ressources.filter(r=>r.mime===type).reduce((s,r)=>s+r.octets,0)}]));
  return {html,report};
}
function main(){const args=process.argv.slice(2),opts={};for(let i=0;i<args.length;i+=2){if(!['--source','--mode','--output'].includes(args[i])||!args[i+1])throw Error('Usage : node generer_autonome.cjs --source DOSSIER_MAITRE --mode demo|documentaire|publication --output FICHIER.html');opts[args[i].slice(2)]=args[i+1];}
  const mode=opts.mode||'demo',source=opts.source||DEFAULT_SOURCE,output=path.resolve(opts.output||path.join(__dirname,'..','06_DEMONSTRATION',mode==='demo'?'FOR_ENGAGEMENT_V006_DEMO_AUTONOME.html':mode==='documentaire'?'FOR_ENGAGEMENT_DOCUMENTAIRE_AUTONOME.html':'FOR_ENGAGEMENT.html'));
  if(fs.existsSync(output)||fs.existsSync(output+'.controle.json'))throw Error('Sortie existante : choisir un nouveau fichier pour préserver les livraisons.');
  if(output.startsWith(fs.realpathSync(source)+path.sep))throw Error('Écrire hors du projet maître.');
  const result=build(source,mode);fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,result.html);fs.writeFileSync(output+'.controle.json',JSON.stringify(result.report,null,2));
  console.log(JSON.stringify({fichier:output,mode,octets:result.report.octets,sha256:result.report.sha256,objectif_10_Mo:result.report.objectif_10_Mo}));
}
module.exports={build,selectData,load};if(require.main===module){try{main();}catch(e){console.error(e.message);process.exitCode=1;}}
