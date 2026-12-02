import { useState } from 'react';
import { Film } from 'lucide-react';

export function PosterImage({ src, alt, className = '', gradient = 'from-[#8B5CF6]/30 to-[#EC4899]/20' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br ${gradient} bg-[#1C2231] flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <Film className="h-10 w-10 text-[#8B5CF6] mb-2 opacity-80" />
        <span className="text-xs font-semibold text-[#F8FAFC] line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
