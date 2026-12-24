import { useEffect, useState } from 'react';
import { Camera, Plus, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface MultiPhotoUploaderProps {
    id: string;
    label: string;
    existingPhotos: string[];
    removedPhotos: string[];
    onToggleRemoveExisting: (path: string) => void;
    newFiles: File[];
    onAddFiles: (files: File[]) => void;
    onRemoveNewFile: (index: number) => void;
}

export function MultiPhotoUploader({
    id,
    label,
    existingPhotos,
    removedPhotos,
    onToggleRemoveExisting,
    newFiles,
    onAddFiles,
    onRemoveNewFile,
}: MultiPhotoUploaderProps) {
    const [previews, setPreviews] = useState<string[]>([]);

    useEffect(() => {
        const urls = newFiles.map((file) => URL.createObjectURL(file));
        setPreviews(urls);
        return () => {
            urls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [newFiles]);

    const visibleExisting = existingPhotos.filter((p) => !removedPhotos.includes(p));
    const totalCount = visibleExisting.length + newFiles.length;

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <Label htmlFor={id} className="text-xs font-medium">
                    {label} <span className="font-normal text-muted-foreground">(Multiple allowed)</span>
                </Label>
                {totalCount > 0 && (
                    <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                        {totalCount} {totalCount === 1 ? 'photo' : 'photos'}
                    </span>
                )}
            </div>

            <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3">
                {totalCount > 0 && (
                    <div className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {visibleExisting.map((path, idx) => (
                            <div
                                key={`existing-${path}`}
                                className="group relative aspect-square overflow-hidden rounded-lg border border-border/70 bg-background"
                            >
                                <img
                                    src={path.startsWith('http') || path.startsWith('/storage/') ? path : `/storage/${path}`}
                                    alt={`Saved photo ${idx + 1}`}
                                    className="h-full w-full object-cover"
                                />
                                {idx === 0 && (
                                    <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                                        Cover
                                    </span>
                                )}
                                <button
                                    type="button"
                                    aria-label={`Remove saved photo ${idx + 1}`}
                                    onClick={() => onToggleRemoveExisting(path)}
                                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-xs transition-transform hover:scale-105"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </div>
                        ))}

                        {previews.map((url, idx) => (
                            <div
                                key={`new-${idx}`}
                                className="group relative aspect-square overflow-hidden rounded-lg border-2 border-primary/50 bg-background"
                            >
                                <img src={url} alt={`New upload ${idx + 1}`} className="h-full w-full object-cover" />
                                <span className="absolute bottom-1 left-1 rounded bg-primary px-1.5 py-0.5 text-[9px] font-semibold text-primary-foreground">
                                    New
                                </span>
                                <button
                                    type="button"
                                    aria-label={`Remove new photo ${idx + 1}`}
                                    onClick={() => onRemoveNewFile(idx)}
                                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-xs transition-transform hover:scale-105"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <label
                    htmlFor={id}
                    className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg py-2.5 text-center transition-colors hover:bg-primary/5"
                >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                        {totalCount > 0 ? <Plus className="h-4 w-4" /> : <Camera className="h-5 w-5" />}
                        <span>{totalCount > 0 ? 'Add More Photos' : 'Click to upload photos'}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        Select one or multiple images (JPG, PNG, WEBP up to 5MB each)
                    </p>
                </label>

                <Input
                    id={id}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length > 0) {
                            onAddFiles(files);
                        }
                        e.target.value = '';
                    }}
                    className="sr-only"
                />
            </div>
        </div>
    );
}
