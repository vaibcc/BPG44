(function(root){"use strict";function createClock(now,cfg){
 let remaining=cfg.opening*1000,initial=remaining,deadline=0,phase="ready",opening=true,used=[0,0],extended=false,warned=false,lastSecond=null;
 const snapshot=()=>({remaining:phase==="running"?Math.max(0,deadline-now()):remaining,initial,phase,opening,used:[...used],extended});
 function start(){if(!["ready","paused"].includes(phase))return false;deadline=now()+remaining;phase="running";return true}
 function pause(){if(phase!=="running")return false;remaining=Math.max(0,deadline-now());phase="paused";return true}
 function advance(){if(phase==="ready")return start();if(phase==="paused")return false;remaining=cfg.shot*1000;initial=remaining;deadline=now()+remaining;phase="running";opening=false;extended=false;warned=false;lastSecond=null;return true}
 function extend(p){if(![0,1].includes(p)||phase!=="running"||opening||extended||used[p]>=cfg.max||snapshot().remaining<=0)return false;remaining=snapshot().remaining+cfg.extension*1000;initial+=cfg.extension*1000;deadline=now()+remaining;used[p]++;extended=true;warned=remaining<=cfg.warning*1000;lastSecond=null;return true}
 function tick(){if(phase!=="running")return null;const t=now();remaining=Math.max(0,deadline-t);const threshold=cfg.warning*1000;if(!warned&&remaining<=threshold){warned=true;if(remaining<threshold){remaining=threshold;deadline=t+threshold}return {kind:"warning",n:cfg.warning}}if(remaining===0){phase="expired";return {kind:"foul"}}const n=Math.ceil(remaining/1000);if(n<=5&&n>=1&&n!==lastSecond){lastSecond=n;return {kind:"countdown",n}}return null}
 function reset(){remaining=cfg.opening*1000;initial=remaining;deadline=0;phase="ready";opening=true;used=[0,0];extended=false;warned=false;lastSecond=null}
 return {snapshot,start,pause,advance,extend,tick,reset}
}
function level(s,cfg){const n=Math.ceil(s.remaining/1000);return s.phase==="expired"?"expired":s.phase==="running"&&n<=4&&n>0?"flash":n<=cfg.urgent?"urgent":n<=cfg.warning?"warning":"normal"}
root.BPGClock={createClock,level};})(globalThis);
