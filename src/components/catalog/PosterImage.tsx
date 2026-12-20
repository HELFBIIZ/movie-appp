'use client';

import Image from 'next/image';
import { useState } from 'react';

const FALLBACK_POSTER = '/posters/vxnta-fallback.svg';

type Props = {
  src?: string | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
};

export default function PosterImage({
  src,
  alt,
  sizes,
  className = 'object-cover',
  priority = false,
}: Props) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const [loadedSource, setLoadedSource] = useState<string | null>(null);
  const source = src?.trim() || '';
  const imageSource = source && failedSource !== source ? source : FALLBACK_POSTER;

  // A shimmer sits behind the poster until it has decoded, then fades away.
  return (
    <>
      {loadedSource !== imageSource && (
        <span aria-hidden="true" className="skeleton absolute inset-0" />
      )}
      <Image
        src={imageSource}
        alt={alt}
        fill
        sizes={sizes}
        className={className}
        priority={priority}
        loading={priority ? undefined : 'lazy'}
        onLoad={() => setLoadedSource(imageSource)}
        onError={() => setFailedSource(source || FALLBACK_POSTER)}
      />
    </>
  );
}
