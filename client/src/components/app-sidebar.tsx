import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import {
  BookOpen,
  Plus,
  ChevronDown,
  Music2,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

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

interface Stats {
  total: number;
  byStatus: Record<string, number>;
  byLineage: Record<string, number>;
  byEvidence: Record<string, number>;
}

export function AppSidebar() {
  const [location] = useLocation();

  const { data: stats } = useQuery<Stats>({
    queryKey: ["/api/stats"],
  });

  return (
    <Sidebar data-testid="sidebar">
      <SidebarHeader className="px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5" data-testid="link-home">
          <span className="text-primary font-semibold text-lg tracking-tight">
            BrassRef
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === "/" || location === ""}>
                  <Link href="/" data-testid="link-all-sources">
                    <BookOpen className="h-4 w-4" />
                    <span>All Sources</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === "/sources/new"}>
                  <Link href="/sources/new" data-testid="link-add-source">
                    <Plus className="h-4 w-4" />
                    <span>Add Source</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === "/tuner"}>
                  <Link href="/tuner" data-testid="link-tuner">
                    <Music2 className="h-4 w-4" />
                    <span>Tuner</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* Status */}
        <Collapsible defaultOpen className="group/status">
          <SidebarGroup>
            <CollapsibleTrigger className="w-full">
              <SidebarGroupLabel className="flex items-center justify-between cursor-pointer text-[11px] uppercase tracking-wider text-muted-foreground">
                <span>Status</span>
                <ChevronDown className="h-3 w-3 transition-transform group-data-[state=closed]/status:-rotate-90" />
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {STATUS_OPTIONS.map((status) => {
                    const count = stats?.byStatus[status.value] || 0;
                    return (
                      <SidebarMenuItem key={status.value}>
                        <SidebarMenuButton asChild>
                          <Link
                            href={`/?status=${status.value}`}
                            data-testid={`link-filter-status-${status.value}`}
                          >
                            <span className="flex-1 text-sm">{status.label}</span>
                            <span className="text-[11px] text-muted-foreground/70 tabular-nums">
                              {count}
                            </span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        {/* Lineage */}
        <Collapsible defaultOpen={false} className="group/lineage">
          <SidebarGroup>
            <CollapsibleTrigger className="w-full">
              <SidebarGroupLabel className="flex items-center justify-between cursor-pointer text-[11px] uppercase tracking-wider text-muted-foreground">
                <span>Lineage</span>
                <ChevronDown className="h-3 w-3 transition-transform group-data-[state=closed]/lineage:-rotate-90" />
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {LINEAGE_OPTIONS.map((lineage) => {
                    const count = stats?.byLineage[lineage] || 0;
                    return (
                      <SidebarMenuItem key={lineage}>
                        <SidebarMenuButton asChild>
                          <Link
                            href={`/?lineage=${encodeURIComponent(lineage)}`}
                            data-testid={`link-filter-lineage-${lineage.replace(/\s+/g, "-").toLowerCase()}`}
                          >
                            <span className="flex-1 text-sm truncate">{lineage}</span>
                            <span className="text-[11px] text-muted-foreground/70 tabular-nums">
                              {count}
                            </span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        {/* Evidence */}
        <Collapsible defaultOpen={false} className="group/evidence">
          <SidebarGroup>
            <CollapsibleTrigger className="w-full">
              <SidebarGroupLabel className="flex items-center justify-between cursor-pointer text-[11px] uppercase tracking-wider text-muted-foreground">
                <span>Evidence</span>
                <ChevronDown className="h-3 w-3 transition-transform group-data-[state=closed]/evidence:-rotate-90" />
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {EVIDENCE_OPTIONS.map((evidence) => {
                    const count = stats?.byEvidence[evidence] || 0;
                    return (
                      <SidebarMenuItem key={evidence}>
                        <SidebarMenuButton asChild>
                          <Link
                            href={`/?evidenceQuality=${encodeURIComponent(evidence)}`}
                            data-testid={`link-filter-evidence-${evidence.replace(/\s+/g, "-").toLowerCase()}`}
                          >
                            <span className="flex-1 text-sm truncate">{evidence}</span>
                            <span className="text-[11px] text-muted-foreground/70 tabular-nums">
                              {count}
                            </span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>
      </SidebarContent>

      <SidebarFooter className="px-5 py-4">
        <div className="text-[11px] text-muted-foreground/60">
          <span data-testid="text-total-sources">
            {stats?.total ?? 0}
          </span>
          {" "}sources
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
