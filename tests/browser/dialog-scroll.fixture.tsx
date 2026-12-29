import { createRoot } from "react-dom/client";
import { useState, type ReactNode } from "react";
// The alias is what lets the same page be built from another checkout's source.
import { Modal } from "@rf/components/Modal";
import { Drawer } from "@rf/components/Drawer";
import { Popover } from "@rf/components/Popover";
import { Dropdown } from "@rf/components/Dropdown";
import { ContextMenu } from "@rf/components/ContextMenu";

const query = new URLSearchParams(window.location.search);
const mode = query.get("mode")!;
const rows = Number(query.get("rows") ?? 40);
const Rows = () => <>{Array.from({ length: rows }, (_, i) => <p key={i} style={{ height: 40, margin: 0 }}>Row {i}</p>)}<button data-last="">Last</button></>;
const close = () => {};

function Dialog({ of: D }: { of: typeof Modal | typeof Drawer }) {
  const C = D as typeof Modal;
  const head = <C.Header>Title</C.Header>;
  const body = <C.Body><Rows /></C.Body>;
  const foot = <C.Footer><button data-save="">Save</button></C.Footer>;
  const shapes: Record<string, ReactNode> = {
    direct: <>{head}{body}{foot}</>,
    form: <>{head}<form>{body}{foot}</form></>,
    nested: <form><div>{head}<div>{body}</div>{foot}</div></form>,
    row: <>{head}<div className="flex"><nav data-sidebar="" style={{ width: 80 }}>Side</nav>{body}</div>{foot}</>,
    grid: <>{head}<div className="grid grid-cols-2">{body}<aside>Side</aside></div>{foot}</>,
    nobody: <>{head}<div style={{ padding: 16 }}><Rows /></div></>,
    clipped: <>{head}<div className="overflow-hidden rounded-lg border"><Rows /></div></>,
    own: <>{head}<form className="flex min-h-0 flex-1 flex-col">{body}{foot}</form></>,
  };
  return <C open onClose={close}>{shapes[query.get("shape")!]}</C>;
}

function Popup() {
  const [open, setOpen] = useState(true);
  return <Popover open={open} onOpenChange={setOpen}>
    <Popover.Trigger><button id="anchor">Open</button></Popover.Trigger>
    <Popover.Content>{query.has("overhang") ? <i data-overhang="" style={{ position: "absolute", top: -10, right: -10, width: 20, height: 20 }} /> : null}<Rows /></Popover.Content>
  </Popover>;
}

/** `rows` items and a submenu of `sub` items, the last of which opens another. */
function Submenus() {
  const [clicked, setClicked] = useState("");
  const sub = Number(query.get("sub"));
  const items = (n: number, name: string) => Array.from({ length: n }, (_, i) => <ContextMenu.Item key={i} onClick={() => setClicked(`${name} ${i}`)}>{name} {i}</ContextMenu.Item>);
  return <div dir={query.get("dir") ?? "ltr"}>
    <output id="clicked">{clicked}</output>
    <ContextMenu><ContextMenu.Trigger><div id="anchor" style={{ width: 100, height: 100 }}>Area</div></ContextMenu.Trigger><ContextMenu.Content>
      {items(rows, "Item")}
      <ContextMenu.Sub><ContextMenu.SubTrigger className="t1">More</ContextMenu.SubTrigger><ContextMenu.SubContent className="s1">
        {items(sub, "Sub")}
        <ContextMenu.Sub><ContextMenu.SubTrigger className="t2">Deeper</ContextMenu.SubTrigger><ContextMenu.SubContent className="s2">{items(3, "Deep")}</ContextMenu.SubContent></ContextMenu.Sub>
      </ContextMenu.SubContent></ContextMenu.Sub>
    </ContextMenu.Content></ContextMenu>
  </div>;
}

createRoot(document.getElementById("app")!).render(
  <div style={{ paddingTop: Number(query.get("top") ?? 100), paddingLeft: 200 }}>
    {mode === "Modal" ? <Dialog of={Modal} /> : mode === "Drawer" ? <Dialog of={Drawer} /> : mode === "Popover" ? <Popup /> : mode === "Submenus" ? <Submenus />
      : mode === "Dropdown" ? <Dropdown><Dropdown.Trigger><button id="anchor">Menu</button></Dropdown.Trigger><Dropdown.Items>
        {Array.from({ length: rows }, (_, i) => <Dropdown.Item key={i} onClick={close}>Item {i}</Dropdown.Item>)}
      </Dropdown.Items></Dropdown>
        : <ContextMenu><ContextMenu.Trigger><div id="anchor" style={{ width: 200, height: 100 }}>Area</div></ContextMenu.Trigger><ContextMenu.Content>
          {Array.from({ length: rows }, (_, i) => <ContextMenu.Item key={i} onClick={close}>Item {i}</ContextMenu.Item>)}
        </ContextMenu.Content></ContextMenu>}
  </div>,
);
