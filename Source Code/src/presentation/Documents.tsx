import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import "./styles/documents.css";

const documents = [
  {
    id: "master",
    title: "Project analysis",
    file: "Pac_Man_Project_Analysis_Master_v3.docx",
  },
  {
    id: "proposal",
    title: "Project proposal",
    file: "Pac_Man_Project_Proposal_Ahmed_Ayyad_71584.docx",
  },
  {
    id: "srs",
    title: "Software requirements",
    file: "Pac_Man_SRS_Ahmed_Ayyad_71584.docx",
  },
  {
    id: "algorithms",
    title: "Algorithm design",
    file: "Pac_Man_Algorithm_Design_Ahmed_Ayyad_71584.docx",
  },
  {
    id: "architecture",
    title: "Software design",
    file: "Pac_Man_Software_Design_Document_Ahmed_Ayyad_71584.docx",
  },
  {
    id: "game",
    title: "Game design",
    file: "Pac_Man_Game_Design_Document_Ahmed_Ayyad_71584.docx",
  },
  {
    id: "tests",
    title: "Test plan and report",
    file: "Pac_Man_Test_Plan_and_Test_Report_Ahmed_Ayyad_71584.docx",
  },
  {
    id: "presentation",
    title: "Project presentation",
    file: "Pac_Man_Presentation_7_Slides_Ahmed_Ayyad_71584.pptx",
  },
];
const slides = [
  "Pac-Man multi-algorithm arcade game",
  "A playable teaching environment",
  "Ten algorithms and four responsibility classes",
  "Ghost pathfinding strategies",
  "Clean Architecture",
  "Comparing measured results",
  "Project outcome",
];

function WordReader({ url }: { url: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Opening document…");
  const [actualSize, setActualSize] = useState(false);
  useEffect(() => {
    const host = container.current!;
    const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    const body = document.createElement("div");
    const sheet = document.createElement("style");
    sheet.textContent =
      ".word-page-wrapper{background:transparent!important;padding:8px!important;align-items:flex-start!important;width:max-content}section.word-page{color:#161616;box-shadow:0 2px 8px #0004!important;margin-bottom:12px!important}section.word-page:last-child{margin-bottom:0!important}";
    const controller = new AbortController();
    function fit() {
      const page = body.querySelector<HTMLElement>("section.word-page");
      if (page?.offsetWidth)
        body.style.zoom = `var(--reader-zoom, ${Math.min(1, (host.clientWidth - 3) / (page.offsetWidth + 16))})`;
    }
    const observer = new ResizeObserver(fit);
    async function open() {
      try {
        const [viewer, response] = await Promise.all([
          import("docx-preview"),
          fetch(url, { signal: controller.signal }),
        ]);
        if (!response.ok) throw Error(String(response.status));
        await viewer.renderAsync(
          await response.arrayBuffer(),
          body,
          undefined,
          {
            className: "word-page",
            useBase64URL: true,
            ignoreLastRenderedPageBreak: false,
            renderAltChunks: false,
          },
        );
        if (controller.signal.aborted) return;
        root.replaceChildren(body, sheet);
        fit();
        observer.observe(host);
        setStatus("");
      } catch {
        if (!controller.signal.aborted)
          setStatus(
            "Preview unavailable. Download the original to open it in Word.",
          );
      }
    }
    void open();
    return () => {
      controller.abort();
      observer.disconnect();
      root.replaceChildren();
    };
  }, [url]);
  return (
    <>
      {status && <p role="status">{status}</p>}
      {!status && (
        <label className="word-zoom">
          <input
            type="checkbox"
            checked={actualSize}
            onChange={(e) => setActualSize(e.target.checked)}
          />{" "}
          Actual size
        </label>
      )}
      <div
        ref={container}
        className="word-reader"
        data-actual-size={actualSize}
        aria-label="Word document pages"
      />
    </>
  );
}
export function Documents() {
  const [query, setQuery] = useSearchParams();
  const selected =
    documents.find((doc) => doc.id === query.get("file")) ?? documents[0];
  const url = "/documents/" + selected.file;
  return (
    <div className="documents-page">
      <h1>Documentation</h1>
      <div className="document-tools">
        <label>
          Project file
          <select
            value={selected.id}
            onChange={(e) => setQuery({ file: e.target.value })}
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title} · {doc.file.split(".").at(-1)?.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <a className="button" href={url} download={selected.file}>
          Download original ↓
        </a>
      </div>
      <section
        className="document-reader"
        tabIndex={0}
        key={selected.id}
        aria-label={selected.title + " preview"}
      >
        {selected.id === "presentation" ? (
          slides.map((name, index) => (
            <figure key={name}>
              <img
                src={"/documents/slides/slide-" + (index + 1) + ".png"}
                alt={name}
              />
              <figcaption>
                Slide {index + 1} / {slides.length} · {name}
              </figcaption>
            </figure>
          ))
        ) : (
          <WordReader url={url} />
        )}
      </section>
    </div>
  );
}
