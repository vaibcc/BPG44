(()=>{"use strict";
const $=id=>document.getElementById(id);
let clock=BPGClock.createClock(()=>performance.now(),render), audio, wake, sound=true, lastAnnouncement="", started=false;
function status(s){$("announcement").textContent=s}
function audioReady(){try{const A=window.AudioContext||window.webkitAudioContext;if(A){audio??=new A();if(audio.state==="suspended")audio.resume().catch(()=>{})}}catch{}}
function beep(freq=680,duration=.22){if(!sound||!audio||audio.state!=="running")return;const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.15,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}
function announce(message,frequency){lastAnnouncement=message;status(message);if(!sound)return;beep(frequency,.35);if("speechSynthesis" in window){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(message);u.lang="fr-FR";u.rate=1;speechSynthesis.speak(u)}catch{}}if(navigator.vibrate)navigator.vibrate(message==="Faute de temps"?[250,100,250]:150)}
function render(s=clock.snapshot()){const n=Math.ceil(s.remaining/1000);$("digits").textContent=String(n).padStart(2,"0");$("clock").dataset.level=s.phase==="expired"?"expired":n<=20?"warning":"normal";$("phase").textContent=s.phase==="expired"?"TEMPS ÉCOULÉ":s.phase==="running"?(s.afterBreak?"APRÈS LA CASSE":"EN COURS"):s.phase==="paused"?"EN PAUSE":"PRÊT";$("progress").style.width=Math.min(100,s.remaining/s.initial*100)+"%";$("frame").textContent="Manche "+s.frame;$("start").textContent=s.phase==="running"?"Pause":s.phase==="paused"?"Reprendre":"Démarrer";$("start").disabled=s.phase==="expired";$("ext").disabled=s.afterBreak||s.used[s.player]||!["running","paused"].includes(s.phase)||s.remaining<=0;
for(let i=0;i<2;i++){const e=$("player"+i);e.setAttribute("aria-pressed",String(s.player===i));e.classList.toggle("active",s.player===i);$("ext"+i).textContent=s.used[i]?"Extension utilisée":"Extension disponible"}}
async function keepAwake(){if(!("wakeLock" in navigator)){$("awake").textContent="Veille : à désactiver manuellement";return}try{if(wake&&!wake.released)return;wake=await navigator.wakeLock.request("screen");$("awake").textContent="Écran maintenu allumé";wake.addEventListener("release",()=>{$("awake").textContent="Maintien écran interrompu"})}catch{$("awake").textContent="Veille : à désactiver manuellement"}}
function prepare(){audioReady();started=true;keepAwake()}
function check(){const event=clock.tick();if(event==="warning")announce("20 secondes",680);if(event==="foul")announce("Faute de temps",340)}
function shot(seconds,player,run=true){prepare();check();clock.shot(seconds,player,run);status(seconds===90?"Premier coup après la casse":"Nouveau coup");lastAnnouncement=""}
$("start").onclick=()=>{prepare();check();const s=clock.snapshot();if(s.phase==="running"){clock.pause();status("Chronomètre suspendu")}else if(clock.start()){status("Chronomètre en cours")}};
$("same").onclick=()=>shot(45,clock.snapshot().player);
$("change").onclick=()=>shot(45,1-clock.snapshot().player);
$("break").onclick=()=>{if(clock.snapshot().phase==="running"&&!confirm("Remplacer le chronométrage en cours par les 90 secondes après la casse ?"))return;shot(90,clock.snapshot().player)};
$("ext").onclick=()=>{prepare();check();if(clock.extend()){status("Extension accordée : +45 secondes");beep(900)}};
for(let i=0;i<2;i++)$("player"+i).onclick=()=>{const s=clock.snapshot();if(s.player===i)return;if(s.phase==="running"||s.phase==="paused"){if(!confirm("Changer de joueur et lancer un nouveau coup ?"))return;shot(45,i)}else if(s.phase==="ready"){clock.shot(s.afterBreak?90:45,i,false);status("Joueur "+(i+1)+" sélectionné")}else shot(45,i)};
$("newframe").onclick=()=>{if(!confirm("Nouvelle manche ? Les deux extensions seront réinitialisées."))return;prepare();clock.newFrame(1-clock.snapshot().player);status("Nouvelle manche : choisir le joueur puis démarrer après la casse")};
$("sound").onclick=()=>{sound=!sound;$("sound").setAttribute("aria-pressed",String(sound));$("sound").textContent=sound?"Son activé":"Son coupé";if(sound){audioReady();beep()}else if("speechSynthesis" in window)speechSynthesis.cancel()};
$("test").onclick=()=>{audioReady();if(!sound){status("Activez le son pour le tester");return}announce("20 secondes",680)};
$("full").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else status("Sur iPhone : ajouter la page à l’écran d’accueil pour un affichage autonome.")}catch{status("Plein écran non disponible sur cet appareil.")}};
document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(started)keepAwake();check();render()}else if(clock.snapshot().phase==="running"){clock.pause();status("Pause automatique : écran masqué. Reprendre manuellement.")}});
window.addEventListener("pagehide",()=>{if(clock.snapshot().phase==="running")clock.pause()});
setInterval(()=>{check();render()},80);
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("./sw.js").then(()=>navigator.serviceWorker.ready).then(()=>{$("offline").textContent="Application mise en cache pour un usage hors ligne."}).catch(()=>{$("offline").textContent="Mode hors ligne indisponible sur ce navigateur."});
render();
})();