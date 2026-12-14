(()=>{"use strict";
const $=id=>document.getElementById(id),defaults={"opening":90,"shot":45,"extension":45,"max":1,"warning":20,"urgent":10,"sound":true,"voice":true,"vibration":true,"turnSound":false};
function normalize(raw){const c={...defaults};for(const [k,min,max] of [["opening",30,180],["shot",15,120],["extension",15,90],["max",0,5],["warning",6,60],["urgent",5,59]]){const v=Number(raw[k]);if(Number.isFinite(v))c[k]=Math.max(min,Math.min(max,Math.round(v)))}for(const k of ["sound","voice","vibration","turnSound"])if(typeof raw[k]==="boolean")c[k]=raw[k];c.warning=Math.min(c.warning,c.shot-1,c.opening-1);c.urgent=Math.min(c.urgent,c.warning-1);return c}
let cfg={...defaults};try{cfg=normalize(JSON.parse(localStorage.getItem("bpg44-clock-settings-v4")||"{}"))}catch{}
let clock=BPGClock.createClock(()=>performance.now(),cfg),audio,wake,started=false,lastTap=-Infinity;
function status(s){$("announcement").textContent=s}
function readyAudio(){try{const A=window.AudioContext||window.webkitAudioContext;if(A){audio??=new A();if(audio.state==="suspended")audio.resume().catch(()=>{})}}catch{}}
function beep(freq=680,d=.16){if(!cfg.sound||!audio||audio.state!=="running")return;const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.13,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}
function stopVoice(){if("speechSynthesis" in window)speechSynthesis.cancel()}
function speak(message,rate=1.2){if(!cfg.voice||!("speechSynthesis" in window))return;try{stopVoice();const u=new SpeechSynthesisUtterance(message);u.lang="fr-FR";u.rate=rate;const fr=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith("fr"));if(fr)u.voice=fr;speechSynthesis.speak(u)}catch{}}
function vibration(pattern){if(cfg.vibration&&navigator.vibrate)navigator.vibrate(pattern)}
async function keepAwake(){if(!("wakeLock" in navigator))return;try{if(wake&&!wake.released)return;wake=await navigator.wakeLock.request("screen")}catch{}}
function prepare(){readyAudio();started=true;keepAwake()}
function render(){const s=clock.snapshot(),n=Math.ceil(s.remaining/1000);$("digits").textContent=String(n).padStart(2,"0");$("play").dataset.level=s.phase==="paused"?"paused":BPGClock.level(s,cfg);document.body.dataset.timerPaused=String(s.phase==="paused");$("phase").textContent=s.phase==="expired"?"TEMPS ÉCOULÉ":s.phase==="paused"?"EN PAUSE":s.opening?"CASSE":"COUP";const fraction=Math.max(0,Math.min(1,s.remaining/s.initial));$("ring").style.strokeDashoffset=String(100*(1-fraction));const bar=$("timeFill");if(bar)bar.style.transform="scaleX("+fraction+")";$("opening").hidden=s.phase!=="ready";$("opening").textContent="Casse · Démarrer "+cfg.opening+" s";$("surface").setAttribute("aria-label",s.phase==="ready"?"Démarrer la casse":s.phase==="paused"?"Chronomètre suspendu":"Lancer le coup suivant : "+cfg.shot+" secondes");$("surface").disabled=s.phase==="paused";$("pause").textContent=s.phase==="paused"?"Reprendre":"Pause";$("pause").disabled=!["running","paused"].includes(s.phase);$("reset").disabled=s.phase==="ready";for(let i=0;i<2;i++){const e=$("ext"+i),left=cfg.max-s.used[i];e.disabled=s.phase!=="running"||s.opening||s.extended||left<=0||s.remaining<=0;e.dataset.used=String(left<=0);e.querySelector("strong").textContent="+"+cfg.extension+" s";e.querySelector("small").textContent="Joueur "+(i+1)+(left<=0?" · utilisée":cfg.max>1?" · "+left+" restante(s)":"")}}
function check(){const e=clock.tick();if(!e)return;if(e.kind==="warning"){status(e.n+" secondes");beep(680,.25);speak(e.n+" secondes");vibration(160)}else if(e.kind==="countdown"){speak(["","un","deux","trois","quatre","cinq"][e.n],1.3);if(e.n<=4){beep(950,.12);vibration(70)}}else if(e.kind==="foul"){status("Faute de temps");beep(340,.4);speak("Faute de temps");vibration([250,100,250])}}
function advance(){if(performance.now()-lastTap<220)return;lastTap=performance.now();prepare();check();if(clock.advance()){stopVoice();if(cfg.turnSound)beep(900,.1);status("");render()}}
$("surface").onclick=advance;$("opening").onclick=advance;
$("pause").onclick=()=>{prepare();check();if(clock.snapshot().phase==="running"){clock.pause();stopVoice()}else clock.start();render()};
$("reset").onclick=()=>{if(!confirm("Nouvelle manche ? Revenir à "+cfg.opening+" secondes et réinitialiser les extensions ?"))return;stopVoice();clock.reset();status("");render()};
for(let i=0;i<2;i++)$("ext"+i).onclick=()=>{prepare();check();if(clock.extend(i)){stopVoice();status("Extension accordée");beep(900);render()}};
const form=$("settingsForm"),dialog=$("settings");const keys=Object.keys(defaults);
function fill(){for(const k of keys){const el=form.elements.namedItem(k);if(el.type==="checkbox")el.checked=cfg[k];else el.value=cfg[k]}}
$("settingsOpen").onclick=()=>{if(clock.snapshot().phase==="running"){clock.pause();stopVoice();render()}fill();dialog.showModal()};
$("settingsClose").onclick=()=>dialog.close();
form.onsubmit=e=>{e.preventDefault();const raw={};for(const k of keys){const el=form.elements.namedItem(k);raw[k]=el.type==="checkbox"?el.checked:el.value}const next=normalize(raw);if(clock.snapshot().phase!=="ready"&&!confirm("Appliquer les réglages et commencer une nouvelle manche ?"))return;cfg=next;try{localStorage.setItem("bpg44-clock-settings-v4",JSON.stringify(cfg))}catch{}clock=BPGClock.createClock(()=>performance.now(),cfg);stopVoice();status("");render();dialog.close()};
$("defaultSettings").onclick=()=>{for(const k of keys){const el=form.elements.namedItem(k);if(el.type==="checkbox")el.checked=defaults[k];else el.value=defaults[k]}};
document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(started)keepAwake();check();render()}else if(clock.snapshot().phase==="running"){clock.pause();stopVoice();status("Pause automatique");render()}});
window.addEventListener("pagehide",()=>{if(clock.snapshot().phase==="running")clock.pause();stopVoice()});
setInterval(()=>{check();render()},75);
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("./sw.js").catch(()=>{});
render();
})();