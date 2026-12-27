import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react";
import {
  addColorToHistory,
  formatColor,
  type ColorFormat,
} from "../../../browser/temoto-chrome/src/color-utils.ts";
import {
  MAX_PLAYBACK_SPEED,
  MIN_PLAYBACK_SPEED,
  speedFromShortcut,
} from "../../../browser/temoto-chrome/src/video-speed.ts";

declare global {
  interface Window {
    EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> };
  }
}

const tools = [
  { id: "color", label: "Color Picker", icon: "eyedropper", job: "Pick a color" },
  { id: "screenshot", label: "Screenshot", icon: "camera", job: "Capture visible area" },
  { id: "speed", label: "Video Speed", icon: "speed", job: "Switch between 1× and 1.5×" },
] as const;
type Tool = (typeof tools)[number]["id"];
type Capture = { blob: Blob; url: string; width: number; height: number };

// The colors of Chrome's own icon, and four more from the same palette.
const samples = [
  "#4285F4",
  "#EA4335",
  "#FBBC04",
  "#34A853",
  "#FA7B17",
  "#24C1E0",
  "#A142F4",
  "#F439A0",
];
// The sample page is an ordinary one in grays, so that the popup stands out: a video, a title and text.
// The popup's lower edge would cut a longer second line lengthwise. The wide gap after it keeps the end of the window empty.
const text = [44, 66, 36, 0, 0, 62, 66, 58, 65, 24, 0, 66, 61, 64, 48, 0, 60, 66, 63, 30];

function Icon({ name }: { name: string }) {
  return (
    <svg width="24" height="24" fill="currentColor" aria-hidden="true">
      <use href={`/tools/icons.svg#${name}`} />
    </svg>
  );
}

function Cell({ label, ...button }: { label: string } & ComponentProps<"button">) {
  return <button type="button" aria-label={label} title={label} {...button} />;
}

function Choice<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Value;
  options: ReadonlyArray<readonly [value: Value, text: string]>;
  onChange: (value: Value) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function Preview({ capture, onClose }: { capture: Capture; onClose: () => void }) {
  const [zoom, setZoom] = useState<"fit" | "actual">("fit");
  const [error, setError] = useState("");
  const size = `${capture.width} × ${capture.height} px`;
  async function copy() {
    setError("");
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": capture.blob })]);
    } catch {
      setError("Could not copy. Save the PNG instead.");
    }
  }
  return (
    <div className="capture">
      <div className="bar">
        <span>
          <Icon name="mark" />
        </span>
        <strong>
          temoto<small>{size}</small>
        </strong>
        <Choice
          label="Zoom"
          value={zoom}
          options={[
            ["fit", "Fit"],
            ["actual", "100%"],
          ]}
          onChange={setZoom}
        />
        <button type="button" onClick={() => void copy()}>
          Copy
        </button>
        <a href={capture.url} download="temoto-demo.png">
          Save PNG
        </a>
        <Cell label="Close" autoFocus onClick={onClose}>
          <Icon name="close" />
        </Cell>
      </div>
      {error && (
        <p className="note" role="alert">
          {error}
        </p>
      )}
      <div className="stage">
        <img
          src={capture.url}
          alt="Captured sample page"
          width={capture.width}
          height={capture.height}
          style={{ maxWidth: zoom === "fit" ? "100%" : "none" }}
        />
      </div>
    </div>
  );
}

