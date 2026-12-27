import { createRoot } from "react-dom/client";
import { Tooltip } from "../../src/components/Tooltip";
import { Modal } from "../../src/components/Modal";
import { Drawer } from "../../src/components/Drawer";
import { MobileMenu } from "../../src/components/MobileMenu";
import type { Placement } from "../../src/utils/types";

const query = new URLSearchParams(window.location.search);
const mode = query.get("mode") ?? "tooltip";
const dir = query.get("dir") === "rtl" ? "rtl" : "ltr";
document.documentElement.dir = dir;
const close = () => { document.documentElement.dataset.closed = "true"; };
const word = "UnbrokenTitle".repeat(15);
const title = query.get("nowrap") === "true" ? <span style={{ whiteSpace: "nowrap" }}>{word}</span> : word;
const placement = (query.get("placement") ?? "top") as Placement;
const horizontal = placement.startsWith("left") || placement.startsWith("right");

createRoot(document.getElementById("app")!).render(
  mode === "Modal" ? <Modal open onClose={close} size="sm"><Modal.Header>{title}</Modal.Header><Modal.Body>Dialog content</Modal.Body></Modal>
    : mode === "Drawer" ? <Drawer open onClose={close} size="sm"><Drawer.Header>{title}</Drawer.Header><Drawer.Body>Drawer content</Drawer.Body></Drawer>
      : mode === "MobileMenu" ? <MobileMenu.Flyout open onClose={close} title={title}>Menu content</MobileMenu.Flyout>
        : <Tooltip delay={0} placement={placement} className={horizontal ? "w-40" : "w-64"} content={<div className="h-24">Anchor description</div>}>
          <button id="anchor" style={{ position: "fixed", left: Number(query.get("x")), top: Number(query.get("y")), width: 24, height: 24 }}>A</button>
        </Tooltip>,
);
