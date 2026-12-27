import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import type { ButtonHTMLAttributes, CSSProperties } from "react";
import { ArrowLeft, Camera, Close, Copy, Eyedropper, FullPage, Mark, Speed, Window } from "./icons.tsx";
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
import { MAX_PLAYBACK_SPEED, MIN_PLAYBACK_SPEED, speedFromShortcut } from "./video-speed.ts";
import { COLOR_HISTORY_LIMIT, formatColor, addColorToHistory } from "./color-utils.ts";
import type { ColorFormat } from "./color-utils.ts";
import { localizeError, t } from "./i18n.ts";

// In the list, a tool's icon does its most common job at once and its name opens it.
const TOOLS = [
  { id: "color", label: t("Color Picker"), icon: Eyedropper, job: t("Pick a color") },
  { id: "screenshot", label: t("Screenshot"), icon: Camera, job: t("Capture visible area") },
  { id: "speed", label: t("Video Speed"), icon: Speed, job: t("Switch between 1× and 1.5×") },
] as const;

type ToolId = (typeof TOOLS)[number]["id"];
type CaptureKind = "visible" | "full";
type Report = (error: unknown, fallback: string) => void;

function errorMessage(error: unknown, fallback: string): string {
  return localizeError(error, fallback);
}

function Cell({ label, ...button }: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label={label} title={label} {...button} />;
}

function Choice<Value extends string>({ label, value, options, onChange }: {
  label: string;
  value: Value;
  options: ReadonlyArray<readonly [value: Value, text: string]>;
  onChange: (value: Value) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      {options.map(([option, text]) => <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>{text}</button>)}
    </div>
  );
}

// Pages can set rates such as 4/3; the badge on the video rounds them the same way.
const formatRate = (speed: number) => `${Number(speed.toPrecision(6))}×`;

function SpeedPanel({ speed, press }: { speed: number; press: (key: "s" | "g" | "d") => void }) {
  const rate = formatRate(speed);
  return (
    <>
      <strong className="name">{t("Video Speed")}</strong>
      <output className={rate.length > 5 ? "rate long" : "rate"}>{rate}</output>
      <Cell className="key" label={t("Slower by 0.25 (S)")} disabled={speed <= MIN_PLAYBACK_SPEED} onClick={() => press("s")}><kbd>S</kbd>−0.25</Cell>
      <Cell className="key" label={t("Switch between 1× and 1.5× (G)")} onClick={() => press("g")}><kbd>G</kbd>1 ↔ 1.5×</Cell>
      <Cell className="key" label={t("Faster by 0.25 (D)")} disabled={speed >= MAX_PLAYBACK_SPEED} onClick={() => press("d")}><kbd>D</kbd>+0.25</Cell>
    </>
  );
}

function ScreenshotPanel({ busy, capture }: { busy: boolean; capture: (kind: CaptureKind) => void }) {
  return (
    <>
      <strong className="name" role="status">{busy ? t("Capturing… Keep the page active.") : t("Screenshot")}</strong>
      <button className="tile" type="button" disabled={busy} onClick={() => capture("visible")}><Window />{t("Visible area")}</button>
      <button className="tile" type="button" disabled={busy} onClick={() => capture("full")}><FullPage />{t("Full page")}</button>
    </>
  );
}

function ColorPanel({ settings: { lastColor, colorHistory, colorFormat }, onChange, onCopy, onPick }: {
  settings: ExtensionSettings;
  onChange: (settings: Partial<ExtensionSettings>) => void;
  onCopy: () => void;
  onPick: () => void;
}) {
  const value = formatColor(lastColor, colorFormat);
  return (
    <>
      {value ? <Cell className="name" label={t("Copy {value}", { value })} onClick={onCopy}>{value}<Copy /></Cell> : <strong className="name">{t("Color Picker")}</strong>}
      <Cell label={t("Pick a color")} onClick={onPick}><Eyedropper /></Cell>
      <Choice label={t("Color format")} value={colorFormat} options={[["hex", "HEX"], ["rgb", "RGB"], ["hsl", "HSL"]]} onChange={(format) => onChange({ colorFormat: format })} />
      <div role="group" aria-label={t("Recent colors")}>
        {Array.from({ length: COLOR_HISTORY_LIMIT }, (_, index) => colorHistory[index] ?? index).map((color) => typeof color === "number"
          ? <span key={color} />
          : <Cell key={color} className="swatch" style={{ "--swatch": color } as CSSProperties} label={t("Select {color}", { color })} title={color} aria-pressed={lastColor === color} onClick={() => onChange({ lastColor: color })} />)}
      </div>
    </>
  );
}

async function copyColor({ lastColor, colorFormat }: ExtensionSettings) {
  try { await navigator.clipboard.writeText(formatColor(lastColor, colorFormat)); }
  catch { throw new Error(t("Could not copy. Please try again.")); }
}

function PopupApp() {
  const [detecting, setDetecting] = useState(true);
  const [page, setPage] = useState<PageInfo>({ hostname: t("Current page"), origin: "", url: "", videoCount: 0, playbackRate: 1 });
  const [settings, setSettings] = useState<ExtensionSettings>({ lastColor: "", colorHistory: [], colorFormat: "hex" });
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [lastTool, setLastTool] = useState<ToolId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const speedQueue = useRef<number | null>(null);
  const applyingSpeed = useRef(false);
  const mounted = useRef(true);
  const refreshSequence = useRef(0);
  const toolSession = useRef(0);
  const picking = useRef(false);

  // Clears the last error. Errors that arrive after the user has moved to another tool are dropped.
  const begin = useCallback((): Report => {
    const session = toolSession.current;
    setError("");
    return (error, fallback) => {
      if (mounted.current && session === toolSession.current) setError(errorMessage(error, fallback));
    };
  }, []);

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
      timer = window.setTimeout(() => { if (!applyingSpeed.current) refresh().catch(() => {}); }, 80);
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
    const report = begin();
    // Showing the new speed at once lets quick presses of − and + build on each other.
    refreshSequence.current += 1;
    setPage((current) => ({ ...current, playbackRate: value }));
    speedQueue.current = value;
    if (applyingSpeed.current) return;
    applyingSpeed.current = true;
    try {
      while (speedQueue.current !== null) {
        const next = speedQueue.current;
        speedQueue.current = null;
        const result = await setVideoSpeed(next);
        if (!result.ok) throw new Error(result.error || t("Could not update playback speed"));
      }
    } catch (error) {
      speedQueue.current = null;
      report(error, t("Could not update playback speed"));
    } finally {
      applyingSpeed.current = false;
    }
    if (isExtensionRuntime()) await refresh().catch(() => {});
  }, [begin, refresh]);

  useEffect(() => {
    if (activeTool !== "speed" || !page.videoCount) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const nextSpeed = speedFromShortcut(event.key, page.playbackRate);
      if (nextSpeed === null) return;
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
    if (tool) setLastTool(tool);
  };

  const press = (key: "s" | "g" | "d") => updateSpeed(speedFromShortcut(key, page.playbackRate) ?? page.playbackRate);

  const capture = async (kind: CaptureKind) => {
    const report = begin();
    setBusy(true);
    try {
      const result = kind === "full" ? await captureFullPage() : await captureVisible();
      if (!result?.ok) throw new Error(t(result?.error || "Could not capture this page"));
    } catch (error) {
      report(error, t("Could not capture this page"));
    } finally {
      setBusy(false);
    }
  };

  const changeSettings = async (update: Partial<ExtensionSettings>) => {
    const report = begin();
    setSettings((current) => ({ ...current, ...update }));
    try { await saveSettings(update); }
    catch (error) { report(error, t("Could not save settings")); }
  };

  const copy = async () => {
    const report = begin();
    try { await copyColor(settings); }
    catch (error) { report(error, t("Could not copy. Please try again.")); }
  };

  const pick = async () => {
    if (picking.current) return;
    picking.current = true;
    openTool("color");
    const report = begin();
    try {
      // The eyedropper can read the screen just once, as it opens, so the recent colors have to be there by then.
      await new Promise((resolve) => setTimeout(resolve, 100));
      const lastColor = await pickColor();
      // The icon can be pressed before the saved colors have loaded, so they are read here.
      const saved = await getSettings();
      const next = { ...saved, lastColor, colorHistory: addColorToHistory(saved.colorHistory, lastColor) };
      setSettings(next);
      await saveSettings(next);
      await copyColor(next);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) report(error, t("Could not pick a color"));
    } finally {
      picking.current = false;
    }
  };

  const unavailable = (id: ToolId) => {
    if (detecting) return "";
    if (!isPageToolAvailable(id, page)) return t("unavailable on this page");
    return id === "speed" && !page.videoCount ? t("no video on this page") : "";
  };
  const jobs = { color: pick, screenshot: () => capture("visible"), speed: () => press("g") };
  const shown = activeTool === "speed" && !page.videoCount ? null : activeTool;

  return (
    <main className="panel board">
      {shown ? <Cell label={t("Back to tools")} autoFocus onClick={() => openTool(null)}><ArrowLeft /></Cell> : <span><Mark /></span>}
      {!shown && <strong className="name">temoto</strong>}
      {!shown && TOOLS.map(({ id, label, icon: Icon, job }) => {
        const reason = unavailable(id);
        const off = reason ? { disabled: true, title: `${label}: ${reason}` } : {};
        return (
          <Fragment key={id}>
            <Cell label={job} disabled={id === "screenshot" && busy} onClick={jobs[id]} {...off}><Icon /></Cell>
            <button className="name" type="button" autoFocus={id === lastTool} onClick={() => openTool(id)} {...off}>{label}</button>
            {id === "speed" && page.videoCount > 0 && <output>{formatRate(page.playbackRate)}</output>}
          </Fragment>
        );
      })}
      {shown === "color" && <ColorPanel settings={settings} onChange={changeSettings} onCopy={copy} onPick={pick} />}
      {shown === "screenshot" && <ScreenshotPanel busy={busy} capture={capture} />}
      {shown === "speed" && <SpeedPanel speed={page.playbackRate} press={press} />}
      {error && <p className="note" role="alert">{error}</p>}
    </main>
  );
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
    <main className="panel capture">
      <header className="bar">
        <span><Mark /></span>
        <strong>temoto<small>{dimensions}</small></strong>
        <Choice label={t("Zoom")} value={zoom} options={[["fit", t("Fit")], ["actual", "100%"]]} onChange={setZoom} />
        <button type="button" disabled={!ready || busy} onClick={() => exportCapture("copy")}>{t("Copy")}</button>
        <button type="button" disabled={!ready || busy} onClick={() => exportCapture("download")}>{t("Save PNG")}</button>
        <Cell label={t("Close")} onClick={close}><Close /></Cell>
      </header>
      {status && <p className="note" role={ready ? "alert" : "status"}>{status}</p>}
      <div className="stage"><canvas ref={canvasRef} hidden={!ready} style={{ maxWidth: zoom === "fit" ? "100%" : "none" }} /></div>
    </main>
  );
}

export function App({ surface = "popup" }: { surface?: string }) {
  return surface === "capture" ? <CaptureApp /> : <PopupApp />;
}
