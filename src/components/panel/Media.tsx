import { useState } from 'react';

interface Props {
  className: 'photo' | 'insigne';
  /** Chemin du média (`assets/images/…`) ; vide si aucun n'est fourni. */
  src: string | undefined;
  alt: string;
  /** Visuel neutre affiché sans média, ou si le média ne se charge pas. */
  secours: string;
}

export function Media({ className, src, alt, secours }: Props) {
  const [enErreur, setEnErreur] = useState('');
  const source = src && src !== enErreur ? `/${src}` : secours;
  return (
    <img
      className={className}
      src={source}
      alt={alt}
      onError={() => {
        if (src) setEnErreur(src);
      }}
    />
  );
}
