import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import {
  addColorToHistory,
  formatColor,
  type ColorFormat,
} from "../../../browser/temoto-chrome/src/color-utils.ts";
import {
  clampPlaybackSpeed,
  SPEED_PRESETS,
} from "../../../browser/temoto-chrome/src/video-speed.ts";

export function Icon({ name }: { name: string }) {
  return (
    <svg width="20" height="20" fill="currentColor" aria-hidden="true">
      <use href={`/tools/icons.svg#${name}`} />
    </svg>
  );
}

export function Row({ icon, children, ...button }: { icon: string } & ComponentProps<"button">) {
  return (
    <button className="row" type="button" {...button}>
      <span className="icon">
        <Icon name={icon} />
      </span>
      <span className="label">{children}</span>
    </button>
  );
}

function Failure({ message }: { message: string }) {
  return message ? (
    <p className="note" role="alert">
      {message}
    </p>
  ) : null;
}

const samples = [
  "#4B4B4B",
  "#F4F4F2",
  "#080808",
  "#C7B5FA",
  "#62625E",
  "#D8CFFA",
  "#9974F8",
  "#E8EAED",
];

export function ColorDemo() {
  const [selected, setSelected] = useState(samples[0]);
  const [format, setFormat] = useState<ColorFormat>("hex");
  const [picking, setPicking] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [error, setError] = useState("");
  const value = formatColor(selected, format);
  function pick(color: string) {
    setSelected(color);
    setRecent((previous) => addColorToHistory(previous, color));
    setPicking(false);
  }
  async function copy() {
    setError("");
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Clipboard unavailable. Select and copy the value instead.");
    }
  }
  return (
    <>
      <Failure message={error} />
      <div className="swatch" style={{ background: selected }} aria-hidden="true" />
      <div className="cols" role="group" aria-label="Color format">
        {(["hex", "rgb", "hsl"] as const).map((item) => (
          <button key={item} aria-pressed={format === item} onClick={() => setFormat(item)}>
            {item.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="row">
        <output className="label">{value}</output>
        <button
          className="icon"
          onClick={() => void copy()}
          aria-label="Copy value"
          title="Copy value"
        >
          <Icon name="copy" />
        </button>
      </div>
      <Row icon="eyedropper" aria-expanded={picking} onClick={() => setPicking(!picking)}>
        {picking ? "Cancel" : "Pick a color"}
      </Row>
      {picking ? (
        <div className="cols swatches" role="group" aria-label="Sample colors">
          {samples.map((color) => (
            <button
              key={color}
              aria-label={`Pick ${color}`}
              title={color}
              style={{ "--swatch": color } as CSSProperties}
              onClick={() => pick(color)}
            />
          ))}
        </div>
      ) : recent.length > 0 ? (
        <div className="cols swatches" role="group" aria-label="Recent colors">
          {recent.map((color) => (
            <button
              key={color}
              aria-label={`Select ${color}`}
              aria-pressed={selected === color}
              title={color}
              style={{ "--swatch": color } as CSSProperties}
              onClick={() => setSelected(color)}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}

type Capture = { blob: Blob; url: string; width: number; height: number };

export function ScreenshotDemo() {
  const [capture, setCapture] = useState<Capture | null>(null);
  const [fit, setFit] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      if (capture) URL.revokeObjectURL(capture.url);
    },
    [capture],
  );
  async function take(fullPage: boolean) {
    setError("");
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = fullPage ? 840 : 360;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.fillStyle = "#f4f4f2";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#e8eaed";
      context.fillRect(0, 0, 640, 220);
      context.fillStyle = "#080808";
      context.font = "bold 28px Arial";
      context.fillText("temoto", 32, 50);
      context.font = "bold 48px Arial";
      context.fillText("Less friction.", 32, 126);
      context.fillText("More doing.", 32, 180);
      context.font = "20px Arial";
      for (let y = 270; y < canvas.height; y += 140) {
        context.fillStyle = "#080808";
        context.fillText(
          y === 270 ? "A sample page, captured." : "A little more room to explore.",
          32,
          y,
        );
        context.fillStyle = "#c7c7c3";
        context.fillRect(32, y + 25, 576, 2);
        context.fillRect(32, y + 44, 410, 2);
      }
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (result) => (result ? resolve(result) : reject(new Error("PNG unavailable"))),
          "image/png",
        ),
      );
      setFit(true);
      setCapture({
        blob,
        url: URL.createObjectURL(blob),
        width: canvas.width,
        height: canvas.height,
      });
    } catch {
      setError("Could not create the sample image. Try again.");
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    if (!capture) return;
    setError("");
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": capture.blob })]);
    } catch {
      setError("Image copy unavailable. Save the PNG instead.");
    }
  }
  return (
    <>
      <Failure message={error} />
      {capture ? (
        <>
          <div className="row">
            <span className="label">
              Sample page
              <span className="meta">{`${capture.width} × ${capture.height} px`}</span>
            </span>
            <button
              className="icon"
              aria-label="Close"
              title="Close"
              onClick={() => {
                setCapture(null);
                setError("");
              }}
            >
              <Icon name="x" />
            </button>
          </div>
          <div className="cols">
            <button aria-pressed={fit} onClick={() => setFit(true)}>
              Fit
            </button>
            <button aria-pressed={!fit} onClick={() => setFit(false)}>
              100%
            </button>
            <button onClick={() => void copy()}>Copy</button>
            <a href={capture.url} download="temoto-demo.png">
              Save PNG
            </a>
          </div>
          <div className="stage">
            <img
              src={capture.url}
              alt="Captured sample page"
              width={capture.width}
              height={capture.height}
              style={{ maxWidth: fit ? "100%" : "none" }}
            />
          </div>
        </>
      ) : (
        <>
          <Row icon="camera" disabled={busy} onClick={() => void take(false)}>
            Visible area
          </Row>
          <Row icon="arrows-out-line-vertical" disabled={busy} onClick={() => void take(true)}>
            Full page
          </Row>
          <p className="note">Capture a sample page and try the preview.</p>
        </>
      )}
    </>
  );
}

export function VideoDemo({
  speed,
  onSpeedChange,
  active,
}: {
  speed: number;
  onSpeedChange: (speed: number) => void;
  active: boolean;
}) {
  const [paused, setPaused] = useState(false);
  const playhead = useRef<HTMLSpanElement>(null);
  const change = (value: number) => onSpeedChange(clampPlaybackSpeed(value));
  // Changing the CSS duration would make the playhead jump. Showing the tool again starts a new animation.
  useEffect(() => {
    for (const animation of playhead.current?.getAnimations() ?? []) animation.playbackRate = speed;
  }, [speed, active]);
  return (
    <>
      <output className="display" aria-live="polite">
        {speed}×
      </output>
      <div className="cols" role="group" aria-label="Playback speed presets">
        {SPEED_PRESETS.map((value) => (
          <button key={value} aria-pressed={speed === value} onClick={() => change(value)}>
            {value}×
          </button>
        ))}
      </div>
      <div className="cols" role="group" aria-label="Adjust playback speed">
        <button onClick={() => change(speed - 0.05)} aria-label="Decrease speed by 0.05">
          −0.05
        </button>
        <button onClick={() => change(speed + 0.05)} aria-label="Increase speed by 0.05">
          +0.05
        </button>
      </div>
      <div className="cols keys" role="group" aria-label="Keyboard shortcuts">
        <span className="meta">
          <kbd>S</kbd>−0.25
        </span>
        <span className="meta">
          <kbd>G</kbd>1 ↔ 1.5×
        </span>
        <span className="meta">
          <kbd>D</kbd>+0.25
        </span>
      </div>
      <div className="row sample-video">
        <button
          className="icon"
          aria-label={paused ? "Play sample animation" : "Pause sample animation"}
          onClick={() => setPaused(!paused)}
        >
          <Icon name={paused ? "play" : "pause"} />
        </button>
        <span className="label" aria-hidden="true">
          <span ref={playhead} style={{ animationPlayState: paused ? "paused" : "running" }} />
        </span>
      </div>
    </>
  );
}
