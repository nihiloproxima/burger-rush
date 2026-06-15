// ===================================================================
//  SOUND (WebAudio, no assets)
// ===================================================================
let actx: any = null, muted = false;
let master: any = null;       // master gain (headroom) -> limiter -> destination
let limiter: any = null;      // safety compressor/limiter

export function ac(): any {
  if(!actx){
    try{
      actx = new ((window as any).AudioContext||(window as any).webkitAudioContext)();
    }catch(e){ actx = null; }
  }
  // Lazily build the master chain once we have a real context.
  if(actx && !master){
    try{
      master = actx.createGain();
      master.gain.value = 0.55;               // headroom so stacked sounds don't clip
      limiter = actx.createDynamicsCompressor();
      // Act as a brick-wall-ish limiter to catch any residual peaks.
      limiter.threshold.value = -6;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.18;
      master.connect(limiter).connect(actx.destination);
    }catch(e){ master = null; limiter = null; }
  }
  return actx;
}

// Get the node every voice should connect into (master if available, else destination).
function out(c: any){ return master || c.destination; }

export function beep(freq: number, dur: number, type?: string, vol?: number, slideTo?: number){
  if(muted)return; const c=ac(); if(!c)return;
  const o=c.createOscillator(), g=c.createGain(), t=c.currentTime;
  const peak = vol||0.06;
  const atk = Math.min(0.008, dur*0.3);          // a few ms attack
  const rel = Math.min(0.03, dur*0.4);           // short release
  const sustainEnd = Math.max(t+atk, t+dur-rel); // ensure ordering
  o.type=type||'sine'; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.linearRampToValueAtTime(slideTo,t+dur);
  // Start at ~0, ramp up, hold, ramp back to ~0 before stop (kills clicks).
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(peak,t+atk);
  g.gain.setValueAtTime(peak,sustainEnd);
  g.gain.linearRampToValueAtTime(0.0001,t+dur);
  o.connect(g).connect(out(c)); o.start(t); o.stop(t+dur+0.03);
}
export const sfx={
  cook:()=>beep(170,0.1,'sawtooth',0.04,110),
  serve:()=>{beep(700,0.09,'square',0.045,900);setTimeout(()=>beep(1050,0.09,'square',0.04),85);},
  coin:()=>beep(1250,0.11,'triangle',0.045,1650),
  combo:(n: number)=>beep(500+n*80,0.12,'square',0.045,800+n*80),
  err:()=>beep(150,0.16,'sawtooth',0.045,80),
  burn:()=>beep(85,0.22,'sawtooth',0.05,55),
  pop:()=>beep(420,0.07,'triangle',0.04,560),
  // Customer impatience grumble. urgent=true => lower/longer/angrier (mood 3),
  // otherwise a softer "tut" for crossing into worried (mood 2).
  impatient:(urgent?: boolean)=>{
    if(muted)return; const c=ac(); if(!c)return; const t=c.currentTime;
    const base = urgent?150:230;
    const peak = urgent?0.05:0.035;
    const dur  = urgent?0.22:0.15;
    // a wobbly "mmh" grumble: a low sawtooth that dips, plus a tiny click of breath
    const o=c.createOscillator(), g=c.createGain();
    o.type='sawtooth'; o.frequency.setValueAtTime(base,t);
    o.frequency.linearRampToValueAtTime(base*0.7,t+dur);
    // amplitude wobble via two short bumps to sound like a disgruntled mutter
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(peak,t+0.02);
    g.gain.linearRampToValueAtTime(peak*0.5,t+dur*0.5);
    g.gain.linearRampToValueAtTime(peak*0.85,t+dur*0.7);
    g.gain.linearRampToValueAtTime(0.0001,t+dur);
    // gentle lowpass so it's muffled/annoyed, not harsh
    const lp=c.createBiquadFilter(); lp.type='lowpass';
    lp.frequency.value = urgent?700:1100;
    o.connect(lp).connect(g).connect(out(c)); o.start(t); o.stop(t+dur+0.03);
    if(urgent){ // second lower mutter for an angrier feel
      const o2=c.createOscillator(), g2=c.createGain();
      o2.type='sawtooth'; o2.frequency.setValueAtTime(base*0.62,t+0.1);
      o2.frequency.linearRampToValueAtTime(base*0.5,t+0.1+dur);
      g2.gain.setValueAtTime(0.0001,t+0.1);
      g2.gain.linearRampToValueAtTime(peak*0.7,t+0.13);
      g2.gain.linearRampToValueAtTime(0.0001,t+0.1+dur);
      const lp2=c.createBiquadFilter(); lp2.type='lowpass'; lp2.frequency.value=600;
      o2.connect(lp2).connect(g2).connect(out(c)); o2.start(t+0.1); o2.stop(t+0.1+dur+0.03);
    }
  }
};
// --- ambiance lo-fi (nappe d'accords douce, togglable) ---
let musicTimer: ReturnType<typeof setInterval> | null = null, musicStep = 0;
let musicVoices: any[] = [];   // track live oscillators so stopMusic() kills them all
let grooveTimer: ReturnType<typeof setInterval> | null = null;   // percussion scheduler
let musicDynamic = false;      // true => energetic "service" groove, false => calm menu pad

