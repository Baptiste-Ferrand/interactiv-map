/* Modèle de contenu. La visibilité documentaire ne change aucun visa source. */
(function (root) {
  'use strict';
  const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function create(config,geo,regiments,metiers,postes,presentation=null){
    const errors=[],mode=config.mode;
    if(!['documentaire','demonstration','publication'].includes(mode))throw new Error('Mode de consultation inconnu.');
    function dictionary(items,name){
      if(!Array.isArray(items))throw new Error(name+' doit être une liste.');
      const map=new Map();items.forEach(item=>{
        if(!/^[a-z0-9][a-z0-9-]*$/.test(item.id||''))errors.push(name+' : identifiant invalide.');
        if(map.has(item.id))errors.push(name+' : identifiant en double '+item.id);
        if(typeof item.actif!=='boolean'||typeof item.fictif!=='boolean')errors.push(name+' : booléens actif/fictif requis.');
        if(mode==='demonstration'&&!item.fictif)errors.push('Une donnée réelle ne peut pas entrer dans le jeu fictif.');
        if(mode!=='demonstration'&&item.fictif)errors.push('Une donnée fictive ne peut pas entrer dans le référentiel réel.');
        map.set(item.id,item);
      });return map;
    }
    const regs=dictionary(regiments,'Unités'),jobs=dictionary(metiers,'Métiers');dictionary(postes,'Associations');
    const cities=new Map((geo.communes||geo.villes).map(c=>[c.code,{...c}]));
    // Libellés COG du référentiel 01 ; aucune modification des coordonnées IGN.
    regiments.filter(r=>!r.fictif&&r.communeNom&&cities.has(r.commune)).forEach(r=>{cities.get(r.commune).nom=r.communeNom;});
    const selection=config.selectionRegiments;
    if(!Array.isArray(selection)||new Set(selection).size!==selection.length)errors.push('Sélection absente ou identifiants en double.');
    (selection||[]).forEach(id=>{if(!regs.has(id))errors.push('Unité sélectionnée inconnue : '+id);});
    function mediaPath(value,folder){return !value||typeof value==='string'&&value.startsWith('assets/'+folder+'/')&&/^[a-zA-Z0-9_./-]+$/.test(value)&&!value.includes('..');}
    regiments.forEach(r=>{
      ['nom','sigle','presentation'].forEach(k=>{if(typeof r[k]!=='string'||!r[k].trim())errors.push('Champ '+k+' manquant pour '+r.id);});
      if(!['84','93'].includes(r.region))errors.push('Région hors périmètre : '+r.id);
      if(typeof r.repereConfirme!=='boolean')errors.push('Statut du repère absent : '+r.id);
      if(r.repereConfirme&&!cities.has(r.commune))errors.push('Commune absente du référentiel public : '+r.commune);
      const c=cities.get(r.commune);if(c&&(c.region!==r.region||c.departement!==r.departement))errors.push('Rattachement communal contradictoire : '+r.id);
      ['insigne','photo'].forEach(k=>{if(!mediaPath(r[k],'images'))errors.push('Image non locale ou chemin invalide : '+r.id);});
      if(r.sourceUrl&&!r.sourceUrl.startsWith('https://'))errors.push('Source non HTTPS : '+r.id);
    });
    metiers.forEach(m=>{
      ['titre','famille','accroche','description'].forEach(k=>{if(typeof m[k]!=='string'||!m[k].trim())errors.push('Champ '+k+' manquant pour '+m.id);});
      ['activites','qualites'].forEach(k=>{if(!Array.isArray(m[k])||m[k].some(v=>typeof v!=='string'))errors.push('Liste '+k+' invalide : '+m.id);});
      if(!mediaPath(m.photo,'images')||!mediaPath(m.pdf,'documents')||(m.pdf&&!m.pdf.toLowerCase().endsWith('.pdf')))errors.push('Média métier invalide : '+m.id);
    });
    // Maquettes de présentation séparées : jamais des métiers ni des associations.
    const examples=mode==='documentaire'&&presentation?presentation.exemples:[];
    const exampleIds=new Set();
    if(!Array.isArray(examples))errors.push('Les exemples de présentation doivent être une liste.');
    else examples.forEach(m=>{
      if(!/^presentation-[a-z0-9-]+$/.test(m.id||'')||exampleIds.has(m.id)||jobs.has(m.id))errors.push('Identifiant de présentation invalide ou dupliqué.');
      exampleIds.add(m.id);
      ['titre','famille','accroche','description'].forEach(k=>{if(typeof m[k]!=='string'||!m[k].trim())errors.push('Champ de présentation '+k+' manquant.');});
      if(m.photo||m.pdf)errors.push('Les exemples de présentation utilisent exclusivement les emplacements graphiques neutres.');
    });
    const pairs=new Set();postes.forEach(p=>{
      if(!regs.has(p.regiment)||!jobs.has(p.metier))errors.push('Association orpheline : '+p.id);
      else if(regs.get(p.regiment).fictif!==jobs.get(p.metier).fictif||p.fictif!==regs.get(p.regiment).fictif)errors.push('Association entre réel et fictif interdite : '+p.id);
      if(p.actif){const key=p.regiment+'|'+p.metier;if(pairs.has(key))errors.push('Association active dupliquée : '+key);pairs.add(key);}
    });
    if(errors.length)throw new Error(errors.join('\n'));
    const mappable=r=>r.repereConfirme===true&&cities.has(r.commune);
    const visible=mode==='documentaire'?regiments.slice():selection.map(id=>regs.get(id)).filter(r=>r.actif&&(mode==='demonstration'||r.publication_autorisee===true&&mappable(r)&&config.publicationPrete===true));
    const location=r=>cities.get(r.commune)||{code:null,nom:r.communeNom||r.localiteSource||'Commune à confirmer',region:r.region,departement:r.departement};
    function forRegiment(id){return postes.filter(p=>p.actif&&p.regiment===id&&jobs.get(p.metier).actif&&(mode==='demonstration'||p.validee===true)&&(mode!=='publication'||jobs.get(p.metier).publication_autorisee===true)).map(p=>({association:p,metier:jobs.get(p.metier)}));}
    function forDisplay(id){
      const links=forRegiment(id);
      return links.length||mode!=='documentaire'||!regs.has(id)?links:examples.map(m=>({association:null,metier:m,presentation:true}));
    }
    function filter({query='',region='',famille=''}={}){
      const q=normalize(query).trim();return visible.filter(r=>{
        const c=location(r),links=forRegiment(r.id),categoryMatch=mode==='demonstration'?links.some(p=>p.metier.famille===famille):r.categorie===famille;
        return (!region||r.region===region)&&(!famille||categoryMatch)&&(!q||normalize([r.nom,r.sigle,c.nom,r.localiteSource,r.departement,...links.map(p=>p.metier.titre)].join(' ')).includes(q));
      });
    }
    function groups(rows){const out=new Map();rows.filter(mappable).forEach(r=>{const values=out.get(r.commune)||[];values.push(r);out.set(r.commune,values);});return out;}
    function stats(rows){const g=groups(rows);return {unites:rows.length,localisees:rows.filter(mappable).length,reperes:g.size,sansRepere:rows.filter(r=>!mappable(r)).length};}
    return {mode,visible,regs,jobs,cities,location,mappable,forRegiment,forDisplay,filter,groups,stats,normalize};
  }
  root.FE_MODEL={create,normalize};
})(typeof window==='undefined'?globalThis:window);
