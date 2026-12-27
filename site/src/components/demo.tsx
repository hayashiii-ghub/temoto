import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import {
  addColorToHistory,
  formatColor,
  type ColorFormat,
} from "../../../browser/temoto-chrome/src/color-utils.ts";
import {
  MAX_PLAYBACK_SPEED,
  MIN_PLAYBACK_SPEED,
  SPEED_PRESETS,
  speedFromShortcut,
} from "../../../browser/temoto-chrome/src/video-speed.ts";

declare global {
  interface Window {
    EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> };
  }
}

const tools = [
  { id: "color", label: "Color Picker", icon: "eyedropper" },
  { id: "screenshot", label: "Screenshot", icon: "camera" },
  { id: "speed", label: "Video Speed", icon: "speed" },
] as const;
type Tool = (typeof tools)[number]["id"];
type Capture = { blob: Blob; url: string; width: number; height: number };

// The colors of Chrome's own icon.
const samples = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];
// The sample page is an ordinary one in grays, so that the popup stands out: a video, a title and text.
const text = [44, 66, 62, 36, 0, 62, 66, 58, 65, 24, 0, 66, 61, 64, 48, 0, 60, 66, 63, 30];
const swatch = (color: string) => ({ "--swatch": color }) as CSSProperties;

function Icon({ name }: { name: string }) {
  return (
    <svg width="20" height="20" fill="currentColor" aria-hidden="true">
      <use href={`/tools/icons.svg#${name}`} />
    </svg>
  );
}

function IconButton({
  icon,
  label,
  children,
  ...button
}: { icon: string; label: string } & ComponentProps<"button">) {
  return (
    <button className="icon" type="button" aria-label={label} title={label} {...button}>
      <Icon name={icon} />
      {children}
    </button>
  );
}

function Segments<Value extends string | number>({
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
    <div className="segments" role="group" aria-label={label}>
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
      <div className="line">
        <strong>Screenshot</strong>
        <small>{size}</small>
        <Segments
          label="Zoom"
          value={zoom}
          options={[
            ["fit", "Fit"],
            ["actual", "100%"],
          ]}
          onChange={setZoom}
        />
        <IconButton icon="copy" label="Copy" onClick={() => void copy()} />
        <a
          className="icon"
          href={capture.url}
          download="temoto-demo.png"
          aria-label="Save PNG"
          title="Save PNG"
        >
          <Icon name="download" />
        </a>
        <IconButton icon="close" label="Close" autoFocus onClick={onClose} />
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
  const [error, setError] = useState("");
  const [color, setColor] = useState(samples[0]);
  const [recent, setRecent] = useState(samples);
  const [format, setFormat] = useState<ColorFormat>("hex");
  const [speed, setSpeed] = useState(1.5);
  const [capture, setCapture] = useState<Capture | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const screenshotButton = useRef<HTMLButtonElement>(null);
  const value = formatColor(color, format);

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
  }
  const step = (key: string) => setSpeed((current) => speedFromShortcut(key, current) ?? current);

  async function pick() {
    setError("");
    try {
      // Browsers without Chrome's eyedropper move on to the next sample.
      const picked = window.EyeDropper
        ? (await new window.EyeDropper().open()).sRGBHex.toUpperCase()
        : samples[(samples.indexOf(color) + 1) % samples.length];
      setColor(picked);
      setRecent((colors) => addColorToHistory(colors, picked));
    } catch {
      // Esc keeps the colors as they are.
    }
  }
  async function copyColor() {
    setError("");
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Could not copy. Please try again.");
    }
  }
  async function take(fullPage: boolean) {
    setError("");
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
  function closeCapture() {
    setCapture(null);
    requestAnimationFrame(() => screenshotButton.current?.focus());
  }

  return (
    <div
      className="panel browser"
      role="group"
      aria-label="temoto in a browser window"
      aria-describedby="demo-note"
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
          className="icon"
          type="button"
          aria-label="temoto"
          title="temoto"
          aria-expanded={open && !capture}
          onClick={() => {
            if (capture) return closeCapture();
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
          <span className="badge">{`${speed}×`}</span>
        </div>
        {text.map((width, index) => (
          <i key={index} style={{ width: `${width}%` }} />
        ))}
      </div>
      {capture && <Preview capture={capture} onClose={closeCapture} />}
      {open && !capture && (
        <div className="panel popup">
          <div className="tools" role="group" aria-label="temoto’s three tools">
            {tool && <strong>{tools.find(({ id }) => id === tool)?.label}</strong>}
            {tools.map(({ id, label, icon }) => (
              <IconButton
                key={id}
                ref={id === "screenshot" ? screenshotButton : undefined}
                icon={icon}
                label={label}
                aria-expanded={tool === id}
                onClick={() => show(tool === id ? null : id)}
              />
            ))}
          </div>
          {error && (
            <p className="note" role="alert">
              {error}
            </p>
          )}
          {tool === "color" && (
            <div className="body">
              <button
                className="swatch"
                type="button"
                style={swatch(color)}
                onClick={() => void pick()}
              >
                <span>
                  <Icon name="eyedropper" />
                  Pick a color
                </span>
              </button>
              <Segments
                label="Color format"
                value={format}
                options={[
                  ["hex", "HEX"],
                  ["rgb", "RGB"],
                  ["hsl", "HSL"],
                ]}
                onChange={setFormat}
              />
              <button
                className="value"
                type="button"
                aria-label={`Copy ${value}`}
                onClick={() => void copyColor()}
              >
                {value}
                <Icon name="copy" />
              </button>
              <div className="dots" role="group" aria-label="Recent colors">
                {recent.map((item) => (
                  <button
                    key={item}
                    className="dot"
                    type="button"
                    style={swatch(item)}
                    aria-label={`Select ${item}`}
                    title={item}
                    aria-pressed={color === item}
                    onClick={() => setColor(item)}
                  />
                ))}
              </div>
            </div>
          )}
          {tool === "screenshot" && (
            <div className="body">
              <div className="tiles">
                <button type="button" onClick={() => void take(false)}>
                  <Icon name="window" />
                  Visible area
                </button>
                <button type="button" onClick={() => void take(true)}>
                  <Icon name="full-page" />
                  Full page
                </button>
              </div>
            </div>
          )}
          {tool === "speed" && (
            <div className="body">
              <div className="stepper">
                <IconButton
                  icon="remove"
                  label="Slower by 0.25 (S)"
                  disabled={speed <= MIN_PLAYBACK_SPEED}
                  onClick={() => step("s")}
                >
                  <kbd>S</kbd>
                </IconButton>
                <div>
                  <output>
                    {speed}
                    <small>×</small>
                  </output>
                  <small>
                    <kbd>G</kbd>1 ↔ 1.5×
                  </small>
                </div>
                <IconButton
                  icon="add"
                  label="Faster by 0.25 (D)"
                  disabled={speed >= MAX_PLAYBACK_SPEED}
                  onClick={() => step("d")}
                >
                  <kbd>D</kbd>
                </IconButton>
              </div>
              <Segments
                label="Playback speed"
                value={speed}
                options={SPEED_PRESETS.map((preset) => [preset, `${preset}×`])}
                onChange={setSpeed}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
