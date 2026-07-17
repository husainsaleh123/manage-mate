import { Icon } from "./icons";

export function DataTable({ columns, rows, kind }: { columns: string[]; rows: (string | number)[][]; kind: string }) {
  return <><div className="data-toolbar"><div className="local-search"><Icon name="search" size={18}/><input placeholder={`Search ${kind.toLowerCase()}…`}/></div><button className="select-button">All {kind.toLowerCase()}⌄</button><span>{rows.length} records</span></div><section className="card data-card"><div className="table-wrap"><table><thead><tr>{columns.map(c => <th key={c}>{c}</th>)}<th/></tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{j === 0 ? <div className="primary-cell"><span>{kind === "Products" ? <Icon name="box" size={18}/> : String(cell).split(" ").map(x => x[0]).slice(0, 2).join("")}</span><b>{cell}</b></div> : cell}</td>)}<td><Icon name="dots"/></td></tr>)}</tbody></table></div></section></>;
}
