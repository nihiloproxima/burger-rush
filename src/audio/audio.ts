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
  pop:()=>beep(420,0.07,'triangle',0.04,560)
};
// --- ambiance lo-fi (nappe d'accords douce, togglable) ---
let musicTimer: ReturnType<typeof setInterval> | null = null, musicStep = 0;
let musicVoices: any[] = [];   // track live oscillators so stopMusic() kills them all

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

  // Soft bass note an octave below the root.
  if(freqs.length){
    const bo=c.createOscillator(), bg=c.createGain();
    bo.type='triangle'; bo.frequency.value=freqs[0]/2;
    bg.gain.setValueAtTime(0.0001,t);
    bg.gain.linearRampToValueAtTime(0.03,t+atk);
    bg.gain.setValueAtTime(0.03,t+bar-rel);
    bg.gain.linearRampToValueAtTime(0.0001,t+bar);
    bo.connect(bg).connect(bus); bo.start(t); bo.stop(t+bar+0.05);
    musicVoices.push(bo);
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

const BAR = 3.2; // seconds per chord (tempo kept similar to original 3200ms)

export function startMusic(){
  if(musicTimer)return;
  // Pick a starting section at random for variety across sessions.
  let prog = Math.floor(Math.random()*PROGRESSIONS.length);
  const step=()=>{
    const section = PROGRESSIONS[prog];
    const chord = section[musicStep % section.length];
    playChord(chord, BAR);
    musicStep++;
    // At the end of a section, rotate to (usually) a different section.
    if(musicStep % section.length === 0){
      prog = (prog + 1 + Math.floor(Math.random()*(PROGRESSIONS.length-1||1))) % PROGRESSIONS.length;
    }
  };
  step();
  musicTimer=setInterval(step, BAR*1000);
}
export function stopMusic(){
  if(musicTimer){ clearInterval(musicTimer); musicTimer=null; }
  // Stop every lingering music oscillator cleanly.
  for(const v of musicVoices){ try{ v.stop(); }catch(e){} try{ v.disconnect(); }catch(e){} }
  musicVoices = [];
}

// Exported setter mirroring the #muteBtn click handler: muted=!muted
export function setMuted(v: boolean){ muted=v; if(v) stopMusic(); }
export function toggleMuted(){ muted=!muted; if(muted) stopMusic(); }
export function isMuted(){ return muted; }
