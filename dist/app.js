'use strict';

const $ = id => document.getElementById(id);
const el = (tag, cls, content) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (content !== undefined) node.textContent = content;
  return node;
};
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const byName = (a,b) => a.localeCompare(b, 'pt', {numeric:true, sensitivity:'base'});
const bins = [
  {min:0,color:'#e4e3d6'},
  {min:1,color:'#cedaa4'},
  {min:4,color:'#a1bc86'},
  {min:8,color:'#719976'},
  {min:15,color:'#3e7055'}
];
const tint = count => bins.findLast(bin => count >= bin.min).color;
const features = ATLAS.features;
const places = features.map(f => f.properties);
const byId = new Map(places.map(p => [p.id, p]));
const groupForTrail=new Map();
const groupsByPlace=new Map(places.map(p=>[p.id,groupTrails(p.trails)]));
const counts = new Map();
const circularOnly = $('circular-only');
const difficultyScale=[
  {label:'Very easy',grades:['muito facil','low','baixo','baixa']},
  {label:'Easy',grades:['facil','low to moderate','medio/baixo','media/baixa','baixo/medio','baixa/media']},
  {label:'Medium',grades:['algo dificil','somewhat difficult','moderate','medio','media','moderado','moderada']},
  {label:'Difficult',grades:['dificil','hard','moderate to high','medio/alto','media/alta']},
  {label:'Very difficult',grades:['muito dificil','very hard','high','alto','alta']}
];
const fcmpLevels=['i','ii','iii','iv','v'];

const difficulty=$('difficulty');
difficultyScale.forEach(({label},i)=>difficulty.add(new Option((i+1)+' · '+label,String(i+1))));
difficulty.add(new Option('Unrated','unrated'));

const formatCount = n => n.toLocaleString('en-GB');
const plural = n => n === 1 ? 'trail' : 'trails';
const mobile = window.matchMedia('(max-width:740px)');
const atlasTitle = document.title;
let selected = null;
let selectedTrail = null;
let hover = null;
let returnTo = null;

function routeCode(trail) {
  return trail.guideCode || trail.code;
}
function baseCode(code) {
  return code.replace(/^(PRC?\s*\d+)[.-]\d+(?=\s*[A-Z]|$)/i,'$1');
}
function groupTrails(trails) {
  const groups=new Map();
  const codeKey=code=>code.replace(/\s+/g,'').toUpperCase();
  for (const trail of trails) {
    const ref=codeKey(trail.code);
    const parent=codeKey(trail.parentCode || baseCode(trail.code));
    const candidates=trail.parentName ? trails.filter(t=>t.name===trail.parentName && codeKey(t.code)===parent) :
      parent===ref ? [] : trails.filter(t=>codeKey(t.code)===parent);
    const main=candidates.length===1 ? candidates[0] : trail;
    // Length alternatives and named approaches can share a trail without a designated main option.
    const name=main.name.replace(/\s+\((?:(?:percurso )?(?:curto|médio|longo)|opção [a-z])\)$|\s+[-–—]\s+(?:Vertente\s+.+|Circular|Linear)$/i,'');
    const peers=name!==main.name;
    const key=peers ? codeKey(baseCode(main.code))+'|'+name : main;
    if (!groups.has(key)) groups.set(key,{name,main,peers,options:[]});
    const group=groups.get(key);
    group.options.push(trail);
    groupForTrail.set(trail,group);
  }
  for (const group of groups.values()) {
    if (group.options.length===1) {
      group.name=group.main.name;
      group.peers=false;
    }
    if (group.peers) {
      group.options.sort((a,b)=>Number(a.distance)-Number(b.distance) || byName(a.name,b.name));
      group.main=group.options[0];
    } else {
      group.options.sort((a,b)=>Number(b===group.main)-Number(a===group.main) || byName(routeCode(a),routeCode(b)));
    }
    group.code=group.peers ? baseCode(group.main.code) : group.main.code;
    group.guideCode=group.peers ? baseCode(routeCode(group.main)) : routeCode(group.main);
  }
  return [...groups.values()];
}
function matchesFilters(trail) {
  if (circularOnly.checked && trail.form!=='Circular') return false;
  return !difficulty.value || difficulty.value===String(trailDifficulty(trail) ?? 'unrated');
}
function listOption(group) {
  const options=circularOnly.checked || difficulty.value ? group.options.filter(matchesFilters) : group.options;
  return options.find(t=>t.status==='listed') || options[0];
}
function matchingGroups(place,status='listed') {
  return groupsByPlace.get(place.id).filter(g=>listOption(g)?.status===status);
}
function trailCountLabel(n) {
  return n+' '+(circularOnly.checked ? 'circular ' : '')+plural(n);
}
function routeIdentity({main:t}) {
  return t.sharedRoute ? 'shared:'+t.sharedRoute : t.relation ? 'relation:'+t.relation : [normalize(t.code),normalize(t.name),t.form || ''].join('|');
}
function refreshCounts() {
  const nationalRoutes=new Set();
  for (const p of places) {
    const active=matchingGroups(p);
    counts.set(p.id,active.length);
    // Shared routes count once nationally and once in each participating municipality.
    for (const group of active) nationalRoutes.add(routeIdentity(group));
  }
  $('active-total').textContent=formatCount(nationalRoutes.size);
  $('area-total').textContent=formatCount(places.filter(p=>counts.get(p.id)>0).length);
  $('active-caption').textContent=difficulty.value ? 'Matching trails' : circularOnly.checked ? 'Circular trails' : 'Trails in the atlas';
  $('legend-title').textContent=circularOnly.checked ? 'Mapped circular trails' : 'Mapped trails';
}
refreshCounts();
$('wiki-source').href = ATLAS.wiki;
$('snapshot').dateTime = ATLAS.date;
$('snapshot').textContent = new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(ATLAS.date));
const map = L.map('map', {
  zoomControl:false, attributionControl:false,
  minZoom:5,maxZoom:17, maxBounds:[[30,-20],[48,4]], maxBoundsViscosity:.85
});
function pane(name,z) {
  const p = map.createPane(name);
  p.style.zIndex = z;
  p.style.pointerEvents = 'none';
}
pane('land',205);
pane('grid',210);
pane('municipalities','var(--municipality-pane-z, 400)');
pane('relief',430);
pane('localRelief',431);
pane('terrainTiles',432);
pane('streetDetail',433);
pane('trackCasings',435);
pane('trackLines',440);
pane('trackHits',445);
pane('labels',450);
pane('routeMarkers',455);
L.geoJSON(ATLAS.land.map(geometry=>({type:'Feature',geometry})),{
  pane:'land',interactive:false,style:{stroke:true,color:'#b7baa4',weight:.65,fill:true,fillColor:'#e9e9d9',fillOpacity:1}
}).addTo(map);
L.imageOverlay('relief.webp',[[34.307143856288036,-14.0625],[47.04018214480666,0]],{pane:'relief',interactive:false,opacity:.83}).addTo(map);
const detailZoom=11;
const tileOptions={minZoom:detailZoom,maxZoom:17,noWrap:true,updateWhenIdle:true};
const terrain=L.layerGroup([
  L.imageOverlay('lousa-relief.webp',[[40.003,-8.410],[40.225,-8.070]],{pane:'localRelief',interactive:false,alt:''})
]);
if (/^https?:$/.test(location.protocol)) {
  const relief=new ElevationRelief({...tileOptions,pane:'terrainTiles',maxNativeZoom:14});
  relief.addTo(terrain);
  relief.on('load',()=>{
    $('terrain-unavailable').hidden=!map.hasLayer(terrain) || !!relief.getContainer()?.querySelector('[data-shaded]');
  });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    ...tileOptions,pane:'streetDetail',referrerPolicy:'strict-origin-when-cross-origin'
  }).addTo(terrain);
}
for (let lng=-15;lng<=0;lng++) L.polyline([[32,lng],[48,lng]],{pane:'grid',interactive:false,color:'#77948f',opacity:.21,weight:.6,dashArray:'2 4'}).addTo(map);
for (let lat=32;lat<=48;lat++) L.polyline([[lat,-17],[lat,2]],{pane:'grid',interactive:false,color:'#77948f',opacity:.21,weight:.6,dashArray:'2 4'}).addTo(map);

const layers = new Map();
function style(place) {
  const picked = place.id===selected, over = place.id===hover;
  return {
    color:picked?'#93472d':over?'#293e2a':'#83768a',
    weight:picked?3:over?2:1,opacity:picked || over?1:.86,
    fillColor:picked?'#e7b779':'#e5e9d8',fillOpacity:1
  };
}
function restyle(id) {
  if (layers.has(id)) layers.get(id).setStyle(style(byId.get(id)));
}
L.geoJSON(features,{
  pane:'municipalities',
  style:f=>style(f.properties),
  onEachFeature(f,layer) {
    const p=f.properties;
    layers.set(p.id,layer);
    layer.bindTooltip(()=>el('div',null,p.name),{className:'trail-tip municipality-tip',sticky:true,direction:'top',opacity:1});
    layer.on({
      mouseover() { hover=p.id;restyle(p.id);if(!selected)layer.bringToFront(); },
      mouseout() { hover=null;restyle(p.id); },
      click() { selectPlace(p.id,{zoom:trackedPlaces.has(p.id) && map.getZoom()<detailZoom,scroll:true}); }
    });
  }
}).addTo(map);
const trackColors=['#953c27','#14616a','#624483','#845711','#196846','#864567','#375b86'];
const tracks=new Map();
const trackExtents=new Map(Object.entries(window.ATLAS_TRACK_INDEX).map(([id,bounds])=>[id,L.latLngBounds(bounds)]));
const trackedPlaces=new Set(trackExtents.keys());
const trackLoads=new Map();
const failedTracks=new Set();
let activeTrack=null;

function trailRecord(records,trail) {
  return records[trail.code+' | '+trail.name] || records[trail.code];
}

const routeMarkerLayer=L.layerGroup().addTo(map);
const clustersByZoom=new Map();
let markerZoom=null;

