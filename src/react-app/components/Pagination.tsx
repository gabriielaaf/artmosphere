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
        "rounded-lg border border-neutral-700 px-4 py-2 hover:bg-neutral-800 disabled:opacity-30";

    return (
        <div className="mt-10 flex items-center justify-center gap-6 pb-10">
            <button
                type="button"
                disabled={page <= 1}
                onClick={() => onChange(page - 1)}
                className={buttonStyle}
            >
                Previous
            </button>

            <span className="text-sm text-neutral-400">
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