'use client';

import { useEffect, useState } from 'react';

// "Entering the site" overlay. It is server-rendered into the first HTML, so it
// is visible while the Render instance finishes booting and the client bundle
// loads; it fades out once React has hydrated. A CSS fallback fades it out
// after 10 s even if JavaScript never runs.
export default function EntrySplash() {
  const [state, setState] = useState<'shown' | 'leaving' | 'gone'>('shown');

  useEffect(() => {
    // The page is usable once React has hydrated: fade out at once (holding it
    // longer only swallowed the visitor's first clicks).
    const leave = setTimeout(() => setState('leaving'), 0);
    const gone = setTimeout(() => setState('gone'), 400);
    return () => {
      clearTimeout(leave);
      clearTimeout(gone);
    };
  }, []);

  if (state === 'gone') return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={state === 'leaving' ? 'vx-entry vx-entry-out' : 'vx-entry'}
    >
      <div className="vx-entry-logo">VXNTA</div>
      <div className="vx-entry-bar" aria-hidden="true">
        <span />
      </div>
      <p className="vx-entry-text">Сайт руу нэвтэрч байна…</p>
    </div>
  );
}
