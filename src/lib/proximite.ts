interface Point {
  x: number;
  y: number;
}

type Rect = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom' | 'width' | 'height'>;

/**
 * Les zones de clic de 44 px peuvent se chevaucher (Béligneux et Lyon, par exemple).
 * Retient, parmi celles qui contiennent le pointeur, le repère dont le centre est le
 * plus proche ; à égalité, le repère réellement touché l'emporte.
 */
export function repereLePlusProche(
  { x, y }: Point,
  zones: Iterable<[code: string, zone: Rect]>,
  parDefaut: string,
): string {
  let choisi = parDefaut;
  let minimum = Number.POSITIVE_INFINITY;
  for (const [code, z] of zones) {
    if (x < z.left || x > z.right || y < z.top || y > z.bottom) continue;
    const distance = (x - (z.left + z.width / 2)) ** 2 + (y - (z.top + z.height / 2)) ** 2;
    if (distance < minimum || (distance === minimum && code === parDefaut)) {
      minimum = distance;
      choisi = code;
    }
  }
  return choisi;
}
