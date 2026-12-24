import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ButtonHTMLAttributes, CSSProperties } from "react";
import {
  ArrowLeft,
  ArrowsOutLineVertical,
  Camera,
  Copy,
  Eyedropper,
  Scan,
  Gauge,
  X,
} from "@phosphor-icons/react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  captureFullPage,
  captureVisible,
  detectPage,
  refreshPage,
  getSettings,
  isExtensionRuntime,
  pickColor,
  saveSettings,
  setVideoSpeed,
} from "./extension-api.ts";
import type {
  ExtensionSettings,
  PageInfo,
} from "./extension-api.ts";
import { planFullPageFrames } from "./capture-plan.ts";
import { isPageToolAvailable } from "./url-utils.ts";
import {
  clampPlaybackSpeed,
  speedFromShortcut,
  SPEED_PRESETS,
} from "./video-speed.ts";
import { formatColor, addColorToHistory } from "./color-utils.ts";
import type { ColorFormat } from "./color-utils.ts";
import { localizeError, t } from "./i18n.ts";

const TOOL_TITLES = {
  color: t("Color Picker"),
  screenshot: t("Screenshot"),
  speed: t("Video Speed"),
};

type ToolId = keyof typeof TOOL_TITLES;
type CaptureKind = "visible" | "full";

function errorMessage(error: unknown, fallback: string): string {
  return localizeError(error, fallback);
}

function Mark() {
  const panelClip = useId();
  return (
    <svg width="20" height="20" viewBox="0 0 128 128" fill="var(--ink)" stroke="var(--paper)" aria-hidden="true">
      <defs><clipPath id={panelClip}><rect x="8" y="8" width="112" height="112" rx="20" /></clipPath></defs>
      <rect x="12" y="12" width="104" height="104" rx="16" stroke="none" />
      <path d="M8 42H120 M64 42V120" fill="none" strokeWidth="7" clipPath={`url(#${panelClip})`} />
      <rect x="12" y="12" width="104" height="104" rx="16" fill="none" strokeWidth="8" />
    </svg>
  );
}

function Row({ icon: Icon, children, ...button }: { icon: PhosphorIcon } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className="row" type="button" {...button}>
      <span className="icon"><Icon size={20} aria-hidden="true" /></span>
      <span className="label">{children}</span>
    </button>
  );
}

function SpeedControl({ speed, onChange }: {
  speed: number;
  onChange: (speed: number) => void | Promise<void>;
}) {
  const update = (value: number) => onChange(clampPlaybackSpeed(value));
  return (
    <>
      <div className="display">{speed}×</div>
      <div className="cols" role="group" aria-label={t("Playback speed presets")}>
        {SPEED_PRESETS.map((value) => (
          <button key={value} type="button" aria-pressed={speed === value} onClick={() => update(value)}>
            {value}×
          </button>
        ))}
      </div>
      <div className="cols" role="group" aria-label={t("Adjust playback speed")}>
        <button type="button" onClick={() => update(speed - 0.05)} aria-label={t("Decrease speed by 0.05")}>−0.05</button>
        <button type="button" onClick={() => update(speed + 0.05)} aria-label={t("Increase speed by 0.05")}>+0.05</button>
      </div>
      <div className="cols keys" role="group" aria-label={t("Keyboard shortcuts")}>
        <span className="meta"><kbd>S</kbd>−0.25</span>
        <span className="meta"><kbd>G</kbd>1 ↔ 1.5×</span>
        <span className="meta"><kbd>D</kbd>+0.25</span>
      </div>
    </>
  );
}