function clusterRoutes(routes,zoom) {
  const radius=46;
  const clusters=[];
  for (const route of routes) {
    let cluster={...route,point:map.project(route.latlng,zoom)};
    // Merge nearby clusters until their marker centres are separated by the radius.
    while (true) {
      let nearest=-1, distance=radius;
      for (let i=0;i<clusters.length;i++) {
        const gap=cluster.point.distanceTo(clusters[i].point);
        if (gap<distance) { nearest=i;distance=gap; }
      }
      if (nearest===-1) break;
      const other=clusters.splice(nearest,1)[0];
      const count=cluster.count+other.count;
      const point=cluster.point.multiplyBy(cluster.count).add(other.point.multiplyBy(other.count)).divideBy(count);
      cluster={point,count,latlng:map.unproject(point,zoom)};
    }
    clusters.push(cluster);
  }
  return clusters;
}

function refreshRouteClusters() {
  const routes=new Map();
  for (const place of places) {
    const points=window.ATLAS_TRACK_POINTS[place.id];
    if (!points) continue;
    for (const group of matchingGroups(place)) {
      const identity=routeIdentity(group);
      if (routes.has(identity)) continue;
      const trail=group.options.find(t=>t.status==='listed' && matchesFilters(t) && trailRecord(points,t));
      if (trail) routes.set(identity,{latlng:L.latLng(trailRecord(points,trail)),count:1,route:{place,trail}});
    }
  }
  // Build from the most detailed marker zoom so clusters only merge as zoom decreases.
  let clusters=[...routes.values()];
  for (let zoom=detailZoom-1;zoom>=map.getMinZoom();zoom--) {
    clusters=clusterRoutes(clusters,zoom);
    clustersByZoom.set(zoom,clusters);
  }
  markerZoom=null;
}

function redrawRouteMarkers() {
  const zoom=map.getZoom();
  if (markerZoom===zoom) return;
  markerZoom=zoom;
  routeMarkerLayer.clearLayers();
  if (zoom>=detailZoom) return;
  for (const {latlng,count,route} of clustersByZoom.get(Math.floor(zoom))) {
    const title=route ? routeCode(route.trail)+' · '+route.trail.name : trailCountLabel(count)+' · View trails';
    const size=route ? 20 : count<10 ? 32 : count<100 ? 38 : 44;
    const marker=L.marker(latlng,{pane:'routeMarkers',title,
      icon:L.divIcon({className:route?'route-marker':'route-cluster',html:route?'':String(count),iconSize:[size,size],iconAnchor:[size/2,size/2]})
    });
    marker.on('add',()=>{
      const icon=marker.getElement();
      icon.setAttribute('aria-label',title);
      icon.addEventListener('keydown',event=>{
        if (event.key!=='Enter' && event.key!==' ') return;
        event.preventDefault();
        event.stopPropagation();
        marker.fire('click',{originalEvent:event});
      });
    });
    marker.on('click',event=>{
      const keyboard=event.originalEvent?.type==='keydown';
      if (route) selectPlace(route.place.id,{trail:route.trail,zoom:true,scroll:true,focus:keyboard?'keyboard':true});
      else {
        map.setView(latlng,detailZoom);
        if (keyboard) map.getContainer().focus({preventScroll:true});
      }
    });
    marker.addTo(routeMarkerLayer);
  }
}

function registerTracks(place,records) {
  for (const trail of place.trails) {
    const record=trailRecord(records,trail);
    if (!record) continue;
    const family=Number(routeCode(trail).match(/\d+/)?.[0] || 1);
    const color=trackColors[(family-1)%trackColors.length] || trackColors[0];
    const line=L.polyline(record.parts,{
      pane:'trackLines',interactive:false,color,weight:3,dashArray:record.approximate?'6 5':null
    });
    const points=line.getLatLngs();
    const casing=L.polyline(points,{pane:'trackCasings',interactive:false,color:'#fffbee',weight:5.5,opacity:.94});
    const hit=L.polyline(points,{pane:'trackHits',weight:14,opacity:0,bubblingMouseEvents:false});
    const track={place,trail,record,color,line,hit,group:L.layerGroup([casing,line,hit])};
    hit.bindTooltip(()=>{
      const tip=el('div',null,routeCode(trail)+' · '+trail.name);
      if (record.approximate) tip.append(el('span',null,'Approximate track'));
      return tip;
    },{className:'trail-tip',sticky:true,direction:'top'});
    hit.on('click',()=>selectPlace(place.id,{trail,zoom:true,scroll:true,focus:true}));
    tracks.set(trail,track);
  }
}

function loadTracks(id) {
  if (trackLoads.has(id)) return trackLoads.get(id);
  const place=byId.get(id);
  const script=document.createElement('script');
  script.src='tracks/'+id+'.js';
  const ready=new Promise(resolve=>{
    script.onload=()=>{
      const records=window.ATLAS_TRACKS?.[id];
      if (records) registerTracks(place,records);
      resolve(Boolean(records));
    };
    script.onerror=()=>resolve(false);
  }).then(ok=>{
    script.remove();
    if (!ok) failedTracks.add(id);
    if (selected===id) {
      const content=$('detail-content');
      const focused=document.activeElement;
      const restoreFocus=content.contains(focused);
      const href=restoreFocus ? focused.getAttribute('href') : null;
      const scroll=content.scrollTop;
      let title;
      if (selectedTrail) {
        setActiveTrack(tracks.get(selectedTrail) || null);
        title=renderTrail(place,selectedTrail);
      } else {
        title=renderDetail(place);
      }
      if (restoreFocus) (href && [...content.querySelectorAll('a')].find(a=>a.getAttribute('href')===href) || title).focus({preventScroll:true});
      content.scrollTop=scroll;
    }
    updateTrackLayers();
    redrawLabels();
    return ok;
  });
  trackLoads.set(id,ready);
  document.head.append(script);
  return ready;
}

