import Image from 'next/image';

// A scene from public/art (hand-drawn webp). `name` is the path under public/art
// without the extension, e.g. "scene-empty-events" or "sam/sam-wave".
// The box is reserved from the file's real pixel size, so nothing shifts on load.
// When a new illustration is saved, add its size here (read it with
// `sips -g pixelWidth -g pixelHeight <file>`). Unlisted names fall back to
// `height` (or 3:4 of `width`), so pass `height` for art that is not listed.
const SIZE: Record<string, [number, number]> = {
  'crew-huddle': [900, 611],
  'empty-events': [558, 560],
  'scene-beach': [720, 545],
  'scene-foodbank': [720, 593],
  'scene-planting': [720, 630],
  'scene-tutoring': [720, 539],
  seal: [360, 359],
  'tree-1': [120, 112],
  'tree-2': [221, 281],
  'tree-3': [389, 449],
  'tree-4': [488, 520],
};

export function Illustration({
  name,
  alt,
  width = 320,
  height,
  priority = false,
  className,
}: {
  name: string;
  /** Alt text. Pass '' when the art is decorative. */
  alt: string;
  /** Displayed width in px. It scales down on small screens. */
  width?: number;
  height?: number;
  priority?: boolean;
  className?: string;
}) {
  const [w, h] = SIZE[name] ?? [width, height ?? Math.round((width * 4) / 3)];
  return (
    <Image
      src={`/art/${name}.webp`}
      alt={alt}
      width={w}
      height={h}
      priority={priority}
      className={className}
      style={{ width: '100%', maxWidth: width, height: 'auto', aspectRatio: `${w} / ${h}` }}
    />
  );
}
