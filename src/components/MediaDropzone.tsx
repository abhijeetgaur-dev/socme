'use client';

import React, { useRef } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { MediaAttachment } from '@/types';

interface MediaDropzoneProps {
  media: MediaAttachment[];
  maxFiles: number;
  onFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
}

export function MediaDropzone({ media, maxFiles, onFiles, onRemove }: MediaDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {media.map((item) => (
        <div key={item.id} className="relative w-20 h-20 rounded-lg overflow-hidden border border-neutral-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.dataUrl} alt={item.fileName} className="w-full h-full object-cover" />
          <button
            onClick={() => onRemove(item.id)}
            aria-label={`Remove ${item.fileName}`}
            className="absolute top-1 right-1 p-1 rounded-full bg-black/70 hover:bg-black text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      {media.length < maxFiles && (
        <button
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-neutral-300 hover:text-white hover:bg-neutral-800"
        >
          <ImagePlus className="w-4 h-4" aria-hidden />
          Add images
          <span className="text-neutral-500">
            {media.length}/{maxFiles}
          </span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={(e) => {
          onFiles(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
    </div>
  );
}
