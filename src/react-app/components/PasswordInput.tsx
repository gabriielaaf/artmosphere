import { useState } from "react";
import type { InputHTMLAttributes } from "react";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export default function PasswordInput({
    className = "",
    ...props
}: PasswordInputProps) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative mt-1">

            <input
                {...props}
                type={visible ? "text" : "password"}
                className={`w-full rounded border border-neutral-700 bg-neutral-900 p-3 pr-12 outline-none focus:border-orange-500 ${className}`}
            />

            <button
                type="button"
                onClick={() => setVisible(previous => !previous)}
                aria-label={visible ? "Hide password" : "Show password"}
                title={visible ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex cursor-pointer items-center justify-center px-4 text-neutral-400 transition-colors hover:text-orange-500"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                >
                    {visible ? (
                        <>
                            <path d="m3 3 18 18" />
                            <path d="M10.58 10.59a2 2 0 0 0 2.83 2.83" />
                            <path d="M9.88 5.09A10.94 10.94 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                            <path d="M6.61 6.61C3.62 8.44 2 12 2 12s3 7 10 7a10.94 10.94 0 0 0 5.39-1.39" />
                        </>
                    ) : (
                        <>
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                            <circle cx="12" cy="12" r="3" />
                        </>
                    )}
                </svg>
            </button>

        </div>
    );
}