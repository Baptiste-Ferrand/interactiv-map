import { createContext, use } from 'react';

/** Transmet un message à la zone d'annonce des lecteurs d'écran. */
export type Annoncer = (message: string) => void;

export const AnnoncesContext = createContext<Annoncer>(() => {});

export const useAnnoncer = (): Annoncer => use(AnnoncesContext);