function updateTrackLayers() {
  const detailed=map.getZoom()>=detailZoom;
  if (detailed && !map.hasLayer(terrain)) terrain.addTo(map);
  if (!detailed && map.hasLayer(terrain)) terrain.remove();
  $('map').classList.toggle('terrain-view',detailed);
  $('terrain-credit').hidden=!detailed;
  $('atlas-credit').hidden=detailed;
  if (!detailed) $('terrain-unavailable').hidden=true;
  const bounds=map.getBounds();
  if (detailed) {
    for (const [id,extent] of trackExtents) if (bounds.intersects(extent)) loadTracks(id);
  }
  for (const {trail,group,line} of tracks.values()) {
    const show=detailed && bounds.intersects(line.getBounds()) &&
      (trail===selectedTrail || (trail.status==='listed' && matchesFilters(trail)));
    if (show && !map.hasLayer(group)) group.addTo(map);
    if (!show && map.hasLayer(group)) group.remove();
  }
  if (activeTrack) activeTrack.line.bringToFront();
}
function setActiveTrack(track) {
  if (activeTrack) activeTrack.line.setStyle({weight:3});
  activeTrack=track;
  if (track) track.line.setStyle({weight:5}).bringToFront();
}
function zoomToTrack(track) {
  map.fitBounds(track.line.getBounds(),{padding:[35,40],maxZoom:16,animate:false});
}
map.on('moveend',updateTrackLayers);
L.control.scale({position:'bottomright',imperial:false,maxWidth:78}).addTo(map);
const labelLayer=L.layerGroup().addTo(map);
const placesOnMap=[
  ['Porto',41.15,-8.61,0],['Lisboa',38.72,-9.14,0],['Faro',37.02,-7.93,0],
  ['Braga',41.55,-8.43,6.6],['Coimbra',40.21,-8.43,0],['Évora',38.57,-7.91,0],
  ['Bragança',41.81,-6.76,0],['Vila Real',41.3,-7.74,7.35],['Guarda',40.54,-7.27,7],
  ['Castelo Branco',39.82,-7.49,7],['Viseu',40.66,-7.91,7.35],['Beja',38.02,-7.86,7.25],['Leiria',39.74,-8.81,7.25]
];
function label(latlng,text,cls,anchor,width) {
  const tag=el('span',cls,text);
  return L.marker(latlng,{pane:'labels',interactive:false,keyboard:false,
    icon:L.divIcon({className:'map-label',html:tag,iconSize:[width,20],iconAnchor:anchor})
  }).addTo(labelLayer);
}
function redrawLabels() {
  labelLayer.clearLayers();
  const zoom=map.getZoom();
  const terrainView=map.hasLayer(terrain);
  redrawRouteMarkers();
  const visibleTracks=!terrainView ? [] : [...tracks.values()].filter(track=>
    map.hasLayer(track.group) && map.getBounds().intersects(track.line.getBounds()));
  $('legend-title').hidden=terrainView;
  $('route-key').hidden=terrainView;
  $('track-key').hidden=!terrainView;
  $('gpx-key').hidden=!visibleTracks.length;
  $('track-key').querySelector('.approximate').hidden=!visibleTracks.some(track=>track.record.approximate);
  if (zoom<8.5) {
    for (const [name,lat,lng,min] of placesOnMap) if (zoom>=min) label([lat,lng],name,'city-label',[5,8],name.length*7+18);
    if (!mobile.matches) label([39.3,-10.63],'Atlantic Ocean','sea-label',[58,6],122);
    label([40.05,-5.7],'SPAIN','land-label',[33,5],72);
  }
  $('zoom-in').disabled=zoom>=map.getMaxZoom();
  $('zoom-out').disabled=zoom<=map.getMinZoom();
}
function home() {
  const pad=mobile.matches ? [9,20] : [32,28];
  map.fitBounds([[36.96,-9.52],[42.155,-6.17]],{padding:pad,animate:false});
}
map.on('moveend',redrawLabels);
refreshRouteClusters();
home();
$('zoom-in').onclick=()=>map.zoomIn();
$('zoom-out').onclick=()=>map.zoomOut();
$('fit').onclick=home;
new ResizeObserver(()=>{
  map.invalidateSize();
  if (!selected) home();
}).observe($('map'));

