import Link from "next/link";
import { Icon } from "./icons";

export function PageHeading({ title, description, action = "Add record" }: { title: string; description: string; action?: string }) {
  return <div className="page-heading"><div><span className="eyebrow dark">Workspace</span><h1>{title}</h1><p>{description}</p></div>{action && <Link className="primary" href={`/${title.toLowerCase()}?new=true`}><Icon name="plus" size={18}/>{action}</Link>}</div>;
}
