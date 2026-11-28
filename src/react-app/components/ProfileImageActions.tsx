import { useRef } from "react";
import type { ChangeEvent } from "react";
import type { ProfileImageKind } from "../services/profile";

interface Props {
    kind: ProfileImageKind;
    imageKey: string | null;
    busy: boolean;
    operation?: "upload" | "remove";
    onUpload: (file: File) => void;
    onRemove: () => void;
}

function ProfileImageActions({
    kind,
    imageKey,
    busy,
    operation,
    onUpload,
    onRemove,
}: Props) {
    const inputRef = useRef<HTMLInputElement>(null);

    const label = kind === "avatar" ? "photo" : "cover";

    function handleFileChange(
        event: ChangeEvent<HTMLInputElement>
    ) {
        const file = event.currentTarget.files?.[0];

        event.currentTarget.value = "";

        if (file && !busy) {
            onUpload(file);
        }
    }

    return (
        <div className="flex flex-wrap justify-end gap-2">
            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={busy}
                hidden
            />

            <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="rounded border border-neutral-700 bg-neutral-950 px-4 py-2 hover:bg-neutral-800 disabled:opacity-50"
            >
                {operation === "upload"
                    ? "Uploading..."
                    : `Change ${label}`}
            </button>

            {imageKey && (
                <button
                    type="button"
                    onClick={onRemove}
                    disabled={busy}
                    className="rounded border border-red-900 bg-neutral-950 px-4 py-2 text-red-400 hover:bg-red-950 disabled:opacity-50"
                >
                    {operation === "remove"
                        ? "Removing..."
                        : `Remove ${label}`}
                </button>
            )}
        </div>
    );
}

export default ProfileImageActions;