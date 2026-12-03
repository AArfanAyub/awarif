import { useId } from 'react';
import type { MotifKey } from '../types';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function ProductMark({ motif, className }: { motif: MotifKey; className?: string }) {
  const rawId = useId();
  const maskId = `mask-${sanitizeId(rawId)}`;
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const
  };

  let content: JSX.Element;
  switch (motif) {
    case 'rosette': {
      const petals = [0, 72, 144, 216, 288].map((deg) => (
        <ellipse key={deg} cx="24" cy="15" rx="5" ry="9" transform={`rotate(${deg} 24 24)`} {...common} />
      ));
      content = <g>{petals}</g>;
      break;
    }
    case 'wood-arcs':
      content = (
        <g>
          <path d="M8 26a16 16 0 0 1 32 0" {...common} />
          <path d="M14 34a10 10 0 0 1 20 0" {...common} />
          <path d="M8 40h32" {...common} />
        </g>
      );
      break;
    case 'circle-dot':
      content = (
        <g>
          <circle cx="24" cy="24" r="14" {...common} />
          <circle cx="24" cy="24" r="3" {...common} />
        </g>
      );
      break;
    case 'crescent-square':
      content = (
        <g>
          <rect x="8" y="8" width="32" height="32" rx="4" {...common} />
          <path d="M30 16a9 9 0 1 0 0 16 11 11 0 1 1 0-16z" fill="currentColor" stroke="none" />
        </g>
      );
      break;
    case 'antlers':
      content = (
        <g>
          <path d="M18 40c-2-10 0-18 6-24m-6 12c-4-2-6-6-6-10m6 22c2-10 0-18-6-24m6 12c4-2 6-6 6-10" {...common} />
          <path d="M12 40h24" {...common} />
        </g>
      );
      break;
    case 'leaf':
      content = (
        <g>
          <path d="M24 8C14 16 12 26 24 40c12-14 10-24 0-32z" {...common} />
          <path d="M24 12v24" {...common} />
        </g>
      );
      break;
    case 'capsule-leaf':
      content = (
        <g>
          <rect x="17" y="6" width="14" height="36" rx="7" {...common} />
          <path d="M24 22v8" {...common} />
          <path d="M24 24c-4-1-6-4-6-7 3 0 6 2 6 7z" {...common} />
        </g>
      );
      break;
  }

  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <mask id={maskId}>
        <rect width="48" height="48" fill="white" />
        {content}
      </mask>
      <g>{content}</g>
    </svg>
  );
}
