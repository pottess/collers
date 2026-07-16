import { useState } from "react";
import { Toaster } from "sonner";
import { ChevronRight, PackageCheck } from "lucide-react";
import { TopBar } from "./components/TopBar";
import { Sidebar, type SidebarSubitem } from "./components/Sidebar";
import { RecolhaListingPage } from "./components/RecolhaListingPage";
import { GestaoSolicitacoesPage } from "./components/GestaoSolicitacoesPage";
import { SolicitacaoFormPage, type FormVariant } from "./components/SolicitacaoFormPage";
import { DocumentPreviewPage, type DocType } from "./components/DocumentPreviewPage";

// ─── Types ────────────────────────────────────────────────────────────────────

type Page = "listing" | "form" | "doc-os" | "doc-comprovante";
type ListingVariant = "default" | "success" | "delayed";

interface FrameConfig {
  key: string;
  label: string;
  page: Page;
  lv?: ListingVariant;
  fv?: FormVariant;
}

const IBM = "'IBM Plex Sans', system-ui, sans-serif";

// ─── Prototype frames ─────────────────────────────────────────────────────────

const FRAMES: FrameConfig[] = [
  { key: "f1",   label: "F1 — Listagem",         page: "listing",          lv: "default"   },
  { key: "f2",   label: "F2 — Form (vazio)",      page: "form",             fv: "empty"     },
  { key: "f3",   label: "F3 — Form (preench.)",   page: "form",             fv: "filled"    },
  { key: "f4",   label: "F4 — Sem serial",        page: "form",             fv: "no-serial" },
  { key: "f6",   label: "F6 — Após sucesso",      page: "listing",          lv: "success"   },
  { key: "f12",  label: "F12 — Atrasada",         page: "listing",          lv: "delayed"   },
  { key: "fdos", label: "F: OS Preview",          page: "doc-os"                            },
  { key: "fcdr", label: "F: Comprovante",         page: "doc-comprovante"                   },
];

// ─── Placeholder page for sidebar items ──────────────────────────────────────

