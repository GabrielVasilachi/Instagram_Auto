import { useEffect, useState } from 'react';
import { ArrowUpRight, Clapperboard, Play } from 'lucide-react';
import { durationOf, timeLabel } from './video-editor/model';
import { loadProject } from './video-editor/storage';
import type { Project } from './video-editor/types';

export function VideoProjectLink() {
  const [project, setProject] = useState<Project>();
  useEffect(() => {
    let active = true;
    async function readProject() {
      const saved = await loadProject().catch(() => undefined);
      if (
        active &&
        saved?.version === 1 &&
        Array.isArray(saved.clips) &&
        Array.isArray(saved.assets)
      )
        setProject(saved);
    }
    void readProject();
    return () => {
      active = false;
    };
  }, []);

  const thumbnail = project?.assets.find((asset) => asset.thumbnail)?.thumbnail;
  return (
    <a className="video-project" href="/video-editor">
      <span className="video-cover" aria-hidden="true">
        {thumbnail ? <img src={thumbnail} alt="" /> : <Play fill="currentColor" size={25} />}
      </span>
      <span className="video-summary">
        <span className="eyebrow">
          <Clapperboard size={14} aria-hidden="true" /> Editor video
        </span>
        <strong>{project ? project.name.trim() || 'Proiect fără titlu' : 'Creează un Reel'}</strong>
        <small>
          {project
            ? `${project.ratio} · ${timeLabel(durationOf(project))} · Salvat local`
            : 'Importă clipuri, adaugă text și sunet.'}
        </small>
        <span className="video-action">
          {project ? 'Continuă montajul' : 'Deschide editorul'}{' '}
          <ArrowUpRight size={15} aria-hidden="true" />
        </span>
      </span>
    </a>
  );
}