// Lazily-built shared noise buffer (for percussion hats + sizzles). null under Node.
let noiseBuf: any = null;
function noiseBuffer(c: any){
  if(noiseBuf) return noiseBuf;
  try{
    const len = Math.floor(c.sampleRate * 1.0);   // 1s of white noise, looped
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i] = Math.random()*2-1;
    noiseBuf = buf;
  }catch(e){ noiseBuf = null; }
  return noiseBuf;
}

// A short, recognizable loop kept for backward compat / callers.
export const CHORDS=[[220,277.18,329.63],[174.61,220,261.63],[196,246.94,293.66],[261.63,329.63,392]];

// Longer, multi-section progressions we rotate through so it doesn't feel like a 4-bar loop.
// Each chord: [root, third, fifth] (Hz). Two distinct 8-chord sections.
const PROGRESSIONS: number[][][] = [
  // Section A — gentle Am / F / C / G feel
  [
    [220.00,261.63,329.63], // Am
    [174.61,220.00,261.63], // F
    [261.63,329.63,392.00], // C
    [196.00,246.94,293.66], // G
    [220.00,277.18,329.63], // A
    [233.08,293.66,349.23], // Bb-ish
    [196.00,246.94,293.66], // G
    [174.61,220.00,261.63], // F
  ],
  // Section B — a touch brighter, Dm / G / C / Em
  [
    [293.66,349.23,440.00], // Dm
    [196.00,246.94,293.66], // G
    [261.63,329.63,392.00], // C
    [329.63,392.00,493.88], // Em
    [220.00,261.63,329.63], // Am
    [293.66,349.23,440.00], // Dm
    [196.00,246.94,293.66], // G
    [261.63,329.63,392.00], // C
  ],
];

function musicConnect(c: any){
  // Music sits clearly under SFX via its own low sub-gain on the master.
  const sub = c.createGain();
  sub.gain.value = 1.0;
  sub.connect(out(c));
  return sub;
}

