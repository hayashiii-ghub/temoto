import { useRef, useState } from "react";
import { speedFromShortcut } from "../../../browser/temoto-chrome/src/video-speed.ts";
import { ColorDemo, Icon, Row, ScreenshotDemo, VideoDemo } from "./tool-demos";

const tools = [
  { label: "Color Picker", icon: "eyedropper" },
  { label: "Screenshot", icon: "scan" },
  { label: "Video Speed", icon: "gauge" },
] as const;

export function LauncherPreview({ brandMarkUrl }: { brandMarkUrl: string }) {
  const [active, setActive] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1.5);
  const launcherButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const backButton = useRef<HTMLButtonElement>(null);
  function close() {
    const previous = active;
    setActive(null);
    requestAnimationFrame(() => previous !== null && launcherButtons.current[previous]?.focus());
  }
  return (
    <div
      className="panel rows launcher"
      role="group"
      aria-label="temoto’s three tools"
      aria-describedby="demo-note"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        const nextSpeed = active === 2 ? speedFromShortcut(event.key, speed) : null;
        if (event.key === "Escape" && active !== null) close();
        else if (nextSpeed !== null) setSpeed(nextSpeed);
        else return;
        event.preventDefault();
      }}
    >
      {active === null ? (
        <p className="row brand">
          <span className="icon">
            <img src={brandMarkUrl} alt="" width={20} height={20} />
          </span>
          <strong className="label">temoto</strong>
        </p>
      ) : (
        <div className="row">
          <button
            ref={backButton}
            className="icon"
            onClick={close}
            aria-label="Back to tools"
            title="Back to tools"
          >
            <Icon name="arrow-left" />
          </button>
          <h2 className="label">{tools[active].label}</h2>
        </div>
      )}
      <ul className="rows" hidden={active !== null}>
        {tools.map((tool, index) => (
          <li key={tool.label}>
            <Row
              icon={tool.icon}
              ref={(element) => {
                launcherButtons.current[index] = element;
              }}
              onClick={() => {
                setActive(index);
                requestAnimationFrame(() => backButton.current?.focus());
              }}
            >
              {tool.label}
              {index === 2 && <span className="meta">{`${speed}×`}</span>}
            </Row>
          </li>
        ))}
      </ul>
      <section className="rows" aria-label="Color Picker demo" hidden={active !== 0}>
        <ColorDemo />
      </section>
      <section className="rows" aria-label="Screenshot demo" hidden={active !== 1}>
        <ScreenshotDemo />
      </section>
      <section className="rows" aria-label="Video Speed demo" hidden={active !== 2}>
        <VideoDemo speed={speed} onSpeedChange={setSpeed} active={active === 2} />
      </section>
    </div>
  );
}