function renderDirectory() {
  const term=normalize($('query').value.trim());
  const filtering=circularOnly.checked || difficulty.value;
  const filtered=places.filter(p=>(!filtering || counts.get(p.id)>0) && normalize(p.name+' '+p.district).includes(term));
  const order=$('sort').value;
  filtered.sort((a,b)=>(order==='count' ? counts.get(b.id)-counts.get(a.id) : 0) || byName(a.name,b.name));
  const fragment=document.createDocumentFragment();
  for (const p of filtered) {
    const n=counts.get(p.id);
    const row=el('button','muni');
    row.dataset.id=p.id;
    row.setAttribute('aria-label',p.name+', '+p.district+', '+trailCountLabel(n));
    const swatch=el('span','key-swatch');
    swatch.style.setProperty('--tint',tint(n));
    const words=el('span');
    words.append(el('span','muni-name',p.name),el('span','district',p.district+' district'));
    row.append(swatch,words,el('span','counter',n));
    fragment.append(row);
  }
  if (!filtered.length) fragment.append(el('p','empty','No matching municipality or district.'));
  $('places').replaceChildren(fragment);
  $('places').scrollTop=0;
}
$('places').onclick=event=>{
  const row=event.target.closest('button[data-id]');
  if (row) selectPlace(row.dataset.id,{zoom:true,focus:event.detail===0?'keyboard':'pointer'});
};
$('query').oninput=renderDirectory;
$('sort').onchange=renderDirectory;
$('route-filter').onchange=()=>{
  refreshCounts();
  refreshRouteClusters();
  updateTrackLayers();
  redrawLabels();
  renderDirectory();
  if (selected && !selectedTrail) renderDetail(byId.get(selected));
};
renderDirectory();

const wikiRatings={
  '1':{face:'🙁',description:'Most of the route still needs mapping'},
  '2':{face:'😐',description:'Significant sections still need mapping'},
  '3':{face:'🙂',description:'One mapper reports completion, possibly with minor gaps'},
  '4':{face:'😄',description:'Two mappers have verified completion'}
};
for (const [score,rating] of Object.entries(wikiRatings)) {
  const item=el('li');
  const face=el('span','rating-face',rating.face);
  face.setAttribute('aria-hidden','true');
  item.append(face,score+'/4 · '+rating.description);
  $('mapping-legend').append(item);
}
function osmIndicator(trail,label='OSM') {
  const score=trail.wikiRating;
  const rating=wikiRatings[score];
  let status='No wiki mapping rating available';
  if (rating) status='Wiki mapping '+score+'/4 · '+rating.description;
  else if (score==='0') status='Wiki mapping 0/4 · No route relation recorded';
  else if (score==='X') status='Wiki status X · Route flagged as unavailable';

  const indicator=el(trail.relation ? 'a' : 'span','osm-indicator');
  const face=el('span','rating-face',rating?.face ?? '?');
  face.setAttribute('aria-hidden','true');
  indicator.append(face,el('span','osm-label',label));
  if (trail.relation) {
    indicator.href='https://www.openstreetmap.org/relation/'+trail.relation;
    indicator.target='_blank';indicator.rel='noopener';
    indicator.title='View '+trail.name+' on OpenStreetMap. '+status;
  } else {
    indicator.setAttribute('role','img');
    indicator.title='No OpenStreetMap link available. '+status;
  }
  indicator.setAttribute('aria-label',indicator.title);
  return indicator;
}

function atlasDifficulty(grade) {
  if (!grade) return null;
  const text=normalize(String(grade)).trim();
  if (/^mide:\s*1\s*\/\s*1\s*\/\s*1\s*\/\s*1$/.test(text)) return 1;
  const fraction=text.match(/^(\d+)\s*\/\s*(\d+)$/) || text.match(/\bnivel\s+(\d+)\s+de\s+(\d+)$/);
  if (fraction) {
    const level=Number(fraction[1]), max=Number(fraction[2]);
    if (max<2 || level<1 || level>max || !Number.isSafeInteger(max)) return null;
    return 1+Math.round(4*(level-1)/(max-1));
  }
  const levelText=text.replace(/^fcmp\b[\s:–-]*/,'').replace(/^(?:level|nivel)\s+/,'');
  if (text.startsWith('fcmp') && /^[1-5]$/.test(levelText)) return Number(levelText);
  const roman=levelText.match(/\((?:nivel|level) ([iv]+)\)$/)?.[1] || levelText;
  const fcmpIndex=fcmpLevels.indexOf(roman);
  if (fcmpIndex!==-1) return fcmpIndex+1;
  const index=difficultyScale.findIndex(({label,grades})=>label.toLowerCase()===text || grades.includes(text));
  return index===-1 ? null : index+1;
}

function trailDifficulty(trail) {
  const details=trail.guideDetails;
  return details?.atlasDifficulty ?? atlasDifficulty(details?.difficulty);
}
function trailFacts(trail,full=false) {
  const details=trail.guideDetails || {};
  const list=el('dl',full?'overview-facts':'guide-facts');
  const fields=[['Walking time',details.duration,details.source]];
  const gradeSource=details.difficultySource || details.source;
  const level=trailDifficulty(trail);
  if (level) fields.push(['Atlas difficulty',level+'/5 · '+difficultyScale[level-1].label,full ? null : gradeSource]);
  if (full || !level) fields.push(['Guide rating',details.difficulty,gradeSource]);
  if (full) fields.unshift(['Distance',trail.distance && trail.distance+' km'],['Route type',trail.form]);
  for (const [label,value,source] of fields) {
    if (!value) continue;
    const item=el('div');
    const description=el('dd');
    if (source && source!==trail.officialUrl) {
      const link=el('a',null,value);
      link.href=source;link.target='_blank';link.rel='noopener';
      description.append(link);
    } else {
      description.textContent=value;
    }
    item.append(el('dt',null,label),description);
    list.append(item);
  }
  return list;
}