function ScreenshotPanel({ onError }: { onError: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const run = async (kind: CaptureKind) => {
    onError("");
    setBusy(true);
    try {
      const result = kind === "full" ? await captureFullPage() : await captureVisible();
      if (!result?.ok) throw new Error(t(result?.error || "Could not capture this page"));
    } catch (error) {
      onError(errorMessage(error, t("Could not capture this page")));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Row icon={Camera} disabled={busy} onClick={() => run("visible")}>{t("Visible area")}</Row>
      <Row icon={ArrowsOutLineVertical} disabled={busy} onClick={() => run("full")}>{t("Full page")}</Row>
      {busy && <p className="note" role="status">{t("Capturing… Keep the page active.")}</p>}
    </>
  );
}

function ColorPanel({ settings, onChange, onError }: {
  settings: ExtensionSettings;
  onChange: (settings: Partial<ExtensionSettings>) => void;
  onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const value = formatColor(settings.lastColor, settings.colorFormat);
  const copy = async (color = settings.lastColor) => {
    onError("");
    try {
      if (!navigator.clipboard?.writeText) throw new Error(t("Clipboard is unavailable"));
      const text = formatColor(color, settings.colorFormat);
      await navigator.clipboard.writeText(text);
    } catch {
      onError(t("Could not copy. Please try again."));
    }
  };
  const changeFormat = async (colorFormat: ColorFormat) => {
    if (busy) return;
    onError("");
    setBusy(true);
    try {
      await saveSettings({ colorFormat });
      onChange({ colorFormat });
    } catch (error) { onError(errorMessage(error, t("Could not save settings"))); }
    finally { setBusy(false); }
  };
  const pick = async () => {
    if (busy) return;
    onError("");
    setBusy(true);
    try {
      const color = await pickColor();
      const colorHistory = addColorToHistory(settings.colorHistory, color);
      onChange({ lastColor: color, colorHistory });
      await saveSettings({ lastColor: color, colorHistory });
      await copy(color);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        onError(errorMessage(error, t("Could not pick a color")));
      }
    } finally { setBusy(false); }
  };
  const selectColor = async (color: string) => {
    onError("");
    onChange({ lastColor: color });
    try { await saveSettings({ lastColor: color }); }
    catch (error) { onError(errorMessage(error, t("Could not save settings"))); }
  };
  return <>
    <div className="swatch" style={{ background: settings.lastColor }} aria-hidden="true" />
    <div className="cols" role="group" aria-label={t("Color format")}>
      {(["hex", "rgb", "hsl"] as const).map((format) => <button key={format} type="button" aria-pressed={settings.colorFormat === format} onClick={() => changeFormat(format)} disabled={busy}>{format.toUpperCase()}</button>)}
    </div>
    <div className="row">
      <span className="label">{value}</span>
      <button className="icon" type="button" onClick={() => copy()} disabled={busy} aria-label={t("Copy value")} title={t("Copy value")}><Copy size={20} aria-hidden="true" /></button>
    </div>
    <Row icon={Eyedropper} onClick={pick} disabled={busy}>{t("Pick a color")}</Row>
    {settings.colorHistory.length > 0 && <div className="cols swatches" role="group" aria-label={t("Recent colors")}>
      {settings.colorHistory.map((color) => <button key={color} type="button" style={{ "--swatch": color } as CSSProperties} aria-label={t("Select {color}", { color })} title={color} aria-pressed={settings.lastColor === color} onClick={() => selectColor(color)} disabled={busy} />)}
    </div>}
  </>;
}

function PopupApp() {
  const [detecting, setDetecting] = useState(true);
  const [page, setPage] = useState<PageInfo>({ hostname: t("Current page"), origin: "", url: "", videoCount: 0, playbackRate: 1 });
  const [settings, setSettings] = useState<ExtensionSettings>({ lastColor: "#9974F8", colorHistory: [], colorFormat: "hex" });
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [error, setError] = useState("");
  const speedQueue = useRef<number | null>(null);
  const applyingSpeed = useRef(false);
  const mounted = useRef(true);
  const refreshSequence = useRef(0);
  const toolSession = useRef(0);
  const onToolError = useMemo(() => {
    const session = toolSession.current;
    return (message: string) => {
      if (mounted.current && session === toolSession.current) setError(message);
    };
  }, [activeTool]);

  const refresh = useCallback(async () => {
    const sequence = ++refreshSequence.current;
    const next = await refreshPage();
    if (mounted.current && sequence === refreshSequence.current) setPage(next);
    return next;
  }, []);

  useEffect(() => {
    mounted.current = true;
    let disposed = false;
    const initialSequence = ++refreshSequence.current;
    const initialSession = toolSession.current;
    Promise.allSettled([detectPage(), getSettings()]).then(([pageResult, settingsResult]) => {
      if (disposed) return;
      setDetecting(false);
      if (pageResult.status === "fulfilled" && initialSequence === refreshSequence.current) setPage(pageResult.value);
      if (settingsResult.status === "fulfilled") setSettings(settingsResult.value);
      // Passive page detection can fail on Chrome-owned pages; unavailable tools stay disabled.
      if (settingsResult.status === "rejected" && initialSession === toolSession.current) setError(t("Could not load settings"));
    });
    let timer: number | undefined;
    const onMessage = (message: { type?: string }, sender: chrome.runtime.MessageSender) => {
      if (message.type !== "VIDEO_STATE_CHANGED" || !sender.tab?.active) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { refresh().catch(() => {}); }, 80);
    };
    if (isExtensionRuntime()) chrome.runtime.onMessage.addListener(onMessage);
    return () => {
      disposed = true;
      mounted.current = false;
      window.clearTimeout(timer);
      if (isExtensionRuntime()) chrome.runtime.onMessage.removeListener(onMessage);
    };
  }, [refresh]);

  const updateSpeed = useCallback(async (value: number) => {
    const session = toolSession.current;
    setError("");
    speedQueue.current = value;
    if (applyingSpeed.current) return;
    applyingSpeed.current = true;
    try {
      while (speedQueue.current !== null) {
        const next = speedQueue.current;
        speedQueue.current = null;
        const result = await setVideoSpeed(next);
        if (!result.ok) throw new Error(result.error || t("Could not update playback speed"));
        if (isExtensionRuntime()) await refresh();
        else setPage((current) => ({ ...current, playbackRate: next }));
      }
    } catch (error) {
      speedQueue.current = null;
      if (mounted.current && session === toolSession.current) setError(errorMessage(error, t("Could not update playback speed")));
      await refresh().catch(() => {});
    } finally {
      applyingSpeed.current = false;
    }
  }, [refresh]);

  useEffect(() => {
    if (activeTool !== "speed") return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || "")) return;
      const nextSpeed = speedFromShortcut(event.key, page.playbackRate);
      if (nextSpeed === null || !page.videoCount) return;
      event.preventDefault();
      updateSpeed(nextSpeed);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTool, page.playbackRate, page.videoCount, updateSpeed]);

  const openTool = (tool: ToolId | null) => {
    toolSession.current += 1;
    setError("");
    setActiveTool(tool);
  };

  const unavailable = (tool: string) => detecting || isPageToolAvailable(tool, page) ? {} : { disabled: true, title: t("Unavailable on this page") };
  const speedMeta = page.videoCount ? `${page.playbackRate}×` : t("No video");

  return <main className="panel rows">
    {activeTool ? <header className="row">
      <button className="icon" type="button" aria-label={t("Back to tools")} title={t("Back to tools")} onClick={() => openTool(null)}><ArrowLeft size={20} aria-hidden="true" /></button>
      <strong className="label">{TOOL_TITLES[activeTool]}</strong>
    </header> : <header className="row brand">
      <span className="icon"><Mark /></span>
      <strong className="label">temoto</strong>
    </header>}
    {error && <p className="note" role="alert">{error}</p>}
    {activeTool === "color" && <ColorPanel settings={settings} onChange={(update) => setSettings((current) => ({ ...current, ...update }))} onError={onToolError} />}
    {activeTool === "screenshot" && <ScreenshotPanel onError={onToolError} />}
    {activeTool === "speed" && (page.videoCount ? <SpeedControl speed={page.playbackRate} onChange={updateSpeed} /> : <p className="note">{t("No video found on this page.")}</p>)}
    {!activeTool && <section className="rows" aria-label={t("Developer tools")}>
      <Row icon={Eyedropper} onClick={() => openTool("color")}>{TOOL_TITLES.color}</Row>
      <Row icon={Scan} onClick={() => openTool("screenshot")} {...unavailable("screenshot")}>{TOOL_TITLES.screenshot}</Row>
      <Row icon={Gauge} onClick={() => openTool("speed")} {...unavailable("speed")}>{TOOL_TITLES.speed}{isPageToolAvailable("speed", page) && <span className="meta">{speedMeta}</span>}</Row>
    </section>}
  </main>;
}

