import { memo, useEffect, useRef, useState } from 'react';
import { ListMusic, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import titles from '../../content/track-titles.json';
import waves from './samples/waveforms.json';
import './sounds.css';

const samples = import.meta.glob<string>('./samples/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});
const colors = [
  '#ffac73',
  '#7e9eff',
  '#a2ddba',
  '#f86e84',
  '#94d3e5',
  '#feb7cf',
  '#ffcd67',
  '#b59aff',
  '#d1e3ef',
];
const tracks = (Object.keys(waves) as Array<keyof typeof waves>).map((id, i) => ({
  title: titles[id],
  bars: waves[id],
  color: colors[i],
  url: samples['./samples/' + id + '.mp3'],
}));
const number = (i: number) => String(i + 1).padStart(2, '0');
const duration = 8;

function Turntable({
  index,
  playing,
  toggle,
}: {
  index: number;
  playing: boolean;
  toggle: () => void;
}) {
  return (
    <div className="ia-instrument ia-turntable">
      <button
        type="button"
        aria-label={playing ? 'Pause turntable' : 'Play turntable'}
        onClick={toggle}
        className="ia-deck"
        data-playing={playing}
      >
        <span className="ia-machine" aria-hidden="true">
          <span className="ia-plinth">
            <span className="ia-platter">
              <span className="ia-vinyl">
                <span className="ia-disc-label" style={{ backgroundColor: tracks[index].color }}>
                  <span>{number(index)}</span>
                  <svg
                    width="44"
                    height="29"
                    viewBox="0 0 44 29"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                  >
                    <path d="M4 9L1 20M14 4L8 25M24 0L16 29M32 4L26 25M39 9L36 20" />
                  </svg>
                </span>
                <span className="ia-spindle" />
              </span>
            </span>
            <span className="ia-stripes" />
            <span className="ia-power">
              <span />
            </span>
            <span className="ia-led" />
            <span className="ia-plinth-logo">
              <span />
              <span />
              <span />
            </span>
            <span className="ia-bearing" />
            <span className="ia-arm">
              <span className="ia-tube" />
              <span className="ia-pivot" />
              <span className="ia-weight" />
              <span className="ia-needle" />
            </span>
            <span className="ia-dial" />
            <span className="ia-vents" />
          </span>
        </span>
      </button>
    </div>
  );
}

const Wave = memo(function Wave({ bars }: { bars: number[] }) {
  return (
    <div className="ia-bars" aria-hidden="true">
      {bars.map((v, i) => (
        <span key={i} style={{ height: Math.max(v, 7) + '%' }} />
      ))}
    </div>
  );
});

export default function Sounds() {
  const audio = useRef<HTMLAudioElement>(null);
  const list = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const track = tracks[index];

  useEffect(() => {
    const player = audio.current!;
    const stop = () => player.pause();
    window.addEventListener('pagehide', stop);
    return () => {
      window.removeEventListener('pagehide', stop);
      stop();
    };
  }, []);

  function play(next = index) {
    const player = audio.current!;
    setError(false);
    if (!player.src || next !== index || player.error) {
      player.src = tracks[next].url;
      setPosition(0);
      setIndex(next);
    }
    player.play().catch((e: DOMException) => {
      if (e.name !== 'AbortError') setError(true);
    });
  }

  function toggle() {
    const player = audio.current!;
    if (player.paused) play();
    else player.pause();
  }

  return (
    <>
      <div className="ia-copy">
        <h1 id="ia-title">
          Reel <em>sounds.</em>
        </h1>
        <p>Eight-second previews of nine original tracks.</p>
      </div>
      <Turntable index={index} playing={playing} toggle={toggle} />
      <div className="ia-controls ia-player">
        <audio
          ref={audio}
          preload="none"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setPosition(Math.min(duration, e.currentTarget.currentTime))}
          onError={() => {
            setPlaying(false);
            setError(true);
          }}
          onEnded={(e) => {
            e.currentTarget.currentTime = 0;
            setPlaying(false);
          }}
        />
        <div className="ia-track-title">
          <h2 aria-live="polite" key={index}>
            {track.title}
          </h2>
          <span>
            {number(index)} / {String(tracks.length).padStart(2, '0')}
          </span>
        </div>
        <div>
          <div className="ia-wave">
            <Wave bars={track.bars} />
            <div
              className="ia-progress"
              style={{ clipPath: 'inset(0 ' + (100 - (position / duration) * 100) + '% 0 0)' }}
            >
              <Wave bars={track.bars} />
            </div>
            <input
              type="range"
              min="0"
              max={duration}
              step="0.1"
              value={position}
              aria-label="Seek sample"
              aria-valuetext={position.toFixed(1) + ' seconds'}
              onChange={(e) => {
                const value = e.target.valueAsNumber;
                const player = audio.current!;
                if (!player.src) player.src = track.url;
                player.currentTime = value;
                setPosition(value);
              }}
            />
          </div>
          <div className="ia-times">
            <span>0:0{Math.floor(position)}</span>
            <span>0:08</span>
          </div>
        </div>
        <div className="ia-transport">
          <button
            className="ia-round"
            aria-label="Previous track"
            type="button"
            onClick={() => play((index + tracks.length - 1) % tracks.length)}
          >
            <SkipBack fill="currentColor" size={22} />
          </button>
          <button
            className="ia-round ia-play"
            aria-label={playing ? 'Pause sample' : 'Play sample'}
            type="button"
            onClick={toggle}
          >
            {playing ? (
              <Pause fill="currentColor" size={25} />
            ) : (
              <Play fill="currentColor" size={25} />
            )}
          </button>
          <button
            className="ia-round"
            aria-label="Next track"
            type="button"
            onClick={() => play((index + 1) % tracks.length)}
          >
            <SkipForward fill="currentColor" size={22} />
          </button>
          <button
            type="button"
            className="ia-pill ia-secondary"
            aria-haspopup="dialog"
            onClick={() => list.current?.showModal()}
          >
            <ListMusic size={19} aria-hidden="true" /> All tracks
          </button>
        </div>
        {error && <p role="alert">Could not play the preview. Press play to retry.</p>}
        <dialog
          ref={list}
          aria-labelledby="ia-library"
          onClick={(e) => {
            if (e.currentTarget === e.target) list.current?.close();
          }}
        >
          <div className="ia-library">
            <div>
              <h2 id="ia-library">All tracks</h2>
              <button
                type="button"
                className="ia-round"
                aria-label="Close tracks"
                onClick={() => list.current?.close()}
              >
                <X size={21} />
              </button>
            </div>
            {tracks.map((item, i) => (
              <button
                type="button"
                key={item.title}
                aria-current={index === i}
                onClick={() => {
                  list.current?.close();
                  if (index === i) toggle();
                  else play(i);
                }}
              >
                <span
                  className="ia-mini"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                {item.title}
                {playing && index === i ? (
                  <Pause size={16} fill="currentColor" aria-label="Pause" />
                ) : (
                  <Play size={16} fill="currentColor" aria-label="Play" />
                )}
              </button>
            ))}
          </div>
        </dialog>
      </div>
    </>
  );
}
