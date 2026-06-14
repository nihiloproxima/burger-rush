// ===================================================================
//  SOUND (WebAudio, no assets)
// ===================================================================
let actx: any = null, muted = false;
export function ac(): any { if(!actx){ try{ actx=new ((window as any).AudioContext||(window as any).webkitAudioContext)(); }catch(e){ actx=null; } } return actx; }
export function beep(freq: number, dur: number, type?: string, vol?: number, slideTo?: number){
  if(muted)return; const c=ac(); if(!c)return;
  const o=c.createOscillator(), g=c.createGain(), t=c.currentTime;
  o.type=type||'sine'; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.linearRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(vol||0.06,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t+dur+0.02);
}
export const sfx={
  cook:()=>beep(170,0.1,'sawtooth',0.04,110),
  serve:()=>{beep(700,0.09,'square',0.05,900);setTimeout(()=>beep(1050,0.09,'square',0.045),85);},
  coin:()=>beep(1250,0.11,'triangle',0.05,1650),
  combo:(n: number)=>beep(500+n*80,0.12,'square',0.05,800+n*80),
  err:()=>beep(150,0.16,'sawtooth',0.05,80),
  burn:()=>beep(85,0.22,'sawtooth',0.06,55),
  pop:()=>beep(420,0.07,'triangle',0.04,560)
};
// --- ambiance lo-fi (nappe d'accords douce, togglable) ---
let musicTimer: ReturnType<typeof setInterval> | null = null, musicStep = 0;
export const CHORDS=[[220,277.18,329.63],[174.61,220,261.63],[196,246.94,293.66],[261.63,329.63,392]];
export function playChord(freqs: number[]){ const c=ac(); if(!c)return; const t=c.currentTime;
  freqs.forEach((f,i)=>{ const o=c.createOscillator(),g=c.createGain();
    o.type='sine'; o.frequency.value=f;
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.028,t+0.7); g.gain.linearRampToValueAtTime(0.0001,t+3.4);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t+3.6); }); }
export function startMusic(){ if(musicTimer)return; const step=()=>{ playChord(CHORDS[musicStep%CHORDS.length]); musicStep++; }; step(); musicTimer=setInterval(step,3200); }
export function stopMusic(){ if(musicTimer){ clearInterval(musicTimer); musicTimer=null; } }

// Exported setter mirroring the #muteBtn click handler: muted=!muted
export function setMuted(v: boolean){ muted=v; }
export function toggleMuted(){ muted=!muted; }
export function isMuted(){ return muted; }
