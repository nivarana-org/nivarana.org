import { Cite } from "@citation-js/core";
import "@citation-js/plugin-csl";

export type CslItemType =
    | "article"
    | "article-journal"
    | "article-magazine"
    | "article-newspaper"
    | "bill"
    | "book"
    | "broadcast"
    | "chapter"
    | "classic"
    | "collection"
    | "dataset"
    | "document"
    | "entry"
    | "entry-dictionary"
    | "entry-encyclopedia"
    | "event"
    | "figure"
    | "graphic"
    | "hearing"
    | "interview"
    | "legal_case"
    | "legislation"
    | "manuscript"
    | "map"
    | "motion_picture"
    | "musical_score"
    | "pamphlet"
    | "paper-conference"
    | "patent"
    | "performance"
    | "periodical"
    | "personal_communication"
    | "post"
    | "post-weblog"
    | "regulation"
    | "report"
    | "review"
    | "review-book"
    | "software"
    | "song"
    | "speech"
    | "standard"
    | "thesis"
    | "treaty"
    | "webpage";

export type CslNameVariable = {
    family?: string;
    given?: string;
    "dropping-particle"?: string;
    "non-dropping-particle"?: string;
    suffix?: string;
    "comma-suffix"?: string | number | boolean;
    "static-ordering"?: string | number | boolean;
    literal?: string;
    "parse-names"?: string | number | boolean;
};

export type CslDateVariable = {
    "date-parts"?: Array<Array<string | number>>;
    season?: string | number;
    circa?: string | number | boolean;
    literal?: string;
    raw?: string;
};

export type CslItem = {
    type: CslItemType;
    id: string | number;
    "citation-key"?: string;
    categories?: string[];
    language?: string;
    journalAbbreviation?: string;
    shortTitle?: string;
    author?: CslNameVariable[];
    chair?: CslNameVariable[];
    "collection-editor"?: CslNameVariable[];
    compiler?: CslNameVariable[];
    composer?: CslNameVariable[];
    "container-author"?: CslNameVariable[];
    contributor?: CslNameVariable[];
    curator?: CslNameVariable[];
    director?: CslNameVariable[];
    editor?: CslNameVariable[];
    "editorial-director"?: CslNameVariable[];
    "executive-producer"?: CslNameVariable[];
    guest?: CslNameVariable[];
    host?: CslNameVariable[];
    interviewer?: CslNameVariable[];
    illustrator?: CslNameVariable[];
    narrator?: CslNameVariable[];
    organizer?: CslNameVariable[];
    "original-author"?: CslNameVariable[];
    performer?: CslNameVariable[];
    producer?: CslNameVariable[];
    recipient?: CslNameVariable[];
    "reviewed-author"?: CslNameVariable[];
    "script-writer"?: CslNameVariable[];
    "series-creator"?: CslNameVariable[];
    translator?: CslNameVariable[];
    accessed?: CslDateVariable;
    "available-date"?: CslDateVariable;
    "event-date"?: CslDateVariable;
    issued?: CslDateVariable;
    "original-date"?: CslDateVariable;
    submitted?: CslDateVariable;
    abstract?: string;
    annote?: string;
    archive?: string;
    archive_collection?: string;
    archive_location?: string;
    "archive-place"?: string;
    authority?: string;
    "call-number"?: string;
    "chapter-number"?: string | number;
    "citation-number"?: string | number;
    "citation-label"?: string;
    "collection-number"?: string | number;
    "collection-title"?: string;
    "container-title"?: string;
    "container-title-short"?: string;
    dimensions?: string;
    division?: string;
    DOI?: string;
    edition?: string | number;
    "event-title"?: string;
    "event-place"?: string;
    "first-reference-note-number"?: string | number;
    genre?: string;
    ISBN?: string;
    ISSN?: string;
    issue?: string | number;
    jurisdiction?: string;
    keyword?: string;
    locator?: string | number;
    medium?: string;
    note?: string;
    number?: string | number;
    "number-of-pages"?: string | number;
    "number-of-volumes"?: string | number;
    "original-publisher"?: string;
    "original-publisher-place"?: string;
    "original-title"?: string;
    page?: string | number;
    "page-first"?: string | number;
    part?: string | number;
    "part-title"?: string;
    PMCID?: string;
    PMID?: string;
    printing?: string | number;
    publisher?: string;
    "publisher-place"?: string;
    references?: string;
    "reviewed-genre"?: string;
    "reviewed-title"?: string;
    scale?: string;
    section?: string;
    source?: string;
    status?: string;
    supplement?: string | number;
    title?: string;
    "title-short"?: string;
    URL?: string;
    version?: string;
    volume?: string | number;
    "volume-title"?: string;
    "volume-title-short"?: string;
    "year-suffix"?: string;
    custom?: Record<string, unknown>;
};

type Props = {
    item: CslItem;
    template?: string;
    lang?: string;
    label?: string;
    className?: string;
};

function sanitizeCslItem(item: CslItem): CslItem {
    const entries = Object.entries(item).filter(
        ([, value]) => value !== undefined,
    );
    return Object.fromEntries(entries) as CslItem;
}

export default function Citation({
    item,
    template = "apa",
    lang = "en-US",
    label = "Cite as:",
    className,
}: Props) {
    const cleanItem = sanitizeCslItem(item);
    const ref = new Cite(cleanItem);

    const html = ref.format("bibliography", {
        format: "html",
        type: "string",
        template,
        lang,
    });

    return (
        <div className={className}>
            <span>{label}</span>
            <div dangerouslySetInnerHTML={{ __html: html }} />
        </div>
    );
}
