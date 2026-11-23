import PageEditPage from "./_components/PageEditor";
import { getPage } from "./queries";

export default async function Page(props: Props) {
    const params = await props.params;
    const pageId = Number(params.id);
    const page = await getPage(pageId);
    return <PageEditPage page={page} />;
}

type Props = {
    params: Promise<{ id: string }>;
};