function trackOutline(track) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 76 60');
  svg.setAttribute('aria-hidden','true');
  const parts=track.line.getLatLngs().map(part=>part.map(latlng=>L.CRS.EPSG3857.project(latlng)));
  const bounds=L.bounds(parts.flat());
  const size=bounds.getSize(), centre=bounds.getCenter();
  const scale=Math.min(60/(size.x || 1),44/(size.y || 1));
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',parts.map(part=>{
    const points=part.map(p=>L.point(38+(p.x-centre.x)*scale,30-(p.y-centre.y)*scale));
    return L.LineUtil.simplify(points,.35).map((p,i)=>
      (i===0?'M':'L')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ');
  }).join(' '));
  if (track.record.approximate) path.setAttribute('stroke-dasharray','3 3');
  svg.append(path);
  return svg;
}

function trailSlug(trail) {
  return normalize(trail.code+' '+trail.name).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function trailHash(place,trail) {
  const group=groupForTrail.get(trail);
  const page='#'+place.id+'/'+trailSlug(group);
  return trail===group.main ? page : page+'?option='+trailSlug(trail);
}
const kmlUrls=new WeakMap();
function trailAction(cls,symbol,label) {
  const action=el('a','trail-action '+cls);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#i-'+symbol);
  svg.append(use);
  action.append(svg,el('span',null,label));
  return action;
}
function kmlDownload(place,trail,record) {
  if (!kmlUrls.has(trail)) {
    const ns='http://www.opengis.net/kml/2.2';
    const doc=document.implementation.createDocument(ns,'kml');
    function append(parent,tag,value) {
      const node=doc.createElementNS(ns,tag);
      if (value!==undefined) node.textContent=value;
      parent.appendChild(node);
      return node;
    }
    const mark=append(doc.documentElement,'Placemark');
    append(mark,'name',routeCode(trail)+' · '+trail.name);
    const notes=[place.name];
    if (record.note) notes.push(record.note);
    if (record.approximate) notes.push('Approximate track traced from the parish map.');
    if (trail.status==='closed') notes.push(trail.closureUrl ? 'Trail closed. Closure notice: '+trail.closureUrl : 'Flagged unavailable.');
    if (trail.officialUrl) notes.push('Trail guide: '+trail.officialUrl);
    if (record.attribution) notes.push(record.attribution);
    if (record.source) notes.push('Track source: '+record.source);
    else if (trail.relation) notes.push('© OpenStreetMap contributors · https://www.openstreetmap.org/relation/'+trail.relation);
    append(mark,'description',notes.join('\n'));
    const geometry=record.parts.length>1 ? append(mark,'MultiGeometry') : mark;
    for (const part of record.parts) {
      const line=append(geometry,'LineString');
      append(line,'tessellate','1');
      append(line,'coordinates',part.map(([lat,lon])=>lon+','+lat).join(' '));
    }
    const xml=new XMLSerializer().serializeToString(doc);
    const file=new Blob([xml],{type:'application/vnd.google-earth.kml+xml;charset=utf-8'});
    kmlUrls.set(trail,URL.createObjectURL(file));
  }
  const link=trailAction('kml-download','download','Download KML');
  link.href=kmlUrls.get(trail);
  link.download=trailSlug(trail)+(record.approximate?'-approximate':'')+'.kml';
  link.setAttribute('aria-label','Download KML for '+routeCode(trail)+' · '+trail.name);
  return link;
}
function trailActions(place,trail) {
  const actions=el('div','trail-actions');
  const guideUrl=trail.officialUrl || place.guide?.url;
  if (guideUrl) {
    const label=trail.officialUrl ? 'Official trail guide' : (place.guide.label || 'Municipal trail guide');
    const guide=trailAction('guide-action','book',/\.pdf(?:$|[?#])/i.test(guideUrl) ? label+' (PDF)' : label);
    guide.href=guideUrl;guide.target='_blank';guide.rel='noopener';
    actions.append(guide);
  }
  const record=tracks.get(trail)?.record;
  if (record) actions.append(kmlDownload(place,trail,record));
  return actions.childElementCount ? actions : null;
}
function trailList(place,groups) {
  const list=el('ul','detail-list');
  for (const group of [...groups].sort((a,b)=>byName(routeCode(a),routeCode(b))||byName(a.name,b.name))) {
    const t=listOption(group);
    const row=el('li','trail-row');
    const track=tracks.get(t);
    const copy=el('div','trail-copy');
    const heading=el('div','trail-heading');
    heading.append(el('span','trail-code',routeCode(group)));
    if (!group.peers) heading.append(osmIndicator(t));
    const name=el('a','trail-name',group.name);
    name.lang='pt';
    name.href=trailHash(place,t);
    name.dataset.group=trailSlug(group);
    copy.append(heading,name);
    const facts=[];
    if (group.peers) {
      const distances=group.options.map(option=>Number(option.distance));
      if (distances.every(n=>Number.isFinite(n) && n>0)) facts.push(Math.min(...distances)+'–'+Math.max(...distances)+' km');
    } else if (t.distance) facts.push(t.distance+' km');
    if (t.form && (!group.peers || group.options.every(option=>option.form===t.form))) facts.push(t.form);
    if (group.options.length>1) facts.push(group.options.length+' route options');
    if (t.status==='closed') facts.push('Flagged unavailable');
    if (track?.record.approximate) facts.push('Approximate track');
    if (facts.length) copy.append(el('span','trail-meta',facts.join(' · ')));
    if (t.guideDetails && !group.peers) copy.append(trailFacts(t));
    if (track) {
      row.classList.add('with-track');
      const preview=el('span','track-preview');
      preview.style.setProperty('--track-color',track.color);
      preview.append(trackOutline(track));
      row.append(preview);
    }
    row.append(copy);
    list.append(row);
  }
  return list;
}
function renderDetail(p) {
  const active=matchingGroups(p);
  const closed=matchingGroups(p,'closed');
  const intro=el('div','detail-intro');
  const title=el('h2','detail-title',p.name);
  title.setAttribute('tabindex','-1');title.lang='pt';
  intro.append(el('div','eyebrow',p.district+' district'),title,el('p','detail-meta',trailCountLabel(active.length)));
  if (p.guide) {
    const guide=el('a','municipal-guide',p.guide.label || 'Municipal trail guide');
    if (/\.pdf(?:$|[?#])/i.test(p.guide.url)) guide.append(' (PDF)');
    guide.href=p.guide.url;
    guide.target='_blank';
    guide.rel='noopener';
    intro.append(guide);
  }
  const content=$('detail-content');
  content.replaceChildren(intro);
  if (active.length) content.append(trailList(p,active));
  else {
    let message='The atlas has no trails listed for this municipality.';
    if (difficulty.value) message='No listed trails match these filters.';
    else if (circularOnly.checked) message='No trails in this count are marked circular.';
    else if (closed.length) message='Every listed route here is flagged unavailable.';
    content.append(el('p','empty no-trails',message));
  }
  if (closed.length) {
    const inactive=el('details','inactive');
    inactive.append(el('summary',null,closed.length+' unavailable '+plural(closed.length)),trailList(p,closed));
    content.append(inactive);
  }
  content.scrollTop=0;
  return title;
}
function routeOptionLabel(group,option) {
  if (!option.name.startsWith(group.name)) return option.name;
  const suffix=option.name.slice(group.name.length).replace(/^\s*[-–—]\s*/,'').trim();
  const lengths={'(curto)':'Short route','(médio)':'Medium route','(longo)':'Long route'};
  return lengths[suffix] || suffix || 'Main route';
}
function routeOptions(place,group,selectedOption) {
  const nav=el('nav','route-options');
  nav.setAttribute('aria-label','Route options');
  nav.append(el('h3',null,'Route options'));
  for (const option of group.options) {
    const link=el('a','route-option');
    link.href=trailHash(place,option);
    if (option===selectedOption) link.setAttribute('aria-current','true');
    const words=el('span','option-words');
    words.append(el('span','option-code',routeCode(option)),el('span',null,routeOptionLabel(group,option)));
    link.append(words);
    if (option.distance) link.append(el('span','option-length',option.distance+' km'));
    nav.append(link);
  }
  return nav;
}

function renderTrail(place,trail) {
  const group=groupForTrail.get(trail);
  const intro=el('div','detail-intro');
  const title=el('h2','detail-title trail-title',group.name);
  title.tabIndex=-1;
  title.lang='pt';
  intro.append(el('span','trail-code',routeCode(group)),title,el('p','detail-meta',place.name+' · '+place.district+' district'));
  if (trail.status==='closed') {
    const status=el('p','trail-status',trail.closureUrl ? 'Trail closed. ' : 'Flagged unavailable');
    if (trail.closureUrl) {
      const notice=el('a',null,'Closure notice');
      notice.href=trail.closureUrl;notice.target='_blank';notice.rel='noopener';
      status.append(notice);
    }
    intro.append(status);
  }

  const body=el('div','trail-overview');
  if (group.options.length>1) body.append(routeOptions(place,group,trail));
  const facts=trailFacts(trail,true);
  if (facts.childElementCount) body.append(facts);
  const track=tracks.get(trail);
  if (track) {
    const preview=el('button','track-preview overview-track');
    preview.type='button';
    preview.style.setProperty('--track-color',track.color);
    preview.append(trackOutline(track),el('span',null,'Show track on map'));
    preview.onclick=()=>{
      zoomToTrack(track);
      if (mobile.matches) $('map').scrollIntoView({block:'start'});
    };
    body.append(preview);
    if (track.record.source) {
      const source=el('p','trail-meta');
      const url=track.record.source.match(/https?:\/\/.+/)?.[0].trim();
      if (url) {
        const link=el('a',null,'Track source');
        link.href=url;link.target='_blank';link.rel='noopener';
        source.append(link);
      }
      const credit=track.record.attribution || track.record.source.split(/\s+·\s+https?:\/\//)[0];
      if (credit && !credit.startsWith('http')) source.append(document.createTextNode((url?' · ':'')+credit));
      if (source.textContent) body.append(source);
    }
    if (track.record.note) body.append(el('p','trail-meta',track.record.note));
    if (track.record.approximate) body.append(el('p','trail-meta','Approximate track traced from the parish map.'));
  } else {
    const message=failedTracks.has(place.id) ? 'Track data could not be loaded.' :
      trackedPlaces.has(place.id) && !window.ATLAS_TRACKS?.[place.id] ? 'Loading track data…' :
      'The map shows the municipality boundary.';
    body.append(el('p','map-context',message));
  }
  const actions=trailActions(place,trail);
  if (actions) body.append(actions);
  if (trail.relation || trail.wikiRating) body.append(osmIndicator(trail,'OpenStreetMap'));
  const content=$('detail-content');
  content.replaceChildren(intro,body);
  content.scrollTop=0;
  return title;
}

function selectPlace(id,{trail=null,zoom=false,scroll=false,focus=false,history=true}={}) {
  const place=byId.get(id);
  if (!place) return;
  const previous=selected;
  const previousTrail=selectedTrail;
  selectedTrail=trail;
  setActiveTrack(tracks.get(trail) || null);
  selected=id;
  returnTo=id;
  restyle(previous);restyle(id);
  const layer=layers.get(id);
  layer.bringToFront();
  layer.closeTooltip();
  $('detail-filter').append($('route-filter'));
  $('detail-filter').hidden=!!trail;
  $('back-label').textContent=trail ? place.name+' trails' : 'All municipalities';
  $('browse').hidden=true;$('detail').hidden=false;
  const title=trail ? renderTrail(place,trail) : renderDetail(place);
  document.title=(trail ? groupForTrail.get(trail).name+' · ' : '')+place.name+' · Trilhos';
  if (zoom) {
    if (activeTrack) zoomToTrack(activeTrack);
    else map.fitBounds(layer.getBounds(),{padding:mobile.matches?[24,30]:[50,55],maxZoom:trackedPlaces.has(id)?detailZoom:10,animate:false});
  }
  if (failedTracks.delete(id)) trackLoads.delete(id);
  if (trackedPlaces.has(id) && !window.ATLAS_TRACKS?.[id]) {
    const centre=map.getCenter(), level=map.getZoom();
    loadTracks(id).then(ok=>{
      if (ok && zoom && trail && selectedTrail===trail && activeTrack && map.getZoom()===level && map.getCenter().equals(centre)) {
        zoomToTrack(activeTrack);
      }
    });
  }
  updateTrackLayers();
  redrawLabels();
  const hash=trail ? trailHash(place,trail) : '#'+id;
  if (history && location.hash!==hash) window.history.pushState(null,'',hash);
  if (scroll && mobile.matches) $('sidebar').scrollIntoView({block:'start'});
  if (focus) {
    title.classList.toggle('keyboard-selection',focus==='keyboard');
    const origin=!trail && previous===id && previousTrail &&
      $('detail-content').querySelector('.trail-name[data-group="'+trailSlug(groupForTrail.get(previousTrail))+'"]');
    if (origin) {
      const closedList=origin.closest('details');
      if (closedList) closedList.open=true;
      origin.focus({preventScroll:true});
      origin.scrollIntoView({block:'nearest'});
    } else if (trail && previousTrail && groupForTrail.get(trail)===groupForTrail.get(previousTrail)) {
      ($('detail-content').querySelector('.route-option[aria-current]') || title).focus({preventScroll:true});
    } else title.focus({preventScroll:true});
  }
}
function overview({focus=false}={}) {
  selectedTrail=null;
  setActiveTrack(null);
  document.title=atlasTitle;
  const previous=selected;selected=null;restyle(previous);
  $('browse-filter').append($('route-filter'));
  $('browse').hidden=false;$('detail').hidden=true;home();
  if (focus) ($('places').querySelector('[data-id="'+returnTo+'"]') || $('query')).focus({preventScroll:true});
}
$('back').onclick=()=>{
  if (selectedTrail) {
    selectPlace(selected,{zoom:true,focus:true,scroll:true});
    return;
  }
  window.history.pushState(null,'',location.pathname+location.search);
  overview({focus:true});
};
$('view-map').onclick=()=>$('map').scrollIntoView({block:'start'});
function restoreLocation(focus=false) {
  const [path,query]=location.hash.slice(1).split('?');
  const [id,slug]=path.split('/');
  const place=byId.get(id);
  if (!place) return overview({focus});
  const group=groupsByPlace.get(id).find(g=>trailSlug(g)===slug);
  const option=new URLSearchParams(query).get('option');
  const trail=group ? group.options.find(t=>trailSlug(t)===option) || group.main
                    : place.trails.find(t=>trailSlug(t)===slug);
  if (trail && trailHash(place,trail)!==location.hash) window.history.replaceState(null,'',trailHash(place,trail));
  selectPlace(id,{trail,zoom:true,focus,scroll:!!trail,history:false});
}
window.addEventListener('hashchange',()=>restoreLocation(true));
if (location.hash) restoreLocation();

const dialog=$('data-dialog');
$('about').onclick=()=>dialog.showModal();
$('close-dialog').onclick=()=>dialog.close();
dialog.addEventListener('click',event=>{if(event.target===dialog){
  const b=dialog.getBoundingClientRect();
  if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom) dialog.close();
}});
