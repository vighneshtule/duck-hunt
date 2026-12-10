import { PIXEL_GLYPHS, pixelTextWidth } from './pixelFont';

interface PixelTextProps {
  text: string;
  color: string;
  scale?: number;
  className?: string;
  decorative?: boolean;
}

export function PixelText({ text, color, scale = 3, className, decorative = false }: PixelTextProps) {
  const glyphs = [...text.toUpperCase()];
  return (
    <svg
      className={className}
      width={pixelTextWidth(text, scale)}
      height={7 * scale}
      viewBox={`0 0 ${pixelTextWidth(text, 1)} 7`}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': text })}
      shapeRendering="crispEdges"
    >
      {glyphs.map((character, index) => {
        const rows = PIXEL_GLYPHS[character] ?? PIXEL_GLYPHS[' '];
        return rows.flatMap((row, rowIndex) => [...row].flatMap((pixel, columnIndex) =>
          pixel === '1'
            ? [<rect key={`${index}-${rowIndex}-${columnIndex}`} x={index * 6 + columnIndex} y={rowIndex} width="1" height="1" fill={color} />]
            : [],
        ));
      })}
    </svg>
  );
}