function PlaceholderNavPage({ subitem }: { subitem: SidebarSubitem }) {
  const config = {
    baixa: {
      title: "Baixa de Equipamentos",
      subtitle: "Registre a baixa definitiva de equipamentos de refrigeração.",
      Icon: PackageCheck,
    },
  }[subitem as "baixa"];

  if (!config) return null;
  const { title, subtitle, Icon } = config;

  return (
    <div className="px-8 py-6" style={{ maxWidth: "1440px", margin: "0 auto" }}>
      <nav className="flex items-center gap-1 mb-5" style={{ fontSize: "13px", color: "#6B7280", fontFamily: IBM }}>
        <span>Início</span>
        <ChevronRight style={{ width: "14px", height: "14px" }} />
        <span>Equipamentos de Refrigeração</span>
        <ChevronRight style={{ width: "14px", height: "14px" }} />
        <span style={{ color: "#111827", fontWeight: 500 }}>{title}</span>
      </nav>
      <h1 style={{ fontSize: "26px", fontWeight: 700, color: "#111827", marginBottom: "8px", fontFamily: IBM }}>
        {title}
      </h1>
      <p style={{ fontSize: "14px", color: "#6B7280", marginBottom: "32px", fontFamily: IBM }}>
        {subtitle}
      </p>
      <div
        className="bg-white rounded-lg flex flex-col items-center justify-center gap-4"
        style={{ border: "2px dashed #E5E7EB", minHeight: "360px" }}
      >
        <Icon style={{ width: "40px", height: "40px", color: "#D1D5DB" }} />
        <p style={{ fontFamily: IBM, fontWeight: 500, fontSize: "15px", color: "#9CA3AF" }}>{title}</p>
        <span
          className="inline-flex items-center px-3 py-1 rounded-full"
          style={{ backgroundColor: "#F3F4F6", fontFamily: IBM, fontSize: "12px", color: "#6B7280" }}
        >
          Em desenvolvimento
        </span>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [page, setPage] = useState<Page>("listing");
  const [listingVariant, setListingVariant] = useState<ListingVariant>("default");
  const [formVariant, setFormVariant] = useState<FormVariant>("empty");
  const [printedDocTypes, setPrintedDocTypes] = useState<DocType[]>([]);

  // Sidebar state
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [activeSubitem, setActiveSubitem] = useState<SidebarSubitem>("baixa");

  const SIDEBAR_W = isSidebarExpanded ? 260 : 72;

  const currentKey =
    FRAMES.find((f) => {
      if (f.page !== page) return false;
      if (f.lv !== undefined) return f.lv === listingVariant;
      if (f.fv !== undefined) return f.fv === formVariant;
      return true;
    })?.key ?? "";

  const navigateTo = (f: FrameConfig) => {
    setPage(f.page);
    if (f.lv) setListingVariant(f.lv);
    if (f.fv) setFormVariant(f.fv);
  };

  const handleDocPrint = (docType: DocType) => {
    setPrintedDocTypes((prev) =>
      prev.includes(docType) ? prev : [...prev, docType]
    );
  };

  const isListingPage = page === "listing";
  const isFormPage = page === "form";
  const isDocPage = page === "doc-os" || page === "doc-comprovante";

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: IBM }}>
      {/* ── Prototype navigator ─────────────────────────────────────────── */}
      <div
        className="fixed top-0 left-0 right-0 z-[100] flex items-center gap-1 px-3 border-b border-gray-800 overflow-x-auto"
        style={{ backgroundColor: "#14141F", height: "30px" }}
      >
        <span
          className="mr-2 tracking-widest select-none flex-shrink-0"
          style={{ fontSize: "10px", fontWeight: 700, color: "#F97316", fontFamily: IBM }}
        >
          CORA
        </span>
        {FRAMES.map((f) => (
          <button
            key={f.key}
            onClick={() => navigateTo(f)}
            className="transition-all whitespace-nowrap rounded flex-shrink-0"
            style={{
              fontSize: "11px",
              fontWeight: currentKey === f.key ? 600 : 400,
              padding: "2px 8px",
              backgroundColor: currentKey === f.key ? "#F97316" : "#2A2A3E",
              color: currentKey === f.key ? "#FFFFFF" : "#A1A1B5",
              border: "none",
              cursor: "pointer",
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* ── Layout ──────────────────────────────────────────────────────── */}
      <div style={{ paddingTop: "30px" }}>
        <Toaster position="top-right" richColors closeButton />

        {/* TopBar — only in listing; form/doc have their own headers */}
        {isListingPage && (
          <TopBar onMenuToggle={() => setIsSidebarExpanded((v) => !v)} />
        )}

        {/* Sidebar — only in listing */}
        {isListingPage && (
          <Sidebar
            isExpanded={isSidebarExpanded}
            activeSubitem={activeSubitem}
            onSubitemChange={setActiveSubitem}
            onToggle={() => setIsSidebarExpanded((v) => !v)}
          />
        )}

        {/* ── Listing content (shifts right of sidebar) ──────────────── */}
        {isListingPage && (
          <div
            className="min-h-screen"
            style={{
              marginLeft: `${SIDEBAR_W}px`,
              transition: "margin-left 0.25s ease",
              paddingTop: "56px", // below the sticky TopBar
            }}
          >
            {activeSubitem === "recolha" && (
              <RecolhaListingPage
                variant={listingVariant}
                onSolicitar={() => {
                  setPage("form");
                  setFormVariant("empty");
                }}
                onDocOS={() => setPage("doc-os")}
                onDocComprovante={() => setPage("doc-comprovante")}
                printedDocTypes={printedDocTypes}
              />
            )}
            {activeSubitem === "gestao" && <GestaoSolicitacoesPage />}
            {activeSubitem === "baixa" && <GestaoSolicitacoesPage />}
          </div>
        )}

        {/* ── Form page ─────────────────────────────────────────────── */}
        {isFormPage && (
          <SolicitacaoFormPage
            variant={formVariant}
            onVariantChange={setFormVariant}
            onCancel={() => {
              setPage("listing");
              setListingVariant("default");
            }}
            onSuccess={() => {
              setPage("listing");
              setListingVariant("success");
            }}
          />
        )}

        {/* ── Document preview ──────────────────────────────────────── */}
        {isDocPage && (
          <DocumentPreviewPage
            type={page === "doc-os" ? "os" : "comprovante"}
            onBack={() => {
              setPage("listing");
              setListingVariant("success");
            }}
            onPrint={handleDocPrint}
          />
        )}
      </div>
    </div>
  );
}