export function Demo() {
  const [open, setOpen] = useState(true);
  const [tool, setTool] = useState<Tool | null>(null);
  const [lastTool, setLastTool] = useState<Tool | null>(null);
  const [error, setError] = useState("");
  const [color, setColor] = useState(samples[0]);
  const [recent, setRecent] = useState(samples);
  const [format, setFormat] = useState<ColorFormat>("hex");
  const [speed, setSpeed] = useState(1.5);
  const [capture, setCapture] = useState<Capture | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const value = formatColor(color, format);
  const rate = `${speed}×`;

  useEffect(
    () => () => {
      if (capture) URL.revokeObjectURL(capture.url);
    },
    [capture],
  );
  // Changing the CSS duration would make the video jump.
  useEffect(() => {
    for (const animation of page.current?.getAnimations({ subtree: true }) ?? [])
      animation.playbackRate = speed;
  }, [speed]);

  function show(next: Tool | null) {
    setError("");
    setTool(next);
    if (next) setLastTool(next);
  }
  const press = (key: string) => setSpeed((current) => speedFromShortcut(key, current) ?? current);

  async function pick() {
    show("color");
    if (!window.EyeDropper) return setError("No eyedropper here. Click a color.");
    try {
      // The eyedropper can read the screen just once, as it opens, so the recent colors have to be there by then.
      await new Promise((resolve) => setTimeout(resolve, 100));
      const picked = (await new window.EyeDropper().open()).sRGBHex.toUpperCase();
      setColor(picked);
      setRecent((colors) => addColorToHistory(colors, picked));
    } catch {
      // Esc keeps the colors as they are.
    }
  }
  async function copyColor() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Could not copy. Please try again.");
    }
  }
  async function take(fullPage: boolean) {
    setLastTool("screenshot");
    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!page.current || !context) throw new Error("No canvas");
      const { x, y } = page.current.getBoundingClientRect();
      const height = fullPage ? page.current.scrollHeight : page.current.clientHeight;
      canvas.width = Math.round(page.current.clientWidth * devicePixelRatio);
      canvas.height = Math.round(height * devicePixelRatio);
      context.fillStyle = getComputedStyle(page.current).backgroundColor;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.scale(devicePixelRatio, devicePixelRatio);
      for (const part of page.current.querySelectorAll(".video, i")) {
        const box = part.getBoundingClientRect();
        const { backgroundColor, borderRadius } = getComputedStyle(part);
        context.fillStyle = backgroundColor;
        context.beginPath();
        context.roundRect(box.x - x, box.y - y, box.width, box.height, parseFloat(borderRadius));
        context.fill();
      }
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("No PNG")))),
      );
      setCapture({
        blob,
        url: URL.createObjectURL(blob),
        width: canvas.width,
        height: canvas.height,
      });
    } catch {
      setError("Could not capture this page");
    }
  }
  const jobs = { color: pick, screenshot: () => take(false), speed: () => press("g") };

  return (
    <div
      className="panel browser"
      role="group"
      aria-label="temoto in a browser window"
      onKeyDown={(event) => {
        if (tool !== "speed" || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
          return;
        const next = speedFromShortcut(event.key, speed);
        if (next === null) return;
        event.preventDefault();
        setSpeed(next);
      }}
    >
      <div className="toolbar">
        <span className="address" aria-hidden="true">
          temoto.shigoto.dev
        </span>
        <button
          type="button"
          aria-label="temoto"
          title="temoto"
          aria-expanded={open && !capture}
          onClick={() => {
            if (capture) return setCapture(null);
            show(null);
            setOpen(!open);
          }}
        >
          <img src="/temoto-mark.svg" alt="" width="16" height="16" />
        </button>
      </div>
      <div className="page" role="img" aria-label="Sample page with a video" ref={page}>
        <div className="video">
          <i data-playing={tool === "speed"} />
          <span className="badge">{rate}</span>
        </div>
        {text.map((width, index) => (
          <i key={index} style={{ width: `${width}%` }} />
        ))}
      </div>
      {capture && <Preview capture={capture} onClose={() => setCapture(null)} />}
      {open && !capture && (
        <div className="board popup" onClickCapture={() => setError("")}>
          {tool ? (
            <Cell label="Back to tools" autoFocus onClick={() => show(null)}>
              <Icon name="arrow-left" />
            </Cell>
          ) : (
            <>
              <span>
                <Icon name="mark" />
              </span>
              <strong className="name">temoto</strong>
              {tools.map(({ id, label, icon, job }) => (
                <Fragment key={id}>
                  <Cell label={job} onClick={() => void jobs[id]()}>
                    <Icon name={icon} />
                  </Cell>
                  <button
                    className="name"
                    type="button"
                    autoFocus={id === lastTool}
                    onClick={() => show(id)}
                  >
                    {label}
                  </button>
                  {id === "speed" && <output>{rate}</output>}
                </Fragment>
              ))}
            </>
          )}
          {tool === "color" && (
            <>
              <Cell className="name" label={`Copy ${value}`} onClick={() => void copyColor()}>
                {value}
                <Icon name="copy" />
              </Cell>
              <Cell label="Pick a color" onClick={() => void pick()}>
                <Icon name="eyedropper" />
              </Cell>
              <Choice
                label="Color format"
                value={format}
                options={[
                  ["hex", "HEX"],
                  ["rgb", "RGB"],
                  ["hsl", "HSL"],
                ]}
                onChange={setFormat}
              />
              <div role="group" aria-label="Recent colors">
                {recent.map((item) => (
                  <Cell
                    key={item}
                    className="swatch"
                    style={{ "--swatch": item } as CSSProperties}
                    label={`Select ${item}`}
                    title={item}
                    aria-pressed={color === item}
                    onClick={() => setColor(item)}
                  />
                ))}
              </div>
            </>
          )}
          {tool === "screenshot" && (
            <>
              <strong className="name">Screenshot</strong>
              <button className="tile" type="button" onClick={() => void take(false)}>
                <Icon name="window" />
                Visible area
              </button>
              <button className="tile" type="button" onClick={() => void take(true)}>
                <Icon name="full-page" />
                Full page
              </button>
            </>
          )}
          {tool === "speed" && (
            <>
              <strong className="name">Video Speed</strong>
              <output className="rate">{rate}</output>
              <Cell
                className="key"
                label="Slower by 0.25 (S)"
                disabled={speed <= MIN_PLAYBACK_SPEED}
                onClick={() => press("s")}
              >
                <kbd>S</kbd>−0.25
              </Cell>
              <Cell
                className="key"
                label="Switch between 1× and 1.5× (G)"
                onClick={() => press("g")}
              >
                <kbd>G</kbd>1 ↔ 1.5×
              </Cell>
              <Cell
                className="key"
                label="Faster by 0.25 (D)"
                disabled={speed >= MAX_PLAYBACK_SPEED}
                onClick={() => press("d")}
              >
                <kbd>D</kbd>+0.25
              </Cell>
            </>
          )}
          {error && (
            <p className="note" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
