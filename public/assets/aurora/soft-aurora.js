/* React Bits SoftAurora shader, Copyright (c) 2026 David Haz.
 * Integrated and adapted for BPG44. See soft-aurora-LICENSE.txt.
 * Source: https://github.com/DavidHDev/react-bits
 */
const MAX_PULSES = 4;

const VERTEX = `#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uFlow;
uniform float uHue;
uniform float uScale;
uniform float uBrightness;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform float uNoiseFreq;
uniform float uNoiseAmp;
uniform float uBandHeight;
uniform float uBandSpread;
uniform float uOctaveDecay;
uniform float uLayerOffset;
uniform vec2 uShift;
uniform vec4 uCursor;
uniform vec4 uPulses[${MAX_PULSES}];
uniform float uSpectrum;
uniform float uTilt;
uniform vec3 uIntro;
uniform float uLightMode;
uniform float uOpacity;
out vec4 fragColor;

#define TAU 6.28318

vec3 gradientHash(vec3 p) {
  p = vec3(
    dot(p, vec3(127.1, 311.7, 234.6)),
    dot(p, vec3(269.5, 183.3, 198.3)),
    dot(p, vec3(169.5, 283.3, 156.9))
  );
  vec3 h = fract(sin(p) * 43758.5453123);
  float phi = acos(2.0 * h.x - 1.0);
  float theta = TAU * h.y;
  return vec3(cos(theta) * sin(phi), sin(theta) * cos(phi), cos(phi));
}

float quinticSmooth(float t) {
  float t2 = t * t;
  float t3 = t * t2;
  return 6.0 * t3 * t2 - 15.0 * t2 * t2 + 10.0 * t3;
}

vec3 cosineGradient(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
  return a + b * cos(TAU * (c * t + d));
}

float perlin3D(float amplitude, float frequency, float px, float py, float pz) {
  float x = px * frequency;
  float y = py * frequency;

  float fx = floor(x);
  float fy = floor(y);
  float fz = floor(pz);
  float cx = ceil(x);
  float cy = ceil(y);
  float cz = ceil(pz);

  vec3 g000 = gradientHash(vec3(fx, fy, fz));
  vec3 g100 = gradientHash(vec3(cx, fy, fz));
  vec3 g010 = gradientHash(vec3(fx, cy, fz));
  vec3 g110 = gradientHash(vec3(cx, cy, fz));
  vec3 g001 = gradientHash(vec3(fx, fy, cz));
  vec3 g101 = gradientHash(vec3(cx, fy, cz));
  vec3 g011 = gradientHash(vec3(fx, cy, cz));
  vec3 g111 = gradientHash(vec3(cx, cy, cz));

  float d000 = dot(g000, vec3(x - fx, y - fy, pz - fz));
  float d100 = dot(g100, vec3(x - cx, y - fy, pz - fz));
  float d010 = dot(g010, vec3(x - fx, y - cy, pz - fz));
  float d110 = dot(g110, vec3(x - cx, y - cy, pz - fz));
  float d001 = dot(g001, vec3(x - fx, y - fy, pz - cz));
  float d101 = dot(g101, vec3(x - cx, y - fy, pz - cz));
  float d011 = dot(g011, vec3(x - fx, y - cy, pz - cz));
  float d111 = dot(g111, vec3(x - cx, y - cy, pz - cz));

  float sx = quinticSmooth(x - fx);
  float sy = quinticSmooth(y - fy);
  float sz = quinticSmooth(pz - fz);

  float lx00 = mix(d000, d100, sx);
  float lx10 = mix(d010, d110, sx);
  float lx01 = mix(d001, d101, sx);
  float lx11 = mix(d011, d111, sx);

  float ly0 = mix(lx00, lx10, sy);
  float ly1 = mix(lx01, lx11, sy);

  return amplitude * mix(ly0, ly1, sz);
}

float auroraGlow(float t, vec2 uv, float bend) {
  float noiseVal = 0.0;
  float freq = uNoiseFreq;
  float amp = uNoiseAmp;
  vec2 samplePos = uv * uScale;

  for (float i = 0.0; i < 3.0; i += 1.0) {
    noiseVal += perlin3D(amp, freq, samplePos.x, samplePos.y, t);
    amp *= uOctaveDecay;
    freq *= 2.0;
  }

  float yBand = uv.y * 10.0 - (uBandHeight + bend) * 10.0;
  return 0.3 * max(exp(uBandSpread * (1.0 - 1.1 * uIntro.y * abs(noiseVal * uIntro.z + yBand))), 0.0);
}

vec2 turn(vec2 p, vec2 center) {
  float c = cos(uTilt);
  float s = sin(uTilt);
  vec2 d = p - center;
  return center + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution.xy;
  vec2 center = vec2(0.5 * uResolution.x / uResolution.y, 0.5);
  vec2 screen = turn(gl_FragCoord.xy / uResolution.y, center);
  vec2 cursor = turn(uCursor.xy, center);
  vec2 field = screen + uShift;
  float t = 0.4 * uFlow;

  float reach = exp(-pow((screen.x - cursor.x) / 0.32, 2.0)) * uCursor.z;
  float gap = cursor.y + uShift.y - uBandHeight;
  float near = exp(-gap * gap / 0.16);
  float bend = reach * gap * near * 0.55;

  float pulse = 0.0;
  for (int i = 0; i < ${MAX_PULSES}; i++) {
    vec4 wave = uPulses[i];
    if (wave.z <= 0.0) continue;
    float x = (abs(screen.x - turn(wave.xy, center).x) - wave.w * 0.55) / (0.1 + wave.w * 0.06);
    pulse += wave.z * exp(-x * x);
  }
  float boost = (1.0 + reach * near * 0.25 + pulse * 0.65) * uIntro.x;

  float glow1 = auroraGlow(t, field, bend) * boost;
  float glow2 = auroraGlow(t + uLayerOffset, field, bend) * boost;
  vec3 gradient1 = mix(vec3(1.0), cosineGradient(uv.x + uHue * 0.2, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.3, 0.20, 0.20)), uSpectrum);
  vec3 gradient2 = mix(vec3(1.0), cosineGradient(uv.x + uHue * 0.1, vec3(0.5), vec3(0.5), vec3(2.0, 1.0, 0.0), vec3(0.5, 0.20, 0.25)), uSpectrum);

  vec3 col = 0.99 * glow1 * gradient1 * uColor1;
  col += 0.99 * glow2 * gradient2 * uColor2;
  col *= uBrightness;

  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  if (uLightMode > 0.5) {
    float energy = max(col.r, max(col.g, col.b));
    vec3 hue = clamp(col / max(energy, 1e-4), 0.0, 1.0);
    vec3 average = (glow1 * uColor1 + glow2 * uColor2) / max(glow1 + glow2, 1e-4);
    float top = max(average.r, max(average.g, average.b));
    float spread = top - min(average.r, min(average.g, average.b));
    float core = smoothstep(0.55, 1.6, energy);
    float depth = 1.25 + 0.45 * core;
    vec3 tint = mix(average * 0.82, pow(average / max(top, 1e-4), vec3(depth + 0.6)), smoothstep(0.04, 0.2, spread));
    float vivid = smoothstep(0.12, 0.55, 1.0 - min(hue.r, min(hue.g, hue.b))) * smoothstep(0.04, 0.2, spread);
    vec3 ink = mix(tint, pow(hue, vec3(depth)), vivid) * mix(0.93, 0.8, core);
    float density = 0.88 * (1.0 - exp(-1.9 * pow(energy, 1.7)));
    density = clamp(density * uOpacity + grain, 0.0, 1.0);
    fragColor = vec4(ink * density, density);
  } else {
    float alpha = clamp(length(col), 0.0, 1.0);
    vec3 color = clamp(col, 0.0, 1.0);
    fragColor = vec4(clamp(color * alpha + grain, 0.0, alpha) * uOpacity, alpha * uOpacity);
  }
}`;


(()=>{
'use strict';
const body=document.body;if(!body||document.getElementById('bpg-aurora'))return;
const layer=document.createElement('div');layer.id='bpg-aurora';layer.setAttribute('aria-hidden','true');
const canvas=document.createElement('canvas');canvas.hidden=true;layer.append(canvas);body.prepend(layer);body.classList.add('has-aurora');
const path=location.pathname;
const profile=body.classList.contains('bpg-experience')?{strength:.86,scene:true}:body.classList.contains('shop-page')?{strength:.85,scene:true}:/\/(?:ecole|academie|partenaires)(?:\/|$)/.test(path)?{strength:.47,scene:false}:/\/galerie(?:\/|$)/.test(path)?{strength:.36,scene:false}:{strength:.30,scene:false};
body.style.setProperty('--aurora-strength',String(profile.strength));
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:760px)');
let saved=false;try{saved=localStorage.getItem('bpg44-aurora-paused')==='1';}catch{}
const button=document.createElement('button');button.type='button';button.className='aurora-toggle';button.hidden=true;body.append(button);
let gl=null,program=null,vao=null,u={},raf=0,last=0,flow=0.8,paused=saved,failed=false,ready=false,px=.5,py=.5,mx=.5,my=.5,inside=false;
function syncButton(){button.textContent=paused?'Animer le fond':'Mettre le fond en pause';button.setAttribute('aria-pressed',String(paused));}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
function staticOnly(){return reduced.matches||mobile.matches||failed;}
function shouldAnimate(){return ready&&!paused&&!document.hidden&&!staticOnly();}
function schedule(){if(!raf&&shouldAnimate())raf=requestAnimationFrame(frame);}
function compile(type,source){const s=gl.createShader(type);if(!s)throw Error('Shader allocation');gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(log||'Shader compilation');}return s;}
function initialize(){
 if(ready||staticOnly())return;
 try{
  gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:false});
  if(!gl)throw Error('WebGL2 unavailable');
  const vs=compile(gl.VERTEX_SHADER,VERTEX),fs=compile(gl.FRAGMENT_SHADER,FRAGMENT);
  program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.useProgram(program);
  const count=gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<count;i++){const info=gl.getActiveUniform(program,i);if(info)u[info.name.replace(/\[0\]$/,'')]=gl.getUniformLocation(program,info.name);}
  ready=true;resize();draw();canvas.hidden=false;button.hidden=false;syncButton();schedule();
 }catch(e){failed=true;ready=false;canvas.hidden=true;button.hidden=true;console.warn('BPG44 aurora fallback:',e);}
}
function resize(){if(!ready)return;const w=Math.max(1,layer.clientWidth),h=Math.max(1,layer.clientHeight);const ratio=Math.min(profile.scene?.38:.50,960/w,600/h);canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));}
const pulses=new Float32Array(16);
function draw(){
 if(!ready||gl.isContextLost())return;
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.bindVertexArray(vao);
 gl.uniform2f(u.uResolution,canvas.width,canvas.height);gl.uniform1f(u.uFlow,flow);gl.uniform1f(u.uHue,flow*.2);
 gl.uniform1f(u.uScale,1.5);gl.uniform1f(u.uBrightness,.72);gl.uniform3f(u.uColor1,.84,.94,.96);gl.uniform3f(u.uColor2,.157,.725,.875);
 gl.uniform1f(u.uNoiseFreq,2.5);gl.uniform1f(u.uNoiseAmp,1);gl.uniform1f(u.uBandHeight,.47);gl.uniform1f(u.uBandSpread,1.15);gl.uniform1f(u.uOctaveDecay,.1);gl.uniform1f(u.uLayerOffset,1.4);
 gl.uniform2f(u.uShift,(mx-.5)*.15,(my-.5)*.15);gl.uniform4f(u.uCursor,mx*canvas.width/canvas.height,my,inside?.35:0,0);gl.uniform4fv(u.uPulses,pulses);
 gl.uniform1f(u.uSpectrum,.22);gl.uniform1f(u.uTilt,-.12);gl.uniform3f(u.uIntro,1,1,1);gl.uniform1f(u.uLightMode,0);gl.uniform1f(u.uOpacity,profile.strength);
 gl.drawArrays(gl.TRIANGLES,0,3);
}
function frame(now){raf=0;if(!shouldAnimate()){last=0;return;}const interval=profile.scene?1000/20:1000/24;
 if(!last||now-last>=interval-1){const dt=last?Math.min(.10,(now-last)/1000):0;last=now;flow+=dt*.35;const f=1-Math.exp(-dt*4);mx+=((inside?px:.5)-mx)*f;my+=((inside?py:.5)-my)*f;draw();}
 schedule();
}
function refresh(){stop();if(staticOnly()){canvas.hidden=true;button.hidden=true;return;}initialize();if(ready){canvas.hidden=false;button.hidden=false;syncButton();if(!document.hidden){resize();draw();schedule();}}}
button.addEventListener('click',()=>{paused=!paused;try{localStorage.setItem('bpg44-aurora-paused',paused?'1':'0');}catch{}syncButton();if(paused)stop();else schedule();});
window.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||paused||staticOnly())return;px=e.clientX/Math.max(1,innerWidth);py=1-e.clientY/Math.max(1,innerHeight);inside=true;},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{inside=false;});
window.addEventListener('resize',()=>{if(ready&&!staticOnly()){resize();draw();}},{passive:true});
for(const q of [reduced,mobile]){if(q.addEventListener)q.addEventListener('change',refresh);else q.addListener(refresh);}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else schedule();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();ready=false;canvas.hidden=true;button.hidden=true;});
canvas.addEventListener('webglcontextrestored',()=>{program=null;vao=null;u={};failed=false;refresh();});
window.addEventListener('pagehide',stop);window.addEventListener('pageshow',refresh);
syncButton();refresh();
})();
