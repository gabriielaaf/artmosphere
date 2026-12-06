interface PaginationProps {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}

export default function Pagination({
    page,
    totalPages,
    onChange,
}: PaginationProps) {
    if (totalPages <= 1) {
        return null;
    }

    const buttonStyle =
        "cursor-pointer rounded-md border border-border px-4 py-2 text-sm text-foreground transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-30";

    return (
        <div className="mt-9 flex items-center justify-center gap-6 pb-8">

            <button
                type="button"
                disabled={page <= 1}
                onClick={() => onChange(page - 1)}
                className={buttonStyle}
            >
                Previous
            </button>

            <span className="text-sm text-muted">
                Page {page} of {totalPages}
            </span>

            <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onChange(page + 1)}
                className={buttonStyle}
            >
                Next
            </button>

        </div>
    );
}