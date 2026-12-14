(()=>{'use strict';const grid=document.querySelector('#cal-grid'),month=document.querySelector('#cal-month'),details=document.querySelector('#cal-details');if(!grid)return;const src=new URL('fixtures.json',document.currentScript.src),today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());let [year,m]=today.split('-').map(Number),selected=null,rows=[];const dateKey=(y,m,d)=>[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');const format=(k,options)=>new Intl.DateTimeFormat('fr-FR',{...options,timeZone:'UTC'}).format(new Date(k+'T12:00:00Z'));const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const regional=[
 ['TR3','2026-12-18','2026-12-20','Rezé'],
 ['TR4','2027-01-22','2027-01-24','Ancenis'],
 ['TR5','2027-02-12','2027-02-14','La Roche-sur-Yon'],
 ['TR6 + Coupe de Sainte-Hermine','2027-03-26','2027-03-29','Sainte-Hermine'],
 ['TR7','2027-04-23','2027-04-25','Bauné'],
 ['TR8','2027-05-21','2027-05-23','Les Herbiers']
];
const firstWeekday=(y,m,day)=>1+(day-new Date(Date.UTC(y,m-1,1)).getUTCDay()+7)%7;
function eventsOn(k){
 const [y,mo,d]=k.split('-').map(Number);
 const events=rows.filter(r=>r.date===k).map(r=>({...r,kind:'match'}));
 if(k>='2027-01-01' && d===(y===2027&&mo===1?8:firstWeekday(y,mo,5))) events.push({kind:'3d',title:'Tournoi 3D',competition:'Tournoi du club'});
 if(k>='2026-12-17' && d===14+firstWeekday(y,mo,4)) events.push({kind:'snooker',title:'Soirée snooker',competition:'Rendez-vous mensuel du club'});
 for(const [title,start,end,venue] of regional) if(k>=start&&k<=end) events.push({kind:'regional',title,competition:'Tournoi régional · Blackball',venue,start,end});
 return events;
}
const kinds={match:'DD1', '3d':'3D', regional:'TR',snooker:'SN'};
const scores=window.BPGScores;
const matchState=r=>scores?.matchState(r);
const regionalState=r=>scores?.regionalState(r.title);
const isDone=r=>['finished','cancelled','canceled','walkover'].includes(matchState(r)?.matchstatus);
const liveTag=()=>el('span','bpg-live','LIVE');

function upcomingClubEvents(day){
 const [y,mo]=day.split('-').map(Number);
 const ends=regional.filter(([, ,end])=>end>=day);
 const seasonEnd=ends.length?ends[ends.length-1][2]:day;
 const minEnd=new Date(Date.UTC(y,mo+1,0)).toISOString().slice(0,10);
 const horizon=seasonEnd>minEnd?seasonEnd:minEnd;
 const events=ends.filter(([title])=>!regionalState({title})?.finished).map(([title,start,end,venue])=>({kind:'regional',title,start,end,venue}));
 const end=new Date(horizon+'T00:00:00Z');
 for(let d=new Date(day+'T00:00:00Z');d<=end;d.setUTCDate(d.getUTCDate()+1)){
  const key=d.toISOString().slice(0,10);
  for(const r of eventsOn(key)) if(r.kind==='3d'||r.kind==='snooker') events.push({...r,start:key,end:key});
 }
 return events.sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title));
}

