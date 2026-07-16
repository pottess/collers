import React, { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  Eye,
  Calendar,
  Download,
  ChevronRight,
  Filter,
  Search,
  FileText,
  Check,
  AlertTriangle,
  Upload,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import {
  ClbStatus,
  ClbPagination,
  rowStatusToClbVariant,
} from "./ClbComponents";
import type { DocType } from "./DocumentPreviewPage";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "./ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "./ui/tooltip";
import * as RadixDialog from "@radix-ui/react-dialog";
import svgDrawer from "../../imports/ClbDrawerAtualizado/svg-bkd027awmb";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./ui/popover";

// ─── Types ────────────────────────────────────────────────────────────────────

type RowStatus =
  | "Aguardando agendamento"
  | "Recolha agendada"
  | "Recolha atrasada"
  | "Recolha improdutiva"
  | "Recolha produtiva";

interface TableRow {
  id: string;
  unidade: string;
  ticket: string;
  dataAbertura: string;
  codigoPdv: string;
  modalidade: string;
  equipamento: string;
  status: RowStatus;
  dataAtualizacao: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CORA_ORANGE = "#fd9d1e";

const initialRows: TableRow[] = [
  {
    id: "1",
    unidade: "Paulínia / Campinas",
    ticket: "C16799833",
    dataAbertura: "12/06/2026",
    codigoPdv: "95252",
    modalidade: "Comodato",
    equipamento: "Cooler",
    status: "Aguardando agendamento",
    dataAtualizacao: "12/06/2026",
  },
  {
    id: "2",
    unidade: "Ribeirão Preto",
    ticket: "C16799742",
    dataAbertura: "12/06/2026",
    codigoPdv: "66723",
    modalidade: "Comodato",
    equipamento: "Cooler",
    status: "Recolha agendada",
    dataAtualizacao: "12/06/2026",
  },
  {
    id: "3",
    unidade: "CDD CONTAGEM",
    ticket: "C16799446",
    dataAbertura: "12/06/2026",
    codigoPdv: "7556",
    modalidade: "Comodato",
    equipamento: "Cooler",
    status: "Recolha atrasada",
    dataAtualizacao: "12/06/2026",
  },
  {
    id: "4",
    unidade: "Salvador",
    ticket: "C16785701",
    dataAbertura: "11/06/2026",
    codigoPdv: "881",
    modalidade: "Comodato",
    equipamento: "Cooler",
    status: "Recolha improdutiva",
    dataAtualizacao: "11/06/2026",
  },
];

const successRow: TableRow = {
  id: "0",
  unidade: "CDD Campinas",
  ticket: "Cora-000123",
  dataAbertura: "12/06/2026",
  codigoPdv: "95252",
  modalidade: "Comodato",
  equipamento: "Cooler",
  status: "Aguardando agendamento",
  dataAtualizacao: "12/06/2026",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusChip({
  status,
  withTooltip,
}: {
  status: RowStatus | "Processando" | "Serial não informado";
  withTooltip?: boolean;
}) {
  const variant = rowStatusToClbVariant(status);
  const chip = <ClbStatus variant={variant} label={status} />;

  if (withTooltip) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="cursor-default inline-flex items-center gap-1">
            {chip}
            <AlertTriangle
              className="text-amber-500 ml-0.5"
              style={{ width: "13px", height: "13px" }}
            />
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-56 text-xs">
          A data agendada já passou. Reagende ou finalize a recolha.
        </TooltipContent>
      </Tooltip>
    );
  }

  return chip;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export interface RecolhaListingPageProps {
  variant: "default" | "success" | "delayed";
  onSolicitar: () => void;
  onDocOS?: () => void;
  onDocComprovante?: () => void;
  printedDocTypes?: DocType[];
}

export function RecolhaListingPage({
  variant,
  onSolicitar,
  onDocOS,
  onDocComprovante,
  printedDocTypes = [],
}: RecolhaListingPageProps) {
  // Table data
  const [rows, setRows] = useState<TableRow[]>(() =>
    variant === "success" ? [successRow, ...initialRows] : initialRows
  );

  // Drawer state
  const [drawerRow, setDrawerRow] = useState<TableRow | null>(null);
  const [drawerTab, setDrawerTab] = useState<"details" | "history">("details");

  // Schedule modal state (Frame 8)
  const [schedulingRow, setSchedulingRow] = useState<TableRow | null>(null);
  const [scheduleDate, setScheduleDate] = useState("");
  const [schedulePeriod, setSchedulePeriod] = useState("");
  const [scheduleLogistica, setScheduleLogistica] = useState("");
  const [scheduleObs, setScheduleObs] = useState("");

  // Finalize modal state (Frame 10/11)
  const [finalizingRow, setFinalizingRow] = useState<TableRow | null>(null);
  const [finalizeResult, setFinalizeResult] = useState<
    "productive" | "improductive"
  >("productive");
  const [finalizeMotivo, setFinalizeMotivo] = useState("");
  const [finalizeEstado, setFinalizeEstado] = useState("");
  const [finalizeObs, setFinalizeObs] = useState("");

  // Print dropdown state (Frame 9)
  const [printOpenId, setPrintOpenId] = useState<string | null>(null);

  // Frame 4 — No schedule modal
  const [noScheduleRow, setNoScheduleRow] = useState<TableRow | null>(null);

  // Frame 6 — No template modal
  const [showNoTemplateModal, setShowNoTemplateModal] = useState(false);
  const [noTemplateRow, setNoTemplateRow] = useState<TableRow | null>(null);

  // Pagination state (CLB)
  const [paginationPage, setPaginationPage] = useState(1);
  const [paginationPerPage, setPaginationPerPage] = useState(10);


  // Show toast on success variant mount
  const toastShownRef = useRef(false);
  useEffect(() => {
    if (variant === "success" && !toastShownRef.current) {
      const t = setTimeout(() => {
        toast.success("Solicitação de recolha criada com sucesso.");
        toastShownRef.current = true;
      }, 400);
      return () => clearTimeout(t);
    }
    if (variant !== "success") {
      toastShownRef.current = false;
    }
  }, [variant]);

  // Sync rows when variant changes externally
  useEffect(() => {
    setRows(variant === "success" ? [successRow, ...initialRows] : initialRows);
  }, [variant]);

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const handleScheduleConfirm = () => {
    if (!schedulingRow) return;
    setRows((prev) =>
      prev.map((r) =>
        r.id === schedulingRow.id
          ? { ...r, status: "Recolha agendada" as RowStatus, dataAtualizacao: "12/06/2026" }
          : r
      )
    );
    toast.success("Recolha agendada com sucesso.");
    setSchedulingRow(null);
    setScheduleDate("");
    setSchedulePeriod("");
    setScheduleLogistica("");
    setScheduleObs("");
  };

  const handleFinalizeConfirm = () => {
    if (!finalizingRow) return;
    const newStatus: RowStatus =
      finalizeResult === "productive"
        ? "Recolha produtiva"
        : "Recolha improdutiva";
    setRows((prev) =>
      prev.map((r) =>
        r.id === finalizingRow.id
          ? { ...r, status: newStatus, dataAtualizacao: "12/06/2026" }
          : r
      )
    );
    toast.success(
      finalizeResult === "productive"
        ? "Recolha finalizada com sucesso."
        : "Recolha marcada como improdutiva."
    );
    setFinalizingRow(null);
    setFinalizeMotivo("");
    setFinalizeEstado("");
    setFinalizeObs("");
  };

  // ─── Row Actions ───────────────────────────────────────────────────────────

  const canSchedule = (s: RowStatus) =>
    s === "Aguardando agendamento" || s === "Recolha atrasada";
  const canFinalize = (s: RowStatus) =>
    s === "Recolha agendada" || s === "Recolha atrasada";

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <TooltipProvider delayDuration={300}>
      <div className="min-h-screen bg-gray-50">
        <div className="px-8 py-6" style={{ maxWidth: "1440px", margin: "0 auto" }}>

          {/* Breadcrumb */}
          <nav className="flex items-center gap-1 mb-5" style={{ fontSize: "13px", color: "#6B7280" }}>
            <span className="hover:text-gray-700 cursor-pointer">Início</span>
            <ChevronRight style={{ width: "14px", height: "14px" }} />
            <span className="hover:text-gray-700 cursor-pointer">Equipamentos de Refrigeração</span>
            <ChevronRight style={{ width: "14px", height: "14px" }} />
            <span style={{ color: "#111827", fontWeight: 500 }}>Recolha de Equipamentos</span>
          </nav>

          {/* — single-column content — */}
          <>


          {/* Page header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1
                className="text-gray-900 mb-1"
                style={{ fontSize: "26px", fontWeight: 700, lineHeight: 1.3 }}
              >
                Recolha de Equipamentos
              </h1>
              <p style={{ fontSize: "14px", color: "#6B7280" }}>
                Acompanhe aqui o andamento das solicitações de recolha
              </p>
            </div>
            <button
              onClick={onSolicitar}
              className="flex items-center gap-[8px] flex-shrink-0 hover:opacity-90 active:opacity-80 transition-opacity"
              style={{
                backgroundColor: "#fd9d1e",
                height: "40px",
                padding: "0 16px",
                borderRadius: "2px",
                border: "none",
                cursor: "pointer",
              }}
            >
              {/* Plus icon */}
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
                <path d="M8.75 7.25V2h-1.5v5.25H2v1.5h5.25V14h1.5V8.75H14v-1.5H8.75z" fill="#0E0E0E" />
              </svg>
              <span
                style={{
                  fontFamily: "'IBM Plex Sans', sans-serif",
                  fontWeight: 500,
                  fontSize: "16px",
                  lineHeight: "24px",
                  color: "#0e0e0e",
                  whiteSpace: "nowrap",
                }}
              >
                Solicitar recolha
              </span>
            </button>
          </div>

          {/* Filter bar */}
          <div className="bg-white rounded-lg border border-gray-200 px-4 py-3 mb-4 flex items-center gap-4">
            <div style={{ position: "relative", width: "280px" }}>
              <Search
                className="text-gray-400"
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: "15px",
                  height: "15px",
                  pointerEvents: "none",
                }}
              />
              <Input
                placeholder="Informe o código do cliente"
                className="bg-gray-50 border-gray-200"
                style={{ paddingLeft: "32px", fontSize: "13px", height: "36px" }}
              />
            </div>

            <button
              className="flex items-center gap-1.5 hover:text-gray-800 transition-colors"
              style={{ fontSize: "13px", color: "#4B5563", fontWeight: 500 }}
            >
              <Filter style={{ width: "14px", height: "14px" }} />
              Filtros avançados
            </button>

            <div className="ml-auto flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button className="p-1.5 rounded hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700">
                    <Download style={{ width: "17px", height: "17px" }} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Exportar</TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  {[
                    "Unidade",
                    "Ticket",
                    "Data de abertura",
                    "Código do PDV",
                    "Modalidade",
                    "Equipamento",
                    "Status",
                    "Data de atualização",
                    "Ações",
                  ].map((col) => (
                    <th
                      key={col}
                      className="text-left px-4 py-3 whitespace-nowrap"
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#6B7280",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    className="border-b border-gray-100 hover:bg-orange-50/20 transition-colors"
                    style={{ backgroundColor: idx % 2 === 0 ? "#FFFFFF" : "#FAFAFA" }}
                  >
                    <td
                      className="px-4 py-3"
                      style={{ fontSize: "13px", color: "#111827" }}
                    >
                      {row.unidade}
                    </td>
                    <td
                      className="px-4 py-3"
                      style={{ fontSize: "13px", fontWeight: 500, color: "#111827" }}
                    >
                      {row.ticket}
                    </td>
                    <td
                      className="px-4 py-3"
                      style={{ fontSize: "13px", color: "#6B7280" }}
                    >
                      {row.dataAbertura}
                    </td>
                    <td
                      className="px-4 py-3"
                      style={{ fontSize: "13px", color: "#6B7280" }}
                    >
                      {row.codigoPdv}
                    </td>
                    <td
                      className="px-4 py-3"
                      style={{ fontSize: "13px", color: "#6B7280" }}
                    >
                      {row.modalidade}
                    </td>
                    <td
                      className="px-4 py-3"
                      style={{ fontSize: "13px", color: "#6B7280" }}
                    >
                      {row.equipamento}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip
                        status={row.status}
                        withTooltip={row.status === "Recolha atrasada"}
                      />
                    </td>
                    <td
                      className="px-4 py-3"
                      style={{ fontSize: "13px", color: "#6B7280" }}
                    >
                      {row.dataAtualizacao}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-0.5">
                        {/* Schedule / Reagendar */}
                        {canSchedule(row.status) && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                                onClick={() => {
                                  setSchedulingRow(row);
                                  setScheduleDate("");
                                  setSchedulePeriod("");
                                  setScheduleLogistica("");
                                  setScheduleObs("");
                                }}
                              >
                                <Calendar style={{ width: "15px", height: "15px" }} />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              {row.status === "Recolha atrasada"
                                ? "Reagendar"
                                : "Agendar recolha"}
                            </TooltipContent>
                          </Tooltip>
                        )}

                        {/* Finalize */}
                        {canFinalize(row.status) && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                                onClick={() => {
                                  setFinalizingRow(row);
                                  setFinalizeResult("productive");
                                  setFinalizeMotivo("");
                                  setFinalizeEstado("");
                                  setFinalizeObs("");
                                }}
                              >
                                <Check style={{ width: "15px", height: "15px" }} />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>Finalizar recolha</TooltipContent>
                          </Tooltip>
                        )}

                        {/* Print */}
                        <Popover
                          open={printOpenId === row.id}
                          onOpenChange={(open) =>
                            setPrintOpenId(open ? row.id : null)
                          }
                        >
                          <PopoverTrigger asChild>
                            <button className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors">
                              <Download style={{ width: "15px", height: "15px" }} />
                            </button>
                          </PopoverTrigger>
                          <PopoverContent
                            className="p-1"
                            style={{ width: "200px" }}
                            align="end"
                          >
                            <p
                              className="px-2 py-1.5"
                              style={{
                                fontSize: "11px",
                                fontWeight: 600,
                                color: "#6B7280",
                                textTransform: "uppercase",
                                letterSpacing: "0.05em",
                              }}
                            >
                              Imprimir documentos
                            </p>
                            <button
                              className="w-full text-left flex items-center gap-2 px-2 py-2 rounded hover:bg-gray-50 transition-colors"
                              style={{ fontSize: "13px", color: "#374151" }}
                              onClick={() => {
                                setPrintOpenId(null);
                                onDocOS?.();
                              }}
                            >
                              <FileText
                                className="text-gray-400 flex-shrink-0"
                                style={{ width: "14px", height: "14px" }}
                              />
                              Dados da OS
                            </button>
                            <button
                              className="w-full text-left flex items-center gap-2 px-2 py-2 rounded hover:bg-gray-50 transition-colors"
                              style={{ fontSize: "13px", color: "#374151" }}
                              onClick={() => {
                                setPrintOpenId(null);
                                if (row.status === "Aguardando agendamento") {
                                  setNoScheduleRow(row);
                                } else if (row.status === "Recolha improdutiva") {
                                  setNoTemplateRow(row);
                                  setShowNoTemplateModal(true);
                                } else {
                                  onDocComprovante?.();
                                }
                              }}
                            >
                              <FileText
                                className="text-gray-400 flex-shrink-0"
                                style={{ width: "14px", height: "14px" }}
                              />
                              Comprovante de recolha
                            </button>
                          </PopoverContent>
                        </Popover>

                        {/* View / Eye */}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                              onClick={() => {
                                setDrawerRow(row);
                                setDrawerTab("details");
                              }}
                            >
                              <Eye style={{ width: "15px", height: "15px" }} />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>Visualizar detalhes</TooltipContent>
                        </Tooltip>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* CLB Pagination */}
            <div className="border-t border-gray-100 px-4 py-3">
              <ClbPagination
                total={rows.length}
                page={paginationPage}
                perPage={paginationPerPage}
                onPageChange={setPaginationPage}
                onPerPageChange={(p) => { setPaginationPerPage(p); setPaginationPage(1); }}
              />
            </div>
          </div>
          </>
        </div>
        {/* end px-8 container */}

        {/* ── DRAWER — Frame 7 — CLB Drawer [ATUALIZADO] ───────────────────── */}
        <RadixDialog.Root
          open={!!drawerRow}
          onOpenChange={(o) => !o && setDrawerRow(null)}
        >
          <RadixDialog.Portal>
            <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
            <RadixDialog.Content
              className="fixed inset-y-0 right-0 z-50 flex flex-col bg-white shadow-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right data-[state=closed]:duration-300 data-[state=open]:duration-500"
              style={{ width: "400px" }}
            >
              {/* ── CLB Heading ──────────────────────────────────────────── */}
              <div
                className="flex-shrink-0 bg-white"
                style={{ height: "100px" }}
              >
                <div
                  className="flex items-start size-full"
                  style={{ padding: "16px 16px 16px 24px", gap: "48px" }}
                >
                  {/* Title + subtitle */}
                  <div
                    className="flex flex-col flex-1 min-w-0 gap-[12px]"
                    style={{ paddingTop: "4px" }}
                  >
                    <p
                      className="overflow-hidden text-ellipsis whitespace-nowrap w-full"
                      style={{
                        fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
                        fontWeight: 500,
                        fontSize: "20px",
                        lineHeight: "20px",
                        color: "#0e0e0e",
                      }}
                    >
                      Detalhes da Recolha
                    </p>
                    {drawerRow && (
                      <p
                        className="overflow-hidden text-ellipsis w-full"
                        style={{
                          fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
                          fontWeight: 400,
                          fontSize: "14px",
                          lineHeight: "16px",
                          color: "#666",
                        }}
                      >
                        {drawerRow.ticket} — {drawerRow.unidade}
                      </p>
                    )}
                  </div>

                  {/* CLB X close button 32×32 */}
                  <button
                    onClick={() => setDrawerRow(null)}
                    className="flex-shrink-0 flex items-center justify-center rounded-[2px] hover:bg-gray-100 transition-colors"
                    style={{
                      width: "32px",
                      height: "32px",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    <div
                      style={{ position: "relative", width: "20px", height: "20px" }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          inset: "25.74% 22.79% 22.79% 25.74%",
                        }}
                      >
                        <div style={{ position: "absolute", inset: "3.25%" }}>
                          <svg
                            style={{ display: "block", width: "100%", height: "100%" }}
                            fill="none"
                            viewBox="0 0 9.62447 9.62447"
                          >
                            <path d={svgDrawer.p17530280} fill="#0E0E0E" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* ── CLB Tabs ──────────────────────────────────────────────── */}
              <div
                className="flex-shrink-0 relative"
                style={{ borderBottom: "1px solid #f2f2f2" }}
              >
                <div className="flex" style={{ height: "48px" }}>
                  {(["details", "history"] as const).map((tab) => {
                    const active = drawerTab === tab;
                    const label = tab === "details" ? "Detalhes" : "Histórico";
                    return (
                      <button
                        key={tab}
                        onClick={() => setDrawerTab(tab)}
                        className="flex flex-col flex-shrink-0"
                        style={{
                          height: "48px",
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          padding: 0,
                        }}
                      >
                        {/* Label area — 44px */}
                        <div
                          className="flex items-center justify-center"
                          style={{ flex: 1, minHeight: "44px", padding: "0 24px" }}
                        >
                          <span
                            style={{
                              fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
                              fontWeight: active ? 600 : 400,
                              fontSize: "16px",
                              lineHeight: "16px",
                              color: "#0e0e0e",
                              whiteSpace: "nowrap",
                              minWidth: "24px",
                            }}
                          >
                            {label}
                          </span>
                        </div>
                        {/* Active indicator — 4px */}
                        <div
                          style={{
                            height: "4px",
                            backgroundColor: active ? "#fd9d1e" : "transparent",
                          }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ── Content ───────────────────────────────────────────────── */}
              <div
                className="flex-1 overflow-y-auto bg-white"
                style={{ padding: "24px" }}
              >
                {drawerTab === "details" && drawerRow && (
                  <DrawerDetails row={drawerRow} />
                )}
                {drawerTab === "history" && drawerRow && (
                  <DrawerHistory row={drawerRow} printedDocTypes={printedDocTypes} />
                )}
              </div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        </RadixDialog.Root>

        {/* ── SCHEDULE MODAL — Frame 8 ──────────────────────────────────────── */}
        <Dialog
          open={!!schedulingRow}
          onOpenChange={(o) => !o && setSchedulingRow(null)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle style={{ fontSize: "16px", fontWeight: 600 }}>
                Agendar recolha
              </DialogTitle>
              <DialogDescription style={{ fontSize: "13px", color: "#6B7280" }}>
                Defina a data de recolha que será exibida no comprovante.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-4 py-2">
              <div>
                <label
                  className="block mb-1.5"
                  style={{ fontSize: "13px", fontWeight: 500, color: "#374151" }}
                >
                  Data da recolha <span className="text-red-500">*</span>
                </label>
                <Input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="bg-gray-50 border-gray-200"
                  style={{ fontSize: "13px", height: "36px" }}
                />
              </div>

              <div>
                <label
                  className="block mb-1.5"
                  style={{ fontSize: "13px", fontWeight: 500, color: "#374151" }}
                >
                  Período / horário <span className="text-red-500">*</span>
                </label>
                <Select value={schedulePeriod} onValueChange={setSchedulePeriod}>
                  <SelectTrigger
                    className="bg-gray-50 border-gray-200"
                    style={{ fontSize: "13px", height: "36px" }}
                  >
                    <SelectValue placeholder="Selecione o período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manha">Manhã (08h–12h)</SelectItem>
                    <SelectItem value="tarde">Tarde (12h–18h)</SelectItem>
                    <SelectItem value="integral">Dia inteiro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label
                  className="block mb-1.5"
                  style={{ fontSize: "13px", fontWeight: 500, color: "#374151" }}
                >
                  Logística / fornecedor <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="Nome da empresa de logística"
                  value={scheduleLogistica}
                  onChange={(e) => setScheduleLogistica(e.target.value)}
                  className="bg-gray-50 border-gray-200"
                  style={{ fontSize: "13px", height: "36px" }}
                />
              </div>

              <div>
                <label
                  className="block mb-1.5"
                  style={{ fontSize: "13px", fontWeight: 500, color: "#374151" }}
                >
                  Observações para a rota
                </label>
                <Textarea
                  placeholder="Instruções adicionais para o motorista..."
                  value={scheduleObs}
                  onChange={(e) => setScheduleObs(e.target.value)}
                  className="bg-gray-50 border-gray-200 resize-none"
                  style={{ fontSize: "13px" }}
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setSchedulingRow(null)}
                style={{ fontSize: "13px" }}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleScheduleConfirm}
                disabled={!scheduleDate || !schedulePeriod || !scheduleLogistica}
                className="text-white"
                style={{
                  backgroundColor: CORA_ORANGE,
                  fontSize: "13px",
                  opacity:
                    !scheduleDate || !schedulePeriod || !scheduleLogistica
                      ? 0.5
                      : 1,
                }}
              >
                Confirmar agendamento
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── FINALIZE MODAL — Frame 10/11 ─────────────────────────────────── */}
        <Dialog
          open={!!finalizingRow}
          onOpenChange={(o) => !o && setFinalizingRow(null)}
        >
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle style={{ fontSize: "16px", fontWeight: 600 }}>
                Finalizar recolha
              </DialogTitle>
              <DialogDescription style={{ fontSize: "13px", color: "#6B7280" }}>
                Informe o resultado da tentativa de recolha.
              </DialogDescription>
            </DialogHeader>

            {/* Result radio cards */}
            <div className="flex gap-3">
              <button
                className="flex-1 border rounded-lg p-3 text-left transition-all"
                style={{
                  borderColor:
                    finalizeResult === "productive" ? CORA_ORANGE : "#E5E7EB",
                  backgroundColor:
                    finalizeResult === "productive" ? "#FFF7ED" : "#FAFAFA",
                }}
                onClick={() => {
                  setFinalizeResult("productive");
                  setFinalizeMotivo("");
                }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="rounded-full border-2 flex-shrink-0 flex items-center justify-center"
                    style={{
                      width: "16px",
                      height: "16px",
                      borderColor:
                        finalizeResult === "productive" ? CORA_ORANGE : "#D1D5DB",
                    }}
                  >
                    {finalizeResult === "productive" && (
                      <div
                        className="rounded-full"
                        style={{
                          width: "8px",
                          height: "8px",
                          backgroundColor: CORA_ORANGE,
                        }}
                      />
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 600,
                      color: "#111827",
                    }}
                  >
                    Recolha produtiva
                  </span>
                </div>
                <p style={{ fontSize: "12px", color: "#6B7280", paddingLeft: "24px" }}>
                  O equipamento foi recolhido.
                </p>
              </button>

              <button
                className="flex-1 border rounded-lg p-3 text-left transition-all"
                style={{
                  borderColor:
                    finalizeResult === "improductive" ? "#EF4444" : "#E5E7EB",
                  backgroundColor:
                    finalizeResult === "improductive" ? "#FEF2F2" : "#FAFAFA",
                }}
                onClick={() => {
                  setFinalizeResult("improductive");
                  setFinalizeEstado("");
                }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="rounded-full border-2 flex-shrink-0 flex items-center justify-center"
                    style={{
                      width: "16px",
                      height: "16px",
                      borderColor:
                        finalizeResult === "improductive" ? "#EF4444" : "#D1D5DB",
                    }}
                  >
                    {finalizeResult === "improductive" && (
                      <div
                        className="rounded-full"
                        style={{
                          width: "8px",
                          height: "8px",
                          backgroundColor: "#EF4444",
                        }}
                      />
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 600,
                      color: "#111827",
                    }}
                  >
                    Recolha improdutiva
                  </span>
                </div>
                <p style={{ fontSize: "12px", color: "#6B7280", paddingLeft: "24px" }}>
                  O equipamento não foi recolhido.
                </p>
              </button>
            </div>

            {/* Productive fields */}
            {finalizeResult === "productive" && (
              <div className="flex flex-col gap-4">
                <div>
                  <label
                    className="block mb-1.5"
                    style={{ fontSize: "13px", fontWeight: 500, color: "#374151" }}
                  >
                    Evidência <span className="text-red-500">*</span>
                  </label>
                  <div
                    className="border-2 border-dashed rounded-lg flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-gray-50 transition-colors"
                    style={{ borderColor: "#D1D5DB", padding: "20px" }}
                  >
                    <Upload
                      className="text-gray-400"
                      style={{ width: "22px", height: "22px" }}
                    />
                    <span style={{ fontSize: "13px", color: "#6B7280" }}>
                      Selecione o arquivo ou arraste aqui
                    </span>
                    <span style={{ fontSize: "11px", color: "#9CA3AF" }}>
                      PNG, JPG ou PDF — máx. 10MB
                    </span>
                  </div>
                </div>
                <div>
                  <label
                    className="block mb-1.5"
                    style={{ fontSize: "13px", fontWeight: 500, color: "#374151" }}
                  >
                    Estado do equipamento
                  </label>
                  <Select value={finalizeEstado} onValueChange={setFinalizeEstado}>
                    <SelectTrigger
                      className="bg-gray-50 border-gray-200"
                      style={{ fontSize: "13px", height: "36px" }}
                    >
                      <SelectValue placeholder="Selecione o estado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="disponivel">Disponível</SelectItem>
                      <SelectItem value="manutencao">Em manutenção</SelectItem>
                      <SelectItem value="sucata">Sucata</SelectItem>
                      <SelectItem value="bloqueado">Bloqueado</SelectItem>
                      <SelectItem value="validar">A validar</SelectItem>
                    </SelectContent>
                  </Select>
                  <p style={{ fontSize: "11px", color: "#9CA3AF", marginTop: "4px" }}>
                    Campo a validar com negócio.
                  </p>
                </div>
              </div>
            )}

            {/* Improductive fields */}
            {finalizeResult === "improductive" && (
              <div className="flex flex-col gap-4">
                <div>
                  <label
                    className="block mb-1.5"
                    style={{ fontSize: "13px", fontWeight: 500, color: "#374151" }}
                  >
                    Motivo <span className="text-red-500">*</span>
                  </label>
                  <Select value={finalizeMotivo} onValueChange={setFinalizeMotivo}>
                    <SelectTrigger
                      className="bg-gray-50 border-gray-200"
                      style={{ fontSize: "13px", height: "36px" }}
                    >
                      <SelectValue placeholder="Selecione o motivo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recusa">
                        Cliente se recusa a devolver o equipamento
                      </SelectItem>
                      <SelectItem value="fechado">
                        Estabelecimento fechado
                      </SelectItem>
                      <SelectItem value="nao_encontrado">
                        Equipamento não encontrado
                      </SelectItem>
                      <SelectItem value="cliente_nao_encontrado">
                        Cliente não encontrado
                      </SelectItem>
                      <SelectItem value="condicoes">
                        Equipamento não estava em condições para recolha
                      </SelectItem>
                      <SelectItem value="reagendamento">
                        Cliente solicitou reagendamento
                      </SelectItem>
                      <SelectItem value="outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label
                    className="block mb-1.5"
                    style={{ fontSize: "13px", fontWeight: 500, color: "#374151" }}
                  >
                    Observações
                  </label>
                  <Textarea
                    placeholder="Descreva o ocorrido..."
                    value={finalizeObs}
                    onChange={(e) => setFinalizeObs(e.target.value)}
                    className="bg-gray-50 border-gray-200 resize-none"
                    style={{ fontSize: "13px" }}
                    rows={3}
                  />
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setFinalizingRow(null)}
                style={{ fontSize: "13px" }}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleFinalizeConfirm}
                disabled={
                  finalizeResult === "improductive" && !finalizeMotivo
                }
                className="text-white"
                style={{
                  backgroundColor:
                    finalizeResult === "productive" ? CORA_ORANGE : "#EF4444",
                  fontSize: "13px",
                  opacity:
                    finalizeResult === "improductive" && !finalizeMotivo
                      ? 0.5
                      : 1,
                }}
              >
                Finalizar recolha
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── FRAME 4 — No schedule modal ───────────────────────────────── */}
        <Dialog
          open={!!noScheduleRow}
          onOpenChange={(o) => !o && setNoScheduleRow(null)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle style={{ fontSize: "16px", fontWeight: 600 }}>
                Agende a recolha para gerar o comprovante
              </DialogTitle>
              <DialogDescription style={{ fontSize: "13px", color: "#6B7280" }}>
                O comprovante de recolha precisa da data agendada para ser gerado. Agende a recolha antes de imprimir este documento.
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-lg border border-gray-200 overflow-hidden" style={{ fontSize: "13px" }}>
              {[
                { label: "OS", value: "OSR-2026-000123" },
                { label: "Ticket", value: noScheduleRow?.ticket ?? "—" },
                { label: "PDV", value: `${noScheduleRow?.codigoPdv} — Fernando Lima` },
                { label: "Status", value: noScheduleRow?.status ?? "—" },
              ].map(({ label, value }, i) => (
                <div
                  key={label}
                  className="flex gap-3 px-4 py-2.5 border-b border-gray-100 last:border-0"
                  style={{ backgroundColor: i % 2 === 0 ? "#FFFFFF" : "#FAFAFA" }}
                >
                  <span className="flex-shrink-0" style={{ width: "120px", fontWeight: 500, color: "#6B7280", fontSize: "12px" }}>
                    {label}
                  </span>
                  <span style={{ color: "#111827" }}>{value}</span>
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNoScheduleRow(null)} style={{ fontSize: "13px" }}>
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  setSchedulingRow(noScheduleRow);
                  setNoScheduleRow(null);
                  setScheduleDate("");
                  setSchedulePeriod("");
                  setScheduleLogistica("");
                  setScheduleObs("");
                }}
                className="text-black"
                style={{ backgroundColor: CORA_ORANGE, border: "none", fontSize: "13px" }}
              >
                Agendar recolha
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── FRAME 6 — No template modal ───────────────────────────────── */}
        <Dialog
          open={showNoTemplateModal}
          onOpenChange={(o) => { if (!o) { setShowNoTemplateModal(false); setNoTemplateRow(null); } }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle style={{ fontSize: "16px", fontWeight: 600 }}>
                Template de comprovante não configurado
              </DialogTitle>
              <DialogDescription style={{ fontSize: "13px", color: "#6B7280" }}>
                O comprovante de recolha ainda não está disponível para esta operação. Configure o template no backoffice para permitir a impressão.
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-lg border border-gray-200 overflow-hidden" style={{ fontSize: "13px" }}>
              {[
                { label: "Operação", value: noTemplateRow?.unidade ?? "—" },
                { label: "Documento", value: "Comprovante de recolha" },
                { label: "Status", value: "Pendente de configuração" },
              ].map(({ label, value }, i) => (
                <div
                  key={label}
                  className="flex gap-3 px-4 py-2.5 border-b border-gray-100 last:border-0"
                  style={{ backgroundColor: i % 2 === 0 ? "#FFFFFF" : "#FAFAFA" }}
                >
                  <span className="flex-shrink-0" style={{ width: "120px", fontWeight: 500, color: "#6B7280", fontSize: "12px" }}>
                    {label}
                  </span>
                  <span style={{ color: "#111827" }}>{value}</span>
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setShowNoTemplateModal(false); setNoTemplateRow(null); }} style={{ fontSize: "13px" }}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}

// ─── Drawer Sub-components ────────────────────────────────────────────────────

function InfoRow({
  label,
  value,
  valueEl,
}: {
  label: string;
  value?: string;
  valueEl?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 border-b border-gray-100 last:border-0">
      <span style={{ fontSize: "11px", fontWeight: 500, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.04em" }}>
        {label}
      </span>
      {valueEl ?? (
        <span style={{ fontSize: "13px", color: "#111827" }}>
          {value || "—"}
        </span>
      )}
    </div>
  );
}

function DrawerDetails({ row }: { row: TableRow }) {
  return (
    <div className="flex flex-col">
      <InfoRow label="Ticket" value={row.ticket} />
      <InfoRow label="PDV" value={row.codigoPdv === "95252" ? "95252 — FERNANDO LIMA" : row.codigoPdv} />
      <InfoRow label="CDD" value={row.unidade} />
      <InfoRow
        label="Status"
        valueEl={<StatusChip status={row.status} />}
      />
      <InfoRow label="Modelo" value="Geladeira Brahma" />
      <InfoRow label="Equipamento" value={row.equipamento} />
      <InfoRow
        label="Número de série"
        value={row.id === "0" ? "SN-2026-009812" : "SN-2026-00" + row.id.padStart(4, "0")}
      />
      <InfoRow
        label="Etiqueta / RG"
        value={row.id === "0" ? "2090594173528-9" : "20905941735" + row.id + "-0"}
      />
      <InfoRow label="Modalidade" value={row.modalidade} />
      <InfoRow label="Logística" value="—" />
      <InfoRow label="Contato" value="Ana Paula Gonçalves" />
      <InfoRow label="Telefone" value="(11) 90000-0000" />
      <InfoRow
        label="Endereço de recolha"
        value="Rua Magnólia, nº 12 — Bairro das Flores, Campinas — SP"
      />
    </div>
  );
}

function DrawerHistory({ row, printedDocTypes }: { row: TableRow; printedDocTypes?: DocType[] }) {
  const events: { date: string; status: RowStatus | "Processando"; desc: string }[] = [
    {
      date: row.dataAbertura + " 13:27",
      status: "Aguardando agendamento",
      desc: "Solicitação criada via Cora por 123456@ambev.com.br",
    },
    {
      date: row.dataAbertura + " 13:27",
      status: "Processando",
      desc: "Solicitação registrada",
    },
  ];

  if (row.status === "Recolha agendada" || row.status === "Recolha atrasada") {
    events.unshift({
      date: row.dataAtualizacao + " 09:15",
      status: "Recolha agendada" as RowStatus,
      desc: "Recolha agendada para " + row.dataAtualizacao,
    });
  }

  if (row.status === "Recolha produtiva") {
    events.unshift({
      date: row.dataAtualizacao + " 14:30",
      status: "Recolha produtiva" as RowStatus,
      desc: "Recolha finalizada como produtiva",
    });
  }

  if (row.status === "Recolha improdutiva") {
    events.unshift({
      date: row.dataAtualizacao + " 11:45",
      status: "Recolha improdutiva" as RowStatus,
      desc: "Recolha finalizada como improdutiva",
    });
  }

  // Frame 7 — print history events (only for the demo row)
  if (row.id === "0" && printedDocTypes?.includes("comprovante")) {
    events.unshift({
      date: "12/06/2026 13:34",
      status: "Recolha agendada" as RowStatus,
      desc: "Comprovante de recolha impresso por 123456@ambev.com.br.",
    });
  }
  if (row.id === "0" && printedDocTypes?.includes("os")) {
    events.unshift({
      date: "12/06/2026 13:32",
      status: "Recolha agendada" as RowStatus,
      desc: "Dados da OS impressos por 123456@ambev.com.br.",
    });
  }

  return (
    <div className="relative">
      {/* Vertical line */}
      <div
        className="absolute left-2 top-0 bottom-0 bg-gray-200"
        style={{ width: "2px", zIndex: 0 }}
      />
      <div className="flex flex-col gap-0">
        {events.map((ev, i) => {
          const dotColors: Record<string, string> = {
            positive: "#08663B",
            warning: "#DB5C00",
            negative: "#AE1E1E",
            info: "#2B83F7",
            neutral: "#666666",
          };
          const variant = rowStatusToClbVariant(ev.status);
          const dotColor = dotColors[variant] ?? "#666666";
          return (
            <div key={i} className="relative flex gap-4 pb-6 last:pb-0" style={{ paddingLeft: "24px" }}>
              {/* Dot */}
              <div
                className="absolute rounded-full flex-shrink-0"
                style={{ left: "0px", top: "4px", width: "18px", height: "18px", zIndex: 1, border: "3px solid white", boxShadow: "0 0 0 1px #E5E7EB", backgroundColor: dotColor }}
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <StatusChip status={ev.status} />
                  <span style={{ fontSize: "11px", color: "#9CA3AF" }}>
                    {ev.date}
                  </span>
                </div>
                <p style={{ fontSize: "12px", color: "#6B7280" }}>{ev.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
