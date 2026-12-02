import type { PrintLink } from "../../_lib/print";

/**
 * The list of URLs printed at the end of an article. It is hidden on screen
 * and only appears on paper, where a reader cannot follow a link.
 */
export default function PrintLinks({
    links,
    className = "",
}: {
    links: PrintLink[];
    className?: string;
}) {
    if (links.length === 0) {
        return null;
    }

    return (
        <section
            className={[
                "print-links mt-10 border-t border-nivarana-green/20 pt-6",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
        >
            <h2 className="text-xl font-semibold text-nivarana-charcoal">
                Links
            </h2>
            <ol className="mt-4 list-none space-y-2 p-0 text-sm leading-relaxed text-nivarana-charcoal">
                {links.map((link) => (
                    <li key={link.number}>
                        <span className="font-semibold">[{link.number}]</span>{" "}
                        {link.label ? <span>{link.label}: </span> : null}
                        <span dir="ltr" className="break-all">
                            {link.url}
                        </span>
                    </li>
                ))}
            </ol>
        </section>
    );
}
