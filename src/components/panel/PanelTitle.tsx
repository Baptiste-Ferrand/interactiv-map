import type { ReactNode } from 'react';

export const PANEL_TITLE_ID = 'panel-title';

/** Titre de fiche : reçoit le focus à chaque changement de fiche. */
export function PanelTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 id={PANEL_TITLE_ID} className={className} tabIndex={-1}>
      {children}
    </h2>
  );
}
