const path = require('path'); const fs = require('fs');
const audio = require('~/.claude/plugins/cache/ls-extensions/ls-clad/1.1.0/skills/build-sfx/tools');
const PROJECT_ASSETS_SFX = '<project>/Assets/GeneratedSFX';
fs.mkdirSync(PROJECT_ASSETS_SFX, { recursive: true });
const SR = audio.SAMPLE_RATE;
let buf = audio.sfx_presets.uiClick({ character: 'soft' });
// enforce < 0.1 s
const trim = (x) => x.length > Math.floor(0.09 * SR) ? x.slice(0, Math.floor(0.09 * SR)) : x;
if (buf.left) buf = { left: trim(buf.left), right: trim(buf.right) }; else buf = trim(buf);
audio.mix_bus.masterChain(buf, { normalize: 'peak' });
const s = (x) => { for (let i = 0; i < x.length; i++) x[i] *= 0.6; audio.fadeOut(x, 0.006); };
if (buf.left) { s(buf.left); s(buf.right); } else s(buf);
audio.WavBuilder.write(buf, path.join(PROJECT_ASSETS_SFX, 'ButtonClick.wav'));