interface CaptureRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface CaptureViewport {
  width: number;
  height: number;
}

interface FullPageCapture {
  type: "fullPage";
  frames: Array<{ dataUrl: string; scrollY: number }>;
  viewport: CaptureViewport;
  document: { height: number };
}

interface SingleCapture {
  type: "single";
  dataUrl: string;
  viewport: CaptureViewport;
  rect?: CaptureRect;
}

type PendingCapture = FullPageCapture | SingleCapture;

interface CaptureStoreModule {
  loadPendingCapture(id: string): Promise<PendingCapture | null>;
  clearPendingCapture(id: string): Promise<void>;
}

function loadCaptureImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(t("Could not load the capture.")));
    image.src = dataUrl;
  });
}

function CaptureApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState(t("Loading capture…"));
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState<"fit" | "actual">("fit");
  const [dimensions, setDimensions] = useState("");

  useEffect(() => {
    if (!isExtensionRuntime()) {
      setStatus(t("Capture from the installed extension to preview it here."));
      return;
    }
    let cancelled = false;
    const renderCapture = async () => {
      const captureStore = await import(/* @vite-ignore */ chrome.runtime.getURL("capture-store.js")) as CaptureStoreModule;
      const id = new URLSearchParams(location.search).get("id");
      const pendingCapture = id ? await captureStore.loadPendingCapture(id) : null;
      if (!pendingCapture) {
        setStatus(t("No capture found."));
        return;
      }

      try {
        const canvas = canvasRef.current;
        if (pendingCapture.type === "fullPage") {
          const images = await Promise.all(pendingCapture.frames.map((frame) => loadCaptureImage(frame.dataUrl)));
          if (cancelled || !canvas || !images.length) return;
          const scaleY = images[0].naturalHeight / pendingCapture.viewport.height;
          const { renderFrames } = planFullPageFrames(pendingCapture.frames);
          const outputHeight = Math.round(pendingCapture.document.height * scaleY);
          if (outputHeight > 32000) throw new Error(t("This page is too tall to export as one PNG."));
          canvas.width = images[0].naturalWidth;
          canvas.height = outputHeight;
          const context = canvas.getContext("2d");
          if (!context) throw new Error(t("Could not prepare the capture canvas."));
          renderFrames.forEach(({ index, outputY }) => {
            context.drawImage(images[index], 0, Math.round(outputY * scaleY));
          });
        } else {
          const image = await loadCaptureImage(pendingCapture.dataUrl);
          if (cancelled || !canvas) return;
          const rect = pendingCapture.rect;
          if (rect) {
            const scaleX = image.naturalWidth / pendingCapture.viewport.width;
            const scaleY = image.naturalHeight / pendingCapture.viewport.height;
            canvas.width = Math.round(rect.width * scaleX);
            canvas.height = Math.round(rect.height * scaleY);
            const context = canvas.getContext("2d");
            if (!context) throw new Error(t("Could not prepare the capture canvas."));
            context.drawImage(image, rect.x * scaleX, rect.y * scaleY, rect.width * scaleX, rect.height * scaleY, 0, 0, canvas.width, canvas.height);
          } else {
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext("2d");
            if (!context) throw new Error(t("Could not prepare the capture canvas."));
            context.drawImage(image, 0, 0);
          }
        }
        if (!cancelled) {
          setDimensions(String(canvas.width) + " × " + String(canvas.height) + " px");
          setReady(true);
          setStatus("");
        }
      } catch (error) {
        if (!cancelled) setStatus(errorMessage(error, t("Could not load the capture.")));
      }
    };

    renderCapture().catch((error) => {
      if (!cancelled) setStatus(errorMessage(error, t("Could not load the capture.")));
    });
    return () => { cancelled = true; };
  }, []);

  const toBlob = () => new Promise<Blob>((resolve, reject) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      reject(new Error(t("Capture canvas is unavailable")));
      return;
    }
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error(t("Could not create a PNG"))), "image/png");
  });
  const exportCapture = async (kind: "copy" | "download") => {
    if (busy) return;
    setStatus("");
    setBusy(true);
    try {
      const blob = await toBlob();
      if (kind === "copy") {
        if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error(t("Clipboard is unavailable"));
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      } else {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "temoto-" + new Date().toISOString().replace(/[:.]/g, "-") + ".png";
        anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
    } catch { setStatus(t("Could not export the capture. Please try again.")); }
    finally { setBusy(false); }
  };
  const close = async () => {
    try {
      if (isExtensionRuntime()) {
        const id = new URLSearchParams(location.search).get("id");
        if (id) {
          const store = await import(/* @vite-ignore */ chrome.runtime.getURL("capture-store.js")) as CaptureStoreModule;
          await store.clearPendingCapture(id);
        }
      }
      window.close();
    } catch (error) { setStatus(errorMessage(error, t("Could not close capture"))); }
  };

  return (
    <main className="panel rows capture">
      <header className="row brand">
        <span className="icon"><Mark /></span>
        <strong className="label">temoto<span className="meta">{dimensions}</span></strong>
        <div className="cols">
          <button type="button" aria-pressed={zoom === "fit"} onClick={() => setZoom("fit")}>{t("Fit")}</button>
          <button type="button" aria-pressed={zoom === "actual"} onClick={() => setZoom("actual")}>100%</button>
          <button type="button" disabled={!ready || busy} onClick={() => exportCapture("copy")}>{t("Copy")}</button>
          <button type="button" disabled={!ready || busy} onClick={() => exportCapture("download")}>{t("Save PNG")}</button>
        </div>
        <button className="icon" type="button" aria-label={t("Close")} title={t("Close")} onClick={close}><X size={20} aria-hidden="true" /></button>
      </header>
      {status && <p className="note" role={ready ? "alert" : "status"}>{status}</p>}
      <div className="stage"><canvas ref={canvasRef} hidden={!ready} style={{ maxWidth: zoom === "fit" ? "100%" : "none" }} /></div>
    </main>
  );
}

export function App({ surface = "popup" }: { surface?: string }) {
  return surface === "capture" ? <CaptureApp /> : <PopupApp />;
}