// Play one chord + soft bass + sparse melody. `dur` = bar length (s).
export function playChord(freqs: number[], dur?: number){
  const c=ac(); if(!c)return; const t=c.currentTime;
  const bar = dur || 3.4;
  const atk = Math.min(0.7, bar*0.22);
  const rel = bar*0.55;
  const bus = musicConnect(c);

  // Pad voices (the chord itself) — low per-voice gain so the triad doesn't clip.
  freqs.forEach((f)=>{
    const o=c.createOscillator(), g=c.createGain();
    o.type='sine'; o.frequency.value=f;
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(0.024,t+atk);
    g.gain.setValueAtTime(0.024,t+bar-rel);
    g.gain.linearRampToValueAtTime(0.0001,t+bar);
    o.connect(g).connect(bus); o.start(t); o.stop(t+bar+0.05);
    musicVoices.push(o);
  });

  // Bass. Calm = one soft sustained note. Dynamic = a bouncier, syncopated
  // groove bassline (root / root / fifth / octave pattern) that drives the beat.
  if(freqs.length){
    const root = freqs[0]/2;
    if(musicDynamic){
      // 4 short bouncy bass hits across the bar, octave below the root.
      const fifth = root*1.5, oct = root*2;
      const pat = [root, root, fifth, oct];
      const beat = bar/4;
      for(let i=0;i<pat.length;i++){
        const start = t + i*beat;
        const nd = beat*0.55;
        const bo=c.createOscillator(), bg=c.createGain();
        bo.type='triangle'; bo.frequency.value=pat[i];
        const ba=Math.min(0.012, nd*0.2);
        bg.gain.setValueAtTime(0.0001,start);
        bg.gain.linearRampToValueAtTime(0.05,start+ba);
        bg.gain.setValueAtTime(0.05,start+nd-ba);
        bg.gain.linearRampToValueAtTime(0.0001,start+nd);
        bo.connect(bg).connect(bus); bo.start(start); bo.stop(start+nd+0.04);
        musicVoices.push(bo);
      }
    } else {
      const bo=c.createOscillator(), bg=c.createGain();
      bo.type='triangle'; bo.frequency.value=root;
      bg.gain.setValueAtTime(0.0001,t);
      bg.gain.linearRampToValueAtTime(0.03,t+atk);
      bg.gain.setValueAtTime(0.03,t+bar-rel);
      bg.gain.linearRampToValueAtTime(0.0001,t+bar);
      bo.connect(bg).connect(bus); bo.start(t); bo.stop(t+bar+0.05);
      musicVoices.push(bo);
    }
  }

  // Sparse gentle melody/arpeggio: ~70% of bars play 1-2 notes from the chord,
  // an octave up, lightly staggered. Varies per bar via Math.random (app code).
  if(freqs.length && Math.random() < 0.7){
    const notes = Math.random() < 0.4 ? 2 : 1;
    for(let i=0;i<notes;i++){
      const f = freqs[Math.floor(Math.random()*freqs.length)] * 2;
      const start = t + bar*(0.1 + 0.35*i + Math.random()*0.15);
      const nd = bar*0.28;
      const mo=c.createOscillator(), mg=c.createGain();
      mo.type='triangle'; mo.frequency.value=f;
      const na = Math.min(0.04, nd*0.25);
      mg.gain.setValueAtTime(0.0001,start);
      mg.gain.linearRampToValueAtTime(0.018,start+na);
      mg.gain.setValueAtTime(0.018,start+nd-na);
      mg.gain.linearRampToValueAtTime(0.0001,start+nd);
      mo.connect(mg).connect(bus); mo.start(start); mo.stop(start+nd+0.05);
      musicVoices.push(mo);
    }
  }
}

const BAR = 3.2;          // calm: seconds per chord (tempo kept like original 3200ms)
const BAR_DYNAMIC = 2.4;  // service: a touch faster/more danceable

// One soft kick drum: short low sine pitch-drop. Routed under sfx via the bus.
function kick(c: any, bus: any, at: number, vol: number){
  const o=c.createOscillator(), g=c.createGain();
  o.type='sine'; o.frequency.setValueAtTime(120,at);
  o.frequency.exponentialRampToValueAtTime(45,at+0.12);
  g.gain.setValueAtTime(0.0001,at);
  g.gain.linearRampToValueAtTime(vol,at+0.006);
  g.gain.exponentialRampToValueAtTime(0.0001,at+0.16);
  o.connect(g).connect(bus); o.start(at); o.stop(at+0.2);
  musicVoices.push(o);
}
// A hat/tick: very short high-passed noise burst.
function hat(c: any, bus: any, at: number, vol: number){
  const nb=noiseBuffer(c); if(!nb)return;
  const src=c.createBufferSource(); src.buffer=nb; src.loop=true;
  const hp=c.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=7000;
  const g=c.createGain();
  g.gain.setValueAtTime(0.0001,at);
  g.gain.linearRampToValueAtTime(vol,at+0.003);
  g.gain.exponentialRampToValueAtTime(0.0001,at+0.05);
  src.connect(hp).connect(g).connect(bus); src.start(at); src.stop(at+0.07);
  musicVoices.push(src);
}
// Schedule one bar of percussion: kicks on the beat, hats on the offbeats.
function playGroove(bar: number){
  const c=ac(); if(!c)return; const t=c.currentTime;
  const bus=musicConnect(c);
  const beat=bar/4;
  for(let i=0;i<4;i++){
    const at=t+i*beat;
    kick(c, bus, at, i===0?0.07:0.05);          // slightly accented downbeat
    hat(c, bus, at+beat*0.5, i%2?0.018:0.024);  // offbeat hats
  }
}

