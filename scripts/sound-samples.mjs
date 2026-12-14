// Regenerate the public previews from the nine bundled original recordings.
// The studio's private API and any user-supplied music stay separate.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import ffmpeg from 'ffmpeg-static';

const titles = JSON.parse(readFileSync('content/track-titles.json', 'utf8'));
const folder = 'src/landing/samples';
mkdirSync(folder, { recursive: true });
const waveforms = {};
for (const key of Object.keys(titles)) {
  const sample = folder + '/' + key + '.mp3';
  execFileSync(ffmpeg, [
    '-loglevel',
    'error',
    '-y',
    '-i',
    'assets/reels/music/' + key + '.m4a',
    '-t',
    '8',
    '-af',
    'loudnorm=I=-18:TP=-2:LRA=7,afade=t=in:d=0.5,afade=t=out:st=7.3:d=0.7',
    '-ar',
    '44100',
    '-b:a',
    '128k',
    '-map_metadata',
    '-1',
    sample,
  ]);
  const pcm = execFileSync(ffmpeg, [
    '-loglevel',
    'error',
    '-i',
    sample,
    '-ac',
    '1',
    '-ar',
    '8000',
    '-f',
    's16le',
    'pipe:1',
  ]);
  // RMS of each tenth of a second, normalised per sample.
  const bars = Array.from({ length: 80 }, (_, i) => {
    let energy = 0;
    for (let j = i * 800; j < (i + 1) * 800; j++) energy += pcm.readInt16LE(2 * j) ** 2;
    return Math.sqrt(energy / 800);
  });
  const peak = Math.max(1, ...bars);
  waveforms[key] = bars.map((value) => Math.round((value * 100) / peak));
}
writeFileSync(folder + '/waveforms.json', JSON.stringify(waveforms) + '\n');
