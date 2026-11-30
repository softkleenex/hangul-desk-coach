const path = require('path'); const fs = require('fs');
const audio = require('~/.claude/plugins/cache/ls-extensions/ls-clad/1.1.0/skills/build-sfx/tools');
const PROJECT_ASSETS_SFX = '<project>/Assets/GeneratedSFX';
fs.mkdirSync(PROJECT_ASSETS_SFX, { recursive: true });
const SR = audio.SAMPLE_RATE;
function render() {
  // Rising two-note bell/marimba chime (G5 -> C6), soft velocity
  const a = audio.synth_voices.bell(79, 0.6, 88, 240);
  const b = audio.synth_voices.bell(84, 0.9, 84, 240);
  const out = new Float32Array(Math.floor(0.62 * SR));
  audio.addInto(out, a, 0, 0.6);
  audio.addInto(out, b, Math.floor(0.12 * SR), 0.55);
  audio.fadeOut(out, 0.12);
  const fx = audio.mix_bus.applyFx(out, { hpf: 200, lpf: 9000, reverb: { duration: 0.35, roomSize: 0.3, wet: 0.18 }, gain: 0.8 });
  const N = Math.floor(0.7 * SR);
  if (fx.left) { const o = { left: fx.left.slice(0, N), right: fx.right.slice(0, N) }; audio.fadeOut(o.left, 0.08); audio.fadeOut(o.right, 0.08); return o; }
  const o = fx.slice(0, N); audio.fadeOut(o, 0.08); return o;
}
const r = render();
audio.mix_bus.masterChain(r, { normalize: 'peak' });
// gentle: scale down to ~-6 dBFS
const s = (x) => { for (let i = 0; i < x.length; i++) x[i] *= 0.55; };
if (r.left) { s(r.left); s(r.right); audio.fadeOut(r.left, 0.01); audio.fadeOut(r.right, 0.01); } else { s(r); audio.fadeOut(r, 0.01); }
audio.WavBuilder.write(r, path.join(PROJECT_ASSETS_SFX, 'Chime.wav'));