export function startMusic(){
  if(musicTimer)return;
  const bar = musicDynamic ? BAR_DYNAMIC : BAR;
  // Pick a starting section at random for variety across sessions.
  let prog = Math.floor(Math.random()*PROGRESSIONS.length);
  const step=()=>{
    const section = PROGRESSIONS[prog];
    const chord = section[musicStep % section.length];
    playChord(chord, bar);
    musicStep++;
    // At the end of a section, rotate to (usually) a different section.
    if(musicStep % section.length === 0){
      prog = (prog + 1 + Math.floor(Math.random()*(PROGRESSIONS.length-1||1))) % PROGRESSIONS.length;
    }
  };
  step();
  musicTimer=setInterval(step, bar*1000);
  // Percussion groove only in the energetic/service version.
  if(musicDynamic){
    playGroove(bar);
    grooveTimer=setInterval(()=>playGroove(bar), bar*1000);
  }
}
export function stopMusic(){
  if(musicTimer){ clearInterval(musicTimer); musicTimer=null; }
  if(grooveTimer){ clearInterval(grooveTimer); grooveTimer=null; }
  // Stop every lingering music oscillator/percussion source cleanly.
  for(const v of musicVoices){ try{ v.stop(); }catch(e){} try{ v.disconnect(); }catch(e){} }
  musicVoices = [];
}

// Restart music in a given energy mode. dynamic=true => service groove,
// false => calm menu pad. Respects mute & the G.music toggle (caller decides
// whether to call startMusic). Safe to call when no audio context exists.
export function setMusicDynamic(dynamic: boolean){
  if(musicDynamic===dynamic) return;
  musicDynamic = dynamic;
  if(musicTimer){ stopMusic(); startMusic(); }   // live-swap the running music
}
// Convenience helpers wiring service vs menu energy.
export function startServiceMusic(){ musicDynamic = true; startMusic(); }
export function startMenuMusic(){ musicDynamic = false; startMusic(); }

// ===================================================================
//  SIZZLE — continuous looping filtered noise, distinct for steak vs fries
// ===================================================================
// Each sizzle is a persistent graph: noise source -> bandpass(+highpass) -> gain -> master.
// Idempotent on/off via setSteakSizzle/setFriesSizzle: a short fade in/out is used
// when the state changes so the loop can call them every frame with no clicks/restarts.
type Sizzle = { on: boolean; src: any; gain: any; lfo?: any; popTimer?: ReturnType<typeof setInterval>|null };
const steakSz: Sizzle = { on:false, src:null, gain:null, lfo:null, popTimer:null };
const friesSz: Sizzle = { on:false, src:null, gain:null, lfo:null, popTimer:null };

const STEAK_VOL = 0.05, FRIES_VOL = 0.045, SZ_FADE = 0.12;