function agendaEntries(data,now,day) {
 const competitions=scores?.upcomingEntries(data,now)||data.filter(r=>!['completed','cancelled','postponed'].includes(r.status)&&(r.endAt?new Date(r.endAt)>now:r.date>=day)).map(r=>({...r,kind:'match',start:r.date,end:r.date}));
 const club=upcomingClubEvents(day).filter(r=>r.kind!=='regional'||!scores);
 return [...competitions,...club].sort((a,b)=>a.start.localeCompare(b.start)||(a.time||'99:99').localeCompare(b.time||'99:99'));
}
const parisDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
const agendaDate=date=>format(date,{dateStyle:'long'});
function dateRange(start,end){
 if(start===end)return agendaDate(start);
 return 'Du '+format(start,start.slice(0,7)===end.slice(0,7)?{day:'numeric'}:{day:'numeric',month:'long'})+' au '+agendaDate(end);
}
function appendCueScore(parent,r,labelClass=''){
 const url=r.cueScoreUrl;
 if(r.kind!=='match'||typeof url!=='string'||!/^https:\/\/cuescore\.com\/match\/\?matchId=\d+$/.test(url))return;
 const line=el('span',labelClass);
 const link=el('a','fixture-cuescore','Voir le match sur CueScore ↗');
 link.href=url;
 line.append(link);parent.append(line);
}
let lastAgenda='';
function renderAgenda(unavailable=false){
 const target=document.querySelector('#agenda-unified');
 if(!target)return;
 const now=new Date(),grouped=new Map(),entries=agendaEntries(rows,now,parisDay.format(now));
 const signature=JSON.stringify([unavailable,entries,scores?.agendaSignature()]);
 if(signature===lastAgenda)return;
 lastAgenda=signature;
 target.replaceChildren();
 if(unavailable)target.append(el('p','note','Les rencontres du BPG ne sont pas disponibles pour le moment.'));
 if(!entries.length){target.append(el('p','note','Aucun événement à venir publié.'));return;}
 for(const r of entries){if(!grouped.has(r.start))grouped.set(r.start,[]);grouped.get(r.start).push(r);}
 for(const [date,group] of grouped){
  const part=el('section','fixture-group'),heading=el('h3','fixture-group-heading');
  if(group.length===1&&group[0].end!==date)heading.textContent=dateRange(date,group[0].end);
  else {const time=el('time','',agendaDate(date));time.dateTime=date;heading.append(time);}
  const list=el('ul','fixture-list');
  for(const r of group){
   const item=el('li','fixture-compact'),body=el('div','fixture-detail');
   const marker=el('div','fixture-hour');
   marker.append(el('span','cal-tag cal-tag-'+r.kind,kinds[r.kind]));
   if(r.time)marker.append(el('div','',r.time.replace(':','h')));
   if(matchState(r)?.matchstatus==='playing'||regionalState(r)?.live)marker.append(liveTag());
   const people=r.clubParticipants||[],title=el('strong','fixture-teams');
   if(r.title)title.textContent=r.title;
   else for(const [i,name] of [r.team||people.join(', '),r.opponent].filter(Boolean).entries()){
    if(i)title.append(el('span','fixture-separator',' / '));
    title.append(el('span',people.includes(name)?'fixture-club':'',name));
   }
   const range=group.length>1&&r.end!==date?dateRange(r.start,r.end):'';
   const category=r.kind==='regional'?'Tournoi régional · Blackball':r.competition||r.discipline;
   body.append(title,el('span','fixture-meta',[range,category,r.venue].filter(Boolean).join(' · ')));
   if(r.address)body.append(el('span','fixture-address',r.address));
   appendCueScore(body,r,'fixture-address');
   scores?.appendAgenda(body,r);
   item.append(marker,body);list.append(item);
  }
  part.append(heading,list);target.append(part);
 }
}
function select(k){selected=k;details.replaceChildren(el('h3','',format(k,{dateStyle:'full'})));const matches=eventsOn(k).sort((a,b)=>(a.time||'').localeCompare(b.time||''));if(!matches.length){details.append(el('p','','Aucun événement publié pour cette date.'));return}const ul=el('ul');for(const r of matches){const li=el('li');const name=r.title||([r.team,r.opponent].filter(Boolean).join(' / ')||r.clubParticipants.join(', '));const when=r.start?format(r.start,{day:'numeric',month:'long'})+' au '+format(r.end,{day:'numeric',month:'long'}):'';li.append(el('strong','',[r.kind!=='regional'?(r.time?r.time.replace(':','h'):'Horaire à confirmer'):'',name].filter(Boolean).join(' · ')),el('span','',[r.competition||r.discipline,when,r.venue,r.address].filter(Boolean).join(' · ')));appendCueScore(li,r);scores?.appendAgenda(li,r);ul.append(li)}details.append(ul)}function render(){const first=dateKey(year,m,1);month.textContent=format(first,{month:'long',year:'numeric'});grid.replaceChildren();for(const d of ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'])grid.append(el('span','cal-weekday',d));const offset=(new Date(Date.UTC(year,m-1,1)).getUTCDay()+6)%7;for(let i=0;i<offset;i++)grid.append(el('span','cal-empty'));const count=new Date(Date.UTC(year,m,0)).getUTCDate();for(let d=1;d<=count;d++){const k=dateKey(year,m,d),events=eventsOn(k),n=events.length,types=[...new Set(events.map(r=>r.kind))];const cell=el(n?'button':'div','cal-day'+(n?' has-event cal-kind-'+(types.length===1?types[0]:'mixed'):''),String(d));if(k===today)cell.setAttribute('aria-current','date');if(n){cell.type='button';cell.setAttribute('aria-label',format(k,{dateStyle:'full'})+' : '+events.map(r=>r.title||r.team||'Match').join(', '));cell.setAttribute('aria-pressed',String(selected===k));const markers=el('span','cal-markers');for(const type of types){markers.append(el('small','cal-tag cal-tag-'+type,kinds[type]));}cell.append(markers);cell.addEventListener('click',()=>{select(k);grid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===cell)))})}grid.append(cell)}if(!selected)details.replaceChildren(el('p','','Sélectionnez une date pour consulter le détail.'))}function move(delta){const d=new Date(Date.UTC(year,m-1+delta,1));year=d.getUTCFullYear();m=d.getUTCMonth()+1;selected=null;render()}document.querySelector('#cal-prev').addEventListener('click',()=>move(-1));document.querySelector('#cal-next').addEventListener('click',()=>move(1));document.querySelector('#cal-today').addEventListener('click',()=>{[year,m]=today.split('-').map(Number);selected=null;render()});fetch(src,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(data=>{if(!Array.isArray(data))throw Error('Format');rows=data.filter(r=>Array.isArray(r.clubParticipants)&&r.clubParticipants.length&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&!['cancelled','postponed'].includes(r.status));scores?.setFixtures(rows);render();renderAgenda()}).catch(()=>{renderAgenda(true);details.textContent='Calendrier momentanément indisponible.';document.querySelectorAll('.cal-toolbar button').forEach(b=>b.disabled=true)});window.addEventListener('bpg:scores',()=>{renderAgenda();if(selected)select(selected)});setInterval(()=>renderAgenda(),60000)})();