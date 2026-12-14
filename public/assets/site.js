;(()=>{
'use strict';
const src=document.currentScript?.src,nav=document.querySelector('#navigation'),shell=nav?.closest('.nav'),menu=shell?.querySelector('.menu');
if(!src||!nav||!shell||!menu)return;
const base=new URL('../',src),url=path=>new URL(path,base).href;
const path=location.pathname.replace(/index\.html$/,'').replace(/\/$/,'');
const current=dest=>{const u=new URL(dest);return !u.hash&&u.pathname.replace(/\/$/,'')===path};
const a=(label,dest,cls)=>{const n=document.createElement('a');n.textContent=label;n.href=url(dest);if(cls)n.className=cls;if(current(n.href))n.setAttribute('aria-current','page');return n};
const group=(label,items)=>{const d=document.createElement('details');d.className='bpg-nav-dropdown';const s=document.createElement('summary');s.textContent=label;d.append(s);const panel=document.createElement('div');panel.className='bpg-nav-panel';for(const item of items){if(typeof item==='string'){const h=document.createElement('span');h.className='bpg-nav-heading';h.textContent=item;panel.append(h)}else panel.append(a(item[0],item[1]))}if(panel.querySelector('[aria-current]'))s.classList.add('bpg-nav-current');d.append(panel);return d};
const club=group('Le Club',['Découvrir',['Présentation & disciplines','#club'],['Nos équipes','#equipes-2026-2027'],['Comité directeur','comite-directeur/'],['Nos partenaires','partenaires/'],['Galerie photos','galerie/'],'Ressources & services',['Documents & règlements','academie/reglements-ffb/'],['Nos applications · Chief Timer','chief-timer/'],['Horaires & tarifs','les-packs-billard/'],['Contact & accès','#contact']]);
const agenda=group('Agenda & résultats',[['Calendrier général','competitions/#calendar-title'],['Compétitions','competitions/'],['Scores en direct','competitions/#bpg-score-viewer']]);
const school=group('École',[['École de billard','ecole/'],['Académie en ligne','ecole/#academie'],['Billard au féminin','billard-au-feminin/']]);
nav.replaceChildren(a('Accueil','./'),a('Actualités','blog/'),agenda,school,a('Boutique','boutique/'),club);
const old=shell.querySelector('.bpg-nav-actions');if(old)old.remove();else shell.querySelector('.nav-cta')?.remove();
const actions=document.createElement('div');actions.className='bpg-nav-actions';actions.append(a('Adhérer ↗','les-packs-billard/','button small nav-cta'),a('Chief Timer','chief-timer/','button small nav-cta chief-timer-cta'));shell.append(actions);shell.classList.add('bpg-nav-v2');
const mq=window.matchMedia('(max-width:1120px)'),groups=[club,agenda,school];
const closeGroups=except=>groups.forEach(d=>{if(d!==except)d.open=false});
function setMenu(open){nav.hidden=!open;menu.setAttribute('aria-expanded',String(open));if(!open)closeGroups()}
function sync(){closeGroups();setMenu(!mq.matches)}
menu.textContent='Menu';menu.setAttribute('aria-label','Menu principal');menu.addEventListener('click',()=>setMenu(nav.hidden));
mq.addEventListener('change',sync);sync();
for(const d of groups)d.addEventListener('toggle',()=>{if(d.open)closeGroups(d)});
nav.addEventListener('click',e=>{if(e.target.closest('a')){closeGroups();if(mq.matches)setMenu(false)}});
document.addEventListener('click',e=>{if(!shell.contains(e.target)){closeGroups();if(mq.matches)setMenu(false)}});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const open=groups.find(d=>d.open);if(open){open.open=false;open.querySelector('summary').focus()}else if(mq.matches&&!nav.hidden){setMenu(false);menu.focus()}});
})();
(()=>{const search=document.querySelector('#search'),category=document.querySelector('#category'),count=document.querySelector('#count');const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();function filter(){let n=0;document.querySelectorAll('#archive .story').forEach(el=>{el.hidden=!(norm(el.dataset.search).includes(norm(search.value))&&(!category.value||el.dataset.category===category.value));if(!el.hidden)n++;});count.textContent=n+' article'+(n>1?'s':'')+' affiché'+(n>1?'s':'');}if(search&&category){search.addEventListener('input',filter);category.addEventListener('change',filter);}})();
;(()=>{'use strict';const target=document.querySelector('[data-upcoming]');if(!target)return;
const src=new URL('fixtures.json',document.currentScript.src),agenda=new URL('../competitions/',document.currentScript.src),clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}),fmt=new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'});
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const date=d=>fmt.format(new Date(d+'T12:00:00Z'));const live=()=>el('span','bpg-live','LIVE');
let fixtures=[],loaded=false,last='';const scores=window.BPGScores;
function link(id,match,label){const u=new URL(agenda);u.searchParams.set('competition',id);if(match)u.searchParams.set('match',match);u.hash='bpg-score-viewer';const a=el('a','fixture-cuescore',label);a.href=u.href;return a}
function render(){if(!loaded)return;const now=new Date(),day=clock.format(now);let rows=scores?.compactEntries(fixtures,now)||fixtures.filter(r=>r.date>=day&&!['completed','cancelled','postponed'].includes(r.status)).sort((a,b)=>a.date.localeCompare(b.date)).map(r=>({...r,kind:'match',start:r.date,end:r.date}));if(!scores&&rows.length)rows=rows.filter(r=>r.start===rows[0].start);const signature=JSON.stringify([rows,scores?.agendaSignature()]);if(signature===last)return;last=signature;target.replaceChildren();if(!rows.length){target.append(el('p','note','Aucune prochaine compétition publiée.'));return}
const groups=new Map();for(const r of rows){const key=r.start+'|'+r.end;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
for(const group of groups.values()){const first=group[0],section=el('section','fixture-group'),heading=el('div','fixture-group-heading'),time=el('time','',first.start===first.end?date(first.start):'Du '+date(first.start)+' au '+date(first.end));time.dateTime=first.start;heading.append(time);if(group.some(r=>scores?.entryLive(r)))heading.append(live());else if(first.kind==='match')heading.append(el('span','fixture-count',group.length+' rencontre'+(group.length>1?'s':'')));section.append(heading);const list=el('ul','fixture-list');
for(const r of group){const item=el('li','fixture-compact'),hour=el('span','fixture-hour',r.kind==='regional'?'TR':r.time?r.time.replace(':','h'):'À confirmer'),body=el('div','fixture-detail'),title=el('strong','fixture-teams');if(r.kind==='regional'){title.textContent=r.title+' · '+r.venue;body.append(title,el('span','fixture-meta','Tournoi régional · Blackball'));const categories=scores?.categoriesFor(r)||[];const cats=el('div','home-score-categories');for(const t of categories){const a=link(t.id,null,t.label);if(t.live)a.append(' ',live());cats.append(a)}body.append(cats)}else{const participants=r.clubParticipants||[];for(const [i,name] of [r.team||participants.join(', '),r.opponent].filter(Boolean).entries()){if(i)title.append(el('span','fixture-separator',' / '));title.append(el('span',participants.includes(name)?'fixture-club':'',name))}body.append(title,el('span','fixture-meta',[r.competition,r.venue].filter(Boolean).join(' · ')));const m=scores?.matchState(r);if(m?.matchstatus==='playing'){body.append(el('strong','home-live-score',m.scoreA+' – '+m.scoreB));hour.append(live())}const id=Number(r.cueScoreUrl?.match(/matchId=(\d+)$/)?.[1]);if(id)body.append(link(86974087,id,'Scores et résultats ↗'))}item.append(hour,body);list.append(item)}section.append(list);target.append(section)}
}
async function refresh(){try{const res=await fetch(src,{cache:'no-cache'});if(!res.ok)throw Error('HTTP '+res.status);const rows=await res.json();if(!Array.isArray(rows))throw Error('Format');fixtures=rows;loaded=true;scores?.setFixtures(fixtures);render()}catch(e){if(!loaded){target.replaceChildren(el('p','note','Calendrier temporairement indisponible.'))}console.warn('BPG calendrier',e)}}
window.addEventListener('bpg:scores',render);refresh();setInterval(render,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
})();
