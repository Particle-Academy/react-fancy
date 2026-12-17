import { useEffect, useMemo } from "react";
import { File, X } from "lucide-react";
import { cn } from "../../utils/cn";
import { useFileUpload } from "./FileUpload.context";
import type { FileUploadListProps } from "./FileUpload.types";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getExtension(name: string): string {
  const parts = name.split(".");
  return parts.length > 1 ? parts.pop()!.toUpperCase() : "";
}

/*
 * Text colours read the host's `--fancy-text-*` tokens (bare zinc until
 * 6.11.1). Fallbacks are the kit-wide defaults, so an app that maps nothing
 * sees the same greys every other component uses.
 */
const MUTED =
  "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]";
/** Decorative file glyphs (aria-hidden): themed, but owe no text contrast. */
const FAINT =
  "text-[color:var(--fancy-text-faint,var(--color-zinc-400))] dark:text-[color:var(--fancy-text-faint-dark,var(--color-zinc-500))]";
/**
 * The list's remove control is an icon with no text, so its glyph owes 3:1
 * (WCAG 1.4.11). Bare zinc-400 was 2.62:1 on white; muted is 4.83:1.
 */
const REMOVE =
  `${MUTED} hover:text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:hover:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))]`;

function ThumbnailItem({ file, index, onRemove }: { file: File; index: number; onRemove: (i: number) => void }) {
  const isImage = file.type.startsWith("image/");
  const objectUrl = useMemo(() => (isImage ? URL.createObjectURL(file) : null), [file, isImage]);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  return (
    <div className="group relative flex w-20 flex-col items-center gap-1">
      <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-p-neutral-50,var(--color-zinc-50))] dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]">
        {isImage && objectUrl ? (
          <img src={objectUrl} alt={file.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1">
            <File size={20} aria-hidden="true" className={FAINT} />
            <span className={cn("text-[10px] font-medium", MUTED)}>{getExtension(file.name)}</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => onRemove(index)}
          // Hidden until the tile is hovered, so keyboard focus must reveal it
          // too, or a keyboard user tabs onto an invisible control.
          className="absolute top-1 end-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity hover:bg-black/80 group-hover:opacity-100 focus-visible:opacity-100"
          aria-label={`Remove ${file.name}`}
        >
          <X size={10} aria-hidden="true" />
        </button>
      </div>
      <span className={cn("w-full truncate text-center text-xs", MUTED)}>{file.name}</span>
    </div>
  );
}

export function FileUploadList({ thumbnail, className }: FileUploadListProps) {
  const { files, removeFile } = useFileUpload();

  if (files.length === 0) return null;

  if (thumbnail) {
    return (
      <div data-react-fancy-file-upload-list="" className={cn("mt-3 flex flex-wrap gap-3", className)}>
        {files.map((file, i) => (
          <ThumbnailItem key={`${file.name}-${i}`} file={file} index={i} onRemove={removeFile} />
        ))}
      </div>
    );
  }

  return (
    <ul data-react-fancy-file-upload-list="" className={cn("mt-3 space-y-2", className)}>
      {files.map((file, i) => (
        <li
          key={`${file.name}-${i}`}
          className="flex items-center gap-3 rounded-lg border border-[color:var(--fancy-border,var(--color-zinc-200))] px-3 py-2 text-sm dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))]"
        >
          <File size={16} aria-hidden="true" className={cn("shrink-0", FAINT)} />
          <span className="flex-1 truncate">{file.name}</span>
          <span className={cn("shrink-0 text-xs", MUTED)}>
            {formatSize(file.size)}
          </span>
          <button
            type="button"
            onClick={() => removeFile(i)}
            className={cn("shrink-0", REMOVE)}
            aria-label={`Remove ${file.name}`}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

FileUploadList.displayName = "FileUploadList";