function buildSteak(c: any){
  const nb=noiseBuffer(c); if(!nb)return false;
  const src=c.createBufferSource(); src.buffer=nb; src.loop=true;
  // lower, meatier band
  const bp=c.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=750; bp.Q.value=0.8;
  const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2200;
  const g=c.createGain(); g.gain.value=0.0001;
  src.connect(bp).connect(lp).connect(g).connect(out(c));
  // slow amplitude wobble (gentle crackle envelope) via an LFO on the gain
  const lfo=c.createOscillator(), lfoG=c.createGain();
  lfo.type='sine'; lfo.frequency.value=3.5; lfoG.gain.value=0.012;
  lfo.connect(lfoG).connect(g.gain);
  src.start(); lfo.start();
  steakSz.src=src; steakSz.gain=g; steakSz.lfo=lfo;
  return true;
}
function buildFries(c: any){
  const nb=noiseBuffer(c); if(!nb)return false;
  const src=c.createBufferSource(); src.buffer=nb; src.loop=true;
  // higher, finer fizz/hiss
  const hp=c.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=3500;
  const bp=c.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=6000; bp.Q.value=0.6;
  const g=c.createGain(); g.gain.value=0.0001;
  src.connect(hp).connect(bp).connect(g).connect(out(c));
  // faster shimmer wobble
  const lfo=c.createOscillator(), lfoG=c.createGain();
  lfo.type='sine'; lfo.frequency.value=9; lfoG.gain.value=0.008;
  lfo.connect(lfoG).connect(g.gain);
  src.start(); lfo.start();
  friesSz.src=src; friesSz.gain=g; friesSz.lfo=lfo;
  return true;
}
function fadeTo(g: any, c: any, target: number){
  try{
    const t=c.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(Math.max(0.0001,g.gain.value), t);
    g.gain.linearRampToValueAtTime(Math.max(0.0001,target), t+SZ_FADE);
  }catch(e){}
}
function killSizzle(s: Sizzle){
  if(s.popTimer){ clearInterval(s.popTimer); s.popTimer=null; }
  try{ s.src&&s.src.stop(); }catch(e){}
  try{ s.src&&s.src.disconnect(); }catch(e){}
  try{ s.lfo&&s.lfo.stop(); }catch(e){}
  try{ s.lfo&&s.lfo.disconnect(); }catch(e){}
  s.src=null; s.gain=null; s.lfo=null; s.on=false;
}

export function setSteakSizzle(on: boolean){
  if(muted) on=false;
  if(on===steakSz.on) return;     // idempotent: only act on change
  if(on){
    const c=ac(); if(!c)return;
    if(!steakSz.src && !buildSteak(c)) return;
    steakSz.on=true;
    fadeTo(steakSz.gain, c, STEAK_VOL);
    // occasional pops: brief bursts of extra gain
    steakSz.popTimer=setInterval(()=>{
      if(!steakSz.on||!steakSz.gain) return; const cc=ac(); if(!cc)return;
      const t=cc.currentTime;
      try{
        steakSz.gain.gain.cancelScheduledValues(t);
        steakSz.gain.gain.setValueAtTime(STEAK_VOL,t);
        steakSz.gain.gain.linearRampToValueAtTime(STEAK_VOL*1.8,t+0.03);
        steakSz.gain.gain.linearRampToValueAtTime(STEAK_VOL,t+0.12);
      }catch(e){}
    }, 700);
  } else {
    const c=ac();
    if(c && steakSz.gain){ fadeTo(steakSz.gain, c, 0.0001); }
    if(steakSz.popTimer){ clearInterval(steakSz.popTimer); steakSz.popTimer=null; }
    steakSz.on=false;
    setTimeout(()=>{ if(!steakSz.on) killSizzle(steakSz); }, (SZ_FADE*1000)+40);
  }
}
export function setFriesSizzle(on: boolean){
  if(muted) on=false;
  if(on===friesSz.on) return;
  if(on){
    const c=ac(); if(!c)return;
    if(!friesSz.src && !buildFries(c)) return;
    friesSz.on=true;
    fadeTo(friesSz.gain, c, FRIES_VOL);
  } else {
    const c=ac();
    if(c && friesSz.gain){ fadeTo(friesSz.gain, c, 0.0001); }
    friesSz.on=false;
    setTimeout(()=>{ if(!friesSz.on) killSizzle(friesSz); }, (SZ_FADE*1000)+40);
  }
}
export function stopSizzles(){
  setSteakSizzle(false); setFriesSizzle(false);
  // force-kill immediately too, in case there's no context to fade with
  killSizzle(steakSz); killSizzle(friesSz);
}

// Exported setter mirroring the #muteBtn click handler: muted=!muted
export function setMuted(v: boolean){ muted=v; if(v){ stopMusic(); stopSizzles(); } }
export function toggleMuted(){ muted=!muted; if(muted){ stopMusic(); stopSizzles(); } }
export function isMuted(){ return muted; }
