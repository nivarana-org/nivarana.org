type IconProps = {
    className?: string;
};

const strokeProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
} as const;

const sizeClass = (className?: string) => className ?? "h-5 w-5";

export function CloseIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <path d="M6 6l12 12M18 6L6 18" />
        </svg>
    );
}

export function ShareIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
        </svg>
    );
}

export function PdfIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6" />
            <path d="M8 17v-4h2a2 2 0 0 1 0 4H8z" />
        </svg>
    );
}

export function VolumeIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <path d="M11 5L6 9H2v6h4l5 4z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </svg>
    );
}

export function MuteIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <path d="M11 5L6 9H2v6h4l5 4z" />
            <path d="M16 9l5 6M21 9l-5 6" />
        </svg>
    );
}

export function ZoomInIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3M11 8v6M8 11h6" />
        </svg>
    );
}

export function ZoomOutIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3M8 11h6" />
        </svg>
    );
}

export function ExpandIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M3 16v3a2 2 0 0 0 2 2h3" />
        </svg>
    );
}

export function CompressIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <path d="M8 3v3a2 2 0 0 1-2 2H3M16 3v3a2 2 0 0 0 2 2h3M21 16h-3a2 2 0 0 0-2 2v3M3 16h3a2 2 0 0 1 2 2v3" />
        </svg>
    );
}

export function ChevronLeftIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <path d="M15 18l-6-6 6-6" />
        </svg>
    );
}

export function ChevronRightIcon({ className }: IconProps) {
    return (
        <svg {...strokeProps} className={sizeClass(className)}>
            <path d="M9 18l6-6-6-6" />
        </svg>
    );
}
