import { useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, Clock3, RotateCcw } from 'lucide-react';
import { photos } from './photos';

const times = ['9:00 AM', '1:00 PM', '6:00 PM'];
const days = ['Tomorrow', 'In 2 days', 'In 3 days'];

export function PlannerDemo({
  photo,
  onSelect,
}: {
  photo: number;
  onSelect: (index: number) => void;
}) {
  const [time, setTime] = useState(times[0]);
  const [day, setDay] = useState(days[0]);
  const [queued, setQueued] = useState<{ photo: number; day: string; time: string } | null>(null);
  const scheduled = queued?.photo === photo && queued?.day === day && queued?.time === time;
  return (
    <section className="ia-planner ia-width" id="how-it-works" aria-labelledby="ia-demo-heading">
      <div className="ia-planner-copy" id="product">
        <div className="ia-caption">
          <span />
          Interactive demo
        </div>
        <h2 id="ia-demo-heading">Plan a post.</h2>
        {scheduled ? (
          <div className="ia-confirm">
            <p role="status">
              <Check size={20} aria-hidden="true" /> {photos[photo].title} is in your demo queue.
            </p>
            <div className="ia-again">
              <a href="/#studio" className="ia-pill ia-primary">
                Create in studio <ArrowUpRight size={17} aria-hidden="true" />
              </a>
              <button
                type="button"
                className="ia-pill ia-secondary"
                onClick={() => setQueued(null)}
              >
                <RotateCcw size={17} aria-hidden="true" /> Try again
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQueued({ photo, day, time });
            }}
          >
            <fieldset>
              <legend>Choose a photo</legend>
              <div className="ia-thumbs">
                {photos.map(({ src, title }, i) => (
                  <button
                    key={title}
                    type="button"
                    aria-label={title}
                    aria-pressed={i === photo}
                    onClick={() => onSelect(i)}
                  >
                    <img src={src} alt="" width="68" height="68" loading="lazy" />
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Pick a time</legend>
              <div className="ia-time">
                <label>
                  <CalendarDays size={18} aria-hidden="true" />
                  <select
                    aria-label="Day"
                    value={day}
                    onChange={(event) => setDay(event.target.value)}
                  >
                    {days.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <Clock3 size={18} aria-hidden="true" />
                  <select
                    aria-label="Time"
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                  >
                    {times.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              </div>
            </fieldset>
            <button className="ia-pill ia-primary" type="submit">
              Schedule demo post <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>
        )}
        <p className="ia-note">Preview only. Nothing will be published.</p>
      </div>
      <div className="ia-preview" data-queued={scheduled}>
        <div className="ia-print" style={{ rotate: [-1, 2, -2, 1][photo] + 'deg' }}>
          <img
            key={photo}
            src={photos[photo].src}
            alt={photos[photo].alt}
            width="420"
            height="420"
            loading="lazy"
          />
          <div className="ia-print-time">
            {scheduled ? (
              <Check size={18} aria-hidden="true" />
            ) : (
              <CalendarDays size={18} aria-hidden="true" />
            )}
            {day} <span>·</span> {time}
          </div>
        </div>
      </div>
    </section>
  );
}
