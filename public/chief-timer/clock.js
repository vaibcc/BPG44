(function(root){
"use strict";
function createClock(now,notify){
let remaining=45000, deadline=0, phase="ready", player=0, used=[false,false], afterBreak=false, warned=false, frame=1, initial=45000;
const emit=()=>notify?.(snapshot());
function snapshot(){return {remaining:phase==="running"?Math.max(0,deadline-now()):remaining,phase,player,used:[...used],afterBreak,warned,frame,initial}}
function tick(){if(phase!=="running")return null;const t=now();remaining=Math.max(0,deadline-t);
if(!warned&&remaining<=20000){warned=true;if(remaining<20000){remaining=20000;deadline=t+20000}emit();return "warning"}
if(remaining===0){phase="expired";emit();return "foul"}return null}
function shot(seconds,p,run=false){player=p;remaining=seconds*1000;initial=remaining;afterBreak=seconds===90;warned=false;phase=run?"running":"ready";deadline=run?now()+remaining:0;emit()}
function start(){if(phase!=="ready"&&phase!=="paused")return false;deadline=now()+remaining;phase="running";emit();return true}
function pause(){if(phase!=="running")return false;remaining=Math.max(0,deadline-now());phase="paused";emit();return true}
function extend(){if(!["running","paused"].includes(phase)||afterBreak||used[player]||snapshot().remaining<=0)return false;remaining=snapshot().remaining+45000;initial+=45000;used[player]=true;warned=false;if(phase==="running")deadline=now()+remaining;emit();return true}
function newFrame(p){frame++;used=[false,false];shot(90,p,false)}
return {snapshot,tick,start,pause,extend,shot,newFrame};
}
root.BPGClock={createClock};
})(typeof globalThis!=="undefined"?globalThis:window);