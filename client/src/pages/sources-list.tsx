import { useQuery } from "@tanstack/react-query";
import { Link, useSearch } from "wouter";
import { useState, useEffect } from "react";
import type { Source } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Search, BookOpen, X, FileText } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

const STATUS_OPTIONS = [
  { value: "found", label: "Found" },
  { value: "skimmed", label: "Skimmed" },
  { value: "read", label: "Read" },
  { value: "annotated", label: "Annotated" },
  { value: "cited", label: "Cited" },
];

const LINEAGE_OPTIONS = [
  "Arnold Jacobs / Song and Wind",
  "Vincent Cichowicz",
  "Philip Farkas",
  "Claude Gordon",
  "Carmine Caruso",
  "James Stamp",
  "William Adam",
  "Herbert L. Clarke",
  "Max Schlossberg",
  "Motor Learning / Ecological Dynamics",
  "Other",
];

const EVIDENCE_OPTIONS = [
  "Anecdotal / Historical",
  "Descriptive / Qualitative",
  "Quasi-Experimental",
  "Experimental",
  "Meta-Analysis / Review",
];

function statusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function SourceRow({ source }: { source: Source }) {
  const lineages = (() => {
    try { return JSON.parse(source.lineages || "[]") as string[]; }
    catch { return []; }
  })();

  return (
    <Link href={`/sources/${source.id}`}>
      <div
        className="group flex items-baseline gap-4 py-3.5 px-1 border-b border-border/60 hover:bg-muted/40 transition-colors cursor-pointer"
        data-testid={`card-source-${source.id}`}
      >
        {/* Title + metadata */}
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-[15px] leading-snug text-foreground group-hover:text-primary transition-colors truncate flex items-center gap-1.5">
            {source.fileName && <FileText className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />}
            {source.title}
          </h3>
          <p className="text-[13px] text-muted-foreground mt-0.5 truncate">
            {source.authors}
            {source.year ? `, ${source.year}` : ""}
            {source.journal ? ` — ${source.journal}` : ""}
          </p>
        </div>

        {/* Lineage — show first only */}
        {lineages.length > 0 && (
          <span className="hidden sm:block text-[11px] text-muted-foreground shrink-0 max-w-[160px] truncate">
            {lineages[0]}
          </span>
        )}

        {/* Evidence */}
        {source.evidenceQuality && (
          <span className="hidden md:block text-[11px] text-muted-foreground shrink-0 max-w-[140px] truncate">
            {source.evidenceQuality}
          </span>
        )}

        {/* Language (only if non-English) */}
        {source.language && source.language !== "English" && (
          <span className="hidden lg:block text-[11px] text-muted-foreground/70 shrink-0">
            {source.language}
          </span>
        )}

        {/* Status */}
        <span
          className="text-[11px] font-medium tracking-wide uppercase shrink-0 text-muted-foreground"
          data-testid={`badge-status-${source.id}`}
        >
          {statusLabel(source.status || "found")}
        </span>
      </div>
    </Link>
  );
}

function SourceRowSkeleton() {
  return (
    <div className="flex items-center gap-4 py-3.5 px-1 border-b border-border/60">
      <div className="flex-1">
        <Skeleton className="h-4 w-3/5 mb-1.5" />
        <Skeleton className="h-3 w-2/5" />
      </div>
      <Skeleton className="h-3 w-16" />
    </div>
  );
}

export default function SourcesList() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);

  const [search, setSearch] = useState(params.get("search") || "");
  const [status, setStatus] = useState(params.get("status") || "");
  const [lineage, setLineage] = useState(params.get("lineage") || "");
  const [evidenceQuality, setEvidenceQuality] = useState(params.get("evidenceQuality") || "");

  useEffect(() => {
    const p = new URLSearchParams(searchString);
    setStatus(p.get("status") || "");
    setLineage(p.get("lineage") || "");
    setEvidenceQuality(p.get("evidenceQuality") || "");
    if (p.get("search")) setSearch(p.get("search") || "");
  }, [searchString]);

  const queryParams = new URLSearchParams();
  if (search) queryParams.set("search", search);
  if (status) queryParams.set("status", status);
  if (lineage) queryParams.set("lineage", lineage);
  if (evidenceQuality) queryParams.set("evidenceQuality", evidenceQuality);
  const queryString = queryParams.toString();

  const { data: sources, isLoading } = useQuery<Source[]>({
    queryKey: ["/api/sources", queryString],
    queryFn: async () => {
      const url = queryString ? `/api/sources?${queryString}` : "/api/sources";
      const res = await apiRequest("GET", url);
      return res.json();
    },
  });

  const hasFilters = status || lineage || evidenceQuality || search;

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setLineage("");
    setEvidenceQuality("");
  };

  return (
    <div className="px-8 py-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1 className="font-semibold text-xl tracking-tight" data-testid="text-page-title">
            Sources
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isLoading ? "Loading…" : `${sources?.length || 0} source${(sources?.length || 0) !== 1 ? "s" : ""}`}
            {hasFilters ? " (filtered)" : ""}
          </p>
        </div>
        <Link href="/sources/new">
          <Button size="sm" data-testid="button-add-source">
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Source
          </Button>
        </Link>
      </div>

      {/* Filter bar — clean, inline */}
      <div className="flex flex-wrap items-center gap-2 mb-6" data-testid="filter-bar">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm"
            data-testid="input-search"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[120px] h-8 text-sm" data-testid="select-status">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={lineage} onValueChange={setLineage}>
          <SelectTrigger className="w-[150px] h-8 text-sm" data-testid="select-lineage">
            <SelectValue placeholder="Lineage" />
          </SelectTrigger>
          <SelectContent>
            {LINEAGE_OPTIONS.map((l) => (
              <SelectItem key={l} value={l}>{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={evidenceQuality} onValueChange={setEvidenceQuality}>
          <SelectTrigger className="w-[140px] h-8 text-sm" data-testid="select-evidence">
            <SelectValue placeholder="Evidence" />
          </SelectTrigger>
          <SelectContent>
            {EVIDENCE_OPTIONS.map((e) => (
              <SelectItem key={e} value={e}>{e}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 text-xs" data-testid="button-clear-filters">
            <X className="h-3 w-3 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Source list */}
      {isLoading ? (
        <div>
          {Array.from({ length: 6 }).map((_, i) => (
            <SourceRowSkeleton key={i} />
          ))}
        </div>
      ) : sources && sources.length > 0 ? (
        <div data-testid="sources-grid">
          {sources.map((source) => (
            <SourceRow key={source.id} source={source} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center" data-testid="empty-state">
          <BookOpen className="h-8 w-8 text-muted-foreground/30 mb-4" />
          <h2 className="font-semibold text-base mb-1">
            {hasFilters ? "No matching sources" : "No sources yet"}
          </h2>
          <p className="text-sm text-muted-foreground mb-5 max-w-sm">
            {hasFilters
              ? "Try adjusting your filters or search terms."
              : "Add your first research source to begin building your library."}
          </p>
          {!hasFilters && (
            <Link href="/sources/new">
              <Button size="sm" data-testid="button-add-first-source">
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Source
              </Button>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
