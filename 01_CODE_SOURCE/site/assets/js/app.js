(function () {
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=v=>String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  try {
    const config=window.FE_CONFIG,geo=window.FE_GEOGRAPHIE;
    const model=window.FE_MODEL.create(config,geo,window.FE_REGIMENTS,window.FE_METIERS,window.FE_POSTES,window.FE_PRESENTATION);
    const panel=$('panel-content'),announcer=$('announcer');
    const media=window.matchMedia('(max-width:760px)'),reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    const css=getComputedStyle(document.documentElement),color=k=>css.getPropertyValue(k).trim();
    const state={query:'',region:'',famille:'',route:'',first:true};
    const map=L.map('map',{zoomControl:false,attributionControl:false,minZoom:4,maxZoom:10.5,zoomSnap:.25,zoomDelta:.75,preferCanvas:false,zoomAnimation:!reduced,fadeAnimation:false,inertia:!reduced,maxBoundsViscosity:1});
    map.createPane('departmentLabels');map.getPane('departmentLabels').style.zIndex=410;map.getPane('departmentLabels').style.pointerEvents='none';
    map.createPane('cityLabels');map.getPane('cityLabels').style.zIndex=425;map.getPane('cityLabels').style.pointerEvents='none';
    const departmentLayer=L.geoJSON(geo.departements,{style:f=>({color:color('--fe-department'),weight:1,fillColor:color(f.properties.region==='84'?'--fe-ara':'--fe-paca'),fillOpacity:1}),onEachFeature:(f,l)=>l.bindTooltip(f.properties.code+' · '+esc(f.properties.nom),{sticky:true,className:'marker-tooltip'})}).addTo(map);
    L.geoJSON(geo.regions,{interactive:false,style:{color:color('--fe-region'),weight:2,fill:false}}).addTo(map);
    const extent=departmentLayer.getBounds();map.setMaxBounds(extent.pad(.22));
    function overview(){map.invalidateSize();map.fitBounds(extent,{paddingTopLeft:media.matches?[28,110]:[32,125],paddingBottomRight:media.matches?[48,66]:[80,85],animate:false});}
    overview();
    L.control.scale({position:'bottomright',imperial:false,maxWidth:80}).addTo(map);
    geo.departements.features.forEach(f=>{const p=f.properties;L.marker([p.etiquette[1],p.etiquette[0]],{pane:'departmentLabels',interactive:false,keyboard:false,icon:L.divIcon({className:'dep-label '+(p.region==='93'?'paca-label':''),html:'<span>'+esc(p.code)+'</span>',iconSize:[30,24],iconAnchor:[15,12]})}).addTo(map);});
    const cityLabels=[];
    const direction={'13055':'left','83137':'right','06088':'left','13001':'top','74010':'right','73065':'right','05061':'right','69123':'right','63113':'left','38185':'right','26362':'left'};
    geo.villes.forEach(c=>{
      const ll=[c.coordonnees[1],c.coordonnees[0]];
      L.circleMarker(ll,{radius:2,weight:0,fillColor:'#435c4c',fillOpacity:1,interactive:false,pane:'cityLabels'}).addTo(map);
      const dir=media.matches && !['13055','83137'].includes(c.code)?'bottom':direction[c.code]||'right';
      const t=L.tooltip({permanent:true,direction:dir,offset:[dir==='left'?-12:dir==='right'?12:0,dir==='top'?-12:dir==='bottom'?12:0],className:'city-label',pane:'cityLabels',opacity:1}).setLatLng(ll).setContent(esc(c.nom)).addTo(map);
      cityLabels.push({c,tooltip:t});
    });
    function adaptLabels(){
      const selected=new Set([...model.visible.filter(model.mappable).map(r=>r.commune),'69123','63113','38185','42218','74010','13055','06088','83137']);
      const rect=$('map').getBoundingClientRect(),occupied=[];
      const forbidden=['.map-heading','.map-tools','.map-legend','.map-source'].map(s=>document.querySelector(s).getBoundingClientRect());
      const overlap=(a,b)=>a.left<b.right+2 && a.right>b.left-2 && a.top<b.bottom+2 && a.bottom>b.top-2;
      cityLabels.slice().sort((a,b)=>Number(selected.has(b.c.code))-Number(selected.has(a.c.code))).forEach(({c,tooltip})=>{
        const el=tooltip.getElement();if(!el)return;
        const show=map.getZoom()>=(media.matches?7.5:7)||selected.has(c.code);el.style.display=show?'':'none';if(!show)return;
        const box=el.getBoundingClientRect();const clipped=box.left<rect.left+3||box.right>rect.right-3||box.top<rect.top||box.bottom>rect.bottom;
        if(clipped||[...forbidden,...occupied].some(other=>overlap(box,other)))el.style.display='none';else occupied.push(box);
      });
    }
    map.on('zoomend moveend',adaptLabels);adaptLabels();
    const markers=L.layerGroup().addTo(map);const markerByCity=new Map();
    // COR-01 : les zones de clic de 44 px peuvent se chevaucher (Béligneux/Lyon).
    // Privilégier le centre le plus proche du pointeur, sans déplacer les repères.
    function nearestMarkerCode(e,fallback){
      const pointer=e.originalEvent||e;
      if(pointer.key||(pointer.type==='click'&&pointer.detail===0)||!Number.isFinite(pointer.clientX)||!Number.isFinite(pointer.clientY))return fallback;
      let chosen=fallback,distance=Infinity;
      markerByCity.forEach((candidate,code)=>{
        const element=candidate.getElement();if(!element)return;
        const rect=element.getBoundingClientRect(),x=pointer.clientX,y=pointer.clientY;
        if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return;
        const d=(x-(rect.left+rect.width/2))**2+(y-(rect.top+rect.height/2))**2;
        if(d<distance||(d===distance&&code===fallback)){distance=d;chosen=code;}
      });
      return chosen;
    }
    function closeMarkerTooltips(keepCode=''){
      markerByCity.forEach((marker,code)=>{if(code!==keepCode)marker.closeTooltip();const el=marker.getElement();if(el)el.title=el.getAttribute('aria-label');});
    }
    function showNearestMarkerTooltip(e,fallback){
      const code=nearestMarkerCode(e,fallback);
      closeMarkerTooltips(code);
      const selected=markerByCity.get(code),hit=markerByCity.get(fallback);
      if(selected){selected.openTooltip();if(hit)hit.getElement().title=selected.getElement().getAttribute('aria-label');}
    }
    function updateMarkers(rows,selectedCity=''){
      markers.clearLayers();markerByCity.clear();
      const groups=model.groups(rows);
      groups.forEach((regs,code)=>{
        const c=model.cities.get(code),n=regs.length;
        const marker=L.marker([c.coordonnees[1],c.coordonnees[0]],{keyboard:true,riseOnHover:true,alt:'',title:c.nom+' · '+(n>1?n+(model.mode==='demonstration'?' unités fictives':' unités documentaires'):regs[0].nom),icon:L.divIcon({className:'marker-host'+(code===selectedCity?' selected':''),html:'<span class="regiment-dot'+(n>1?' multiple':'')+'">'+(n>1?n:'')+'</span>',iconSize:[44,44],iconAnchor:[22,22]})}).addTo(markers);
        marker.bindTooltip(esc(n>1?c.nom+' · '+n+(model.mode==='demonstration'?' unités fictives':' unités documentaires'):regs[0].nom),{direction:'top',offset:[0,-16],className:'marker-tooltip'});
        marker.on('click',e=>{const target=nearestMarkerCode(e,code),units=groups.get(target)||regs;go(units.length>1?{commune:target}:{regiment:units[0].id});});
        marker.on('mouseover mousemove',e=>showNearestMarkerTooltip(e,code));
        marker.on('mouseout',closeMarkerTooltips);
        const el=marker.getElement();el.setAttribute('aria-label',c.nom+' · '+(n>1?n+(model.mode==='demonstration'?' unités fictives':' unités documentaires'):regs[0].nom));el.setAttribute('data-city',code);el.setAttribute('data-unit-count',String(n));
        el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();go(n>1?{commune:code}:{regiment:regs[0].id});}});
        markerByCity.set(code,marker);
      });
    }
    function announce(text){announcer.textContent=text;}
    const {home,regiment,job,group}=window.FE_PANELS.create({config,model,state,panel,updateMarkers,announce});
    function go(params){const next=new URLSearchParams(params).toString();if(location.hash.slice(1)===next)route();else location.hash=next;}
    function route(){
      const params=new URLSearchParams(location.hash.slice(1)),id=params.get('regiment'),jobId=params.get('metier'),city=params.get('commune');
      const r=model.visible.find(x=>x.id===id);
      const displayedJob=r&&jobId?model.forDisplay(r.id).find(x=>x.metier.id===jobId):null;
      const invalid=(id&&!r)||(jobId&&!displayedJob)||(city&&!model.cities.has(city));
      if(invalid){home();announce('Cette fiche est indisponible dans ce mode. Retour à la liste.');}
      else if(r){
        const rows=model.filter(state);if(!rows.some(x=>x.id===r.id))rows.push(r);
        updateMarkers(rows,model.mappable(r)?r.commune:'');if(jobId)job(r,displayedJob.metier);else regiment(r);
        if(model.mappable(r)){const c=model.location(r);map.panInside([c.coordonnees[1],c.coordonnees[0]],{paddingTopLeft:[50,140],paddingBottomRight:[70,90],animate:!reduced});}
        announce((jobId?displayedJob.metier.titre:r.nom)+', fiche ouverte.');
      }
      else if(city){const rows=model.filter(state);group(city,rows.filter(r=>r.commune===city&&model.mappable(r)));updateMarkers(rows,city);}
      else home();
      const title=$('panel-title');if(!state.first&&title){title.focus({preventScroll:true});if(media.matches)document.querySelector(r||city?'.panel':'.map-stage').scrollIntoView({behavior:'auto',block:'start'});else document.querySelector('.panel').scrollTop=0;}state.first=false;
      document.title=(!invalid&&r?(jobId?displayedJob.metier.titre:r.nom)+' · ':'')+'FOR ENGAGEMENT';
    }
    panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-regiment'))go({regiment:b.dataset.regiment});else if(b.hasAttribute('data-job'))go({regiment:b.dataset.owner,metier:b.dataset.job});else if(b.hasAttribute('data-back'))go(b.dataset.back?{regiment:b.dataset.back}:{});});
    window.addEventListener('hashchange',route);
    document.querySelector('.skip-link').addEventListener('click',e=>{e.preventDefault();$('panel-title').focus();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && location.hash){const p=new URLSearchParams(location.hash.slice(1));go(p.has('metier')?{regiment:p.get('regiment')}:{});}});
    $('zoom-in').addEventListener('click',()=>map.zoomIn());$('zoom-out').addEventListener('click',()=>map.zoomOut());$('reset-map').addEventListener('click',()=>{overview();announce('Vue des deux régions rétablie.');});
    let resizeTimer;new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{map.invalidateSize({pan:false});adaptLabels();},100);}).observe($('map'));
    media.addEventListener('change',()=>{overview();adaptLabels();});
    const modeLabels={documentaire:['Aperçu documentaire provisoire · Visibilité locale, aucune autorisation de publication','APERÇU<span>DOCUMENTAIRE</span>','Unité documentaire'],demonstration:['Jeu fictif séparé · Aucune association avec les unités réelles','EXEMPLES<span>FICTIFS</span>','Unité fictive'],publication:[config.publicationPrete?'Catalogue validé · Communes publiques uniquement':'Préparation web · Aucun contenu autorisé à publication','PRÉPARATION<span>WEB</span>','Unité validée']};
    const labels=modeLabels[model.mode];document.querySelector('.demo-strip').textContent=labels[0];document.querySelector('.prototype').innerHTML=labels[1];$('point-legend').textContent=labels[2];
    route();document.documentElement.dataset.appReady='true';
  } catch(err){$('error').hidden=false;$('error').textContent='La carte ne peut pas être chargée. Vérifiez que le dossier a été entièrement extrait et que ses données sont valides. Détail : '+err.message;console.error(err);}
})();
