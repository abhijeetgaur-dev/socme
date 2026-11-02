'use client';

import React, { useRef } from 'react';
import { Image as ImageIcon, X, AlertCircle } from 'lucide-react';
import { MediaAttachment } from '@/types';

interface MediaDropzoneProps {
  media: MediaAttachment[];
  onAddMedia: (newFiles: MediaAttachment[]) => void;
  onRemoveMedia: (id: string) => void;
  maxFiles?: number;
}

export function MediaDropzone({
  media,
  onAddMedia,
  onRemoveMedia,
  maxFiles = 4,
}: MediaDropzoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const availableSlots = maxFiles - media.length;
    if (availableSlots <= 0) return;

    const filesToProcess = Array.from(files).slice(0, availableSlots);

    filesToProcess.forEach((file) => {
      if (!file.type.startsWith('image/')) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (dataUrl) {
          onAddMedia([
            {
              id: `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
              fileName: file.name,
              fileSize: file.size,
              mimeType: file.type,
              dataUrl,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    processFiles(e.dataTransfer.files);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(e.target.files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-3">
      {/* Upload button / Trigger area */}
      {media.length < maxFiles && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="border border-dashed border-neutral-800 hover:border-sky-500/50 hover:bg-neutral-900/50 bg-neutral-950/40 rounded-xl p-4 text-center cursor-pointer transition-all group"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/gif,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex flex-col items-center justify-center gap-1.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 group-hover:bg-sky-500/10 flex items-center justify-center text-neutral-400 group-hover:text-sky-400 transition-colors">
              <ImageIcon className="w-4 h-4" />
            </div>
            <p className="text-xs text-neutral-300 font-medium">
              Click to upload or drag images here
            </p>
            <p className="text-[11px] text-neutral-500">
              Supports PNG, JPG, GIF, WebP (up to {maxFiles} images)
            </p>
          </div>
        </div>
      )}

      {/* Previews Grid */}
      {media.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {media.map((item) => (
            <div
              key={item.id}
              className="relative group rounded-xl overflow-hidden border border-neutral-800 bg-neutral-900 aspect-square"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.dataUrl}
                alt={item.fileName}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-between">
                <div className="flex justify-end">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveMedia(item.id);
                    }}
                    className="p-1 rounded-full bg-rose-500/80 hover:bg-rose-500 text-white transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-[10px] text-white/90 truncate">
                  {item.fileName}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {media.length >= maxFiles && (
        <p className="text-[11px] text-neutral-500 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 text-amber-500" />
          Maximum {maxFiles} attachments reached for this post.
        </p>
      )}
    </div>
  );
}

