import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, ImagePlus, Pencil } from 'lucide-react';
import { formats, layouts, drawPost } from './artwork';
import { photos } from './photos';
import './post-maker.css';

const selectedPhoto = new URLSearchParams(location.search).get('photo');
const initial = photos.find((_, index) => String(index) === selectedPhoto) ?? photos[1];
const custom = 'Your photo';

export default function PostMaker() {
  const output = useRef<HTMLCanvasElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<{ src: string; title: string }>(initial);
  const [image, setImage] = useState<HTMLImageElement>();
  const [text, setText] = useState<string | null>(null);
  const [format, setFormat] = useState(formats[1]);
  const [layout, setLayout] = useState(0);
  const [error, setError] = useState('');
  const title = text ?? (source.title === custom ? '' : source.title);
  const ready = image?.getAttribute('src') === source.src;

  useEffect(() => {
    let stale = false;
    const img = new Image();
    img.src = source.src;
    Promise.all([
      img.decode(),
      document.fonts.load('500 48px "Auto Serif"'),
      document.fonts.load('720 48px "Auto Sans"'),
    ])
      .then(() => {
        if (!stale) setImage(img);
      })
      .catch(() => {
        if (!stale) setError('Could not open this photo. Try a different JPG, PNG or WebP.');
      });
    return () => {
      stale = true;
    };
  }, [source]);

  useEffect(() => {
    return () => {
      if (source.src.startsWith('blob:')) URL.revokeObjectURL(source.src);
    };
  }, [source]);

  useLayoutEffect(() => {
    if (output.current && image) drawPost(output.current, image, title.trim(), layouts[layout]);
  }, [image, title, format, layout]);

  function pickFile(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG or WebP image.');
      return;
    }
    setError('');
    setSource({ src: URL.createObjectURL(file), title: custom });
  }

  function download() {
    output.current?.toBlob(
      (blob) => {
        if (!blob) {
          setError('Could not export this design. Please try again.');
          return;
        }
        const a = document.createElement('a');
        a.download = 'instagram-' + format.name.toLowerCase() + '.jpg';
        a.href = URL.createObjectURL(blob);
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      },
      'image/jpeg',
      0.95,
    );
  }

  return (
    <>
      <div className="ia-copy">
        <h1 id="ia-title">
          Post <em>maker.</em>
        </h1>
      </div>
      <div className="ia-instrument ia-proof">
        <div className="ia-stack">
          <div className="ia-sheets" style={{ aspectRatio: 1080 / format.height }}>
            <img aria-hidden="true" alt="" src={photos[0].src} />
            <img aria-hidden="true" alt="" src={photos[2].src} />
            <canvas
              key={layout}
              ref={output}
              width={1080}
              height={format.height}
              role="img"
              aria-label={[format.name, layouts[layout], source.title, title].join(' · ')}
            />
          </div>
        </div>
        <div className="ia-layout">
          <button
            type="button"
            className="ia-round"
            aria-label="Previous style"
            onClick={() => setLayout((i) => (i + layouts.length - 1) % layouts.length)}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">{layouts[layout]}</span>
          <button
            type="button"
            className="ia-round"
            aria-label="Next style"
            onClick={() => setLayout((i) => (i + 1) % layouts.length)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="ia-controls ia-editor">
        <fieldset>
          <legend>Photo</legend>
          <div className="ia-thumbs">
            {photos.map((item) => (
              <button
                type="button"
                key={item.title}
                aria-pressed={item.src === source.src}
                aria-label={item.title}
                onClick={() => {
                  setError('');
                  setSource(item);
                }}
              >
                <img src={item.src} width="68" height="68" alt="" />
              </button>
            ))}
            <button
              type="button"
              aria-label="Use your own photo"
              aria-pressed={source.title === custom}
              className="ia-add"
              onClick={() => picker.current?.click()}
            >
              <ImagePlus size={23} />
            </button>
            <input
              type="file"
              ref={picker}
              hidden
              accept="image/jpeg,image/png,image/webp"
              aria-label="Choose image file"
              onChange={(e) => {
                pickFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </fieldset>
        <label>
          Title
          <span className="ia-text">
            <input
              type="text"
              placeholder="Add a title"
              maxLength={42}
              value={title}
              onChange={(e) => setText(e.target.value)}
            />
            <Pencil size={18} aria-hidden="true" />
          </span>
        </label>
        <fieldset>
          <legend>Format</legend>
          <div className="ia-formats">
            {formats.map((f) => (
              <button
                type="button"
                key={f.name}
                aria-pressed={format === f}
                onClick={() => setFormat(f)}
              >
                <span style={{ aspectRatio: 1080 / f.height }} aria-hidden="true" />
                {f.name}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="ia-save">
          <button type="button" className="ia-pill ia-primary" disabled={!ready} onClick={download}>
            Download JPG <Download size={18} aria-hidden="true" />
          </button>
          <span>1080 × {format.height} px</span>
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
    </>
  );
}
