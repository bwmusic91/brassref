import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import type { Source } from "@shared/schema";
import { insertSourceSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Trash2, X, ExternalLink, Upload, FileText, Download } from "lucide-react";
import { useRef } from "react";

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

const STATUS_OPTIONS = [
  { value: "found", label: "Found" },
  { value: "skimmed", label: "Skimmed" },
  { value: "read", label: "Read" },
  { value: "annotated", label: "Annotated" },
  { value: "cited", label: "Cited" },
];

const LANGUAGES = [
  "English", "German", "French", "Italian", "Spanish", "Portuguese",
  "Japanese", "Chinese", "Korean", "Russian", "Czech", "Hungarian",
  "Polish", "Danish", "Dutch", "Swedish", "Other",
];

const formSchema = insertSourceSchema.extend({
  title: z.string().min(1, "Title is required"),
  authors: z.string().min(1, "Authors are required"),
  year: z.coerce.number().nullable().optional(),
});

type FormData = z.infer<typeof formSchema>;

function DetailSkeleton() {
  return (
    <div className="px-8 py-8 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Skeleton className="h-9 w-9 rounded-md" />
        <Skeleton className="h-6 w-64" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-4 w-96" />
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-px w-full mt-6" />
        <Skeleton className="h-4 w-48 mt-6" />
        <Skeleton className="h-4 w-80" />
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-2">
      <dt className="text-[11px] uppercase tracking-wider text-muted-foreground mb-0.5">{label}</dt>
      <dd className="text-sm text-foreground">{children}</dd>
    </div>
  );
}

export default function SourceDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [selectedLineages, setSelectedLineages] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryInput, setCategoryInput] = useState("");
  const [dissertationTags, setDissertationTags] = useState<string[]>([]);
  const [dissertationInput, setDissertationInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const { data: source, isLoading } = useQuery<Source>({
    queryKey: ["/api/sources", id],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/sources/${id}`);
      return res.json();
    },
    enabled: !!id,
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "", authors: "", year: undefined, journal: "", doi: "", url: "",
      titleOriginal: "", titleRomanized: "", language: "English",
      abstractSummary: "", keyFindings: "", notes: "",
      lineages: "[]", evidenceQuality: "", status: "found",
      dissertationTags: "[]", categories: "[]", citation: "",
    },
  });

  const populateForm = (src: Source) => {
    form.reset({
      title: src.title, authors: src.authors, year: src.year ?? undefined,
      journal: src.journal ?? "", doi: src.doi ?? "", url: src.url ?? "",
      titleOriginal: src.titleOriginal ?? "", titleRomanized: src.titleRomanized ?? "",
      language: src.language ?? "English", abstractSummary: src.abstractSummary ?? "",
      keyFindings: src.keyFindings ?? "", notes: src.notes ?? "",
      evidenceQuality: src.evidenceQuality ?? "", status: src.status ?? "found",
      citation: src.citation ?? "", lineages: src.lineages ?? "[]",
      categories: src.categories ?? "[]", dissertationTags: src.dissertationTags ?? "[]",
    });
    try { setSelectedLineages(JSON.parse(src.lineages || "[]")); } catch { setSelectedLineages([]); }
    try { setCategories(JSON.parse(src.categories || "[]")); } catch { setCategories([]); }
    try { setDissertationTags(JSON.parse(src.dissertationTags || "[]")); } catch { setDissertationTags([]); }
  };

  const prevSourceId = useState<number | null>(null);
  if (source && prevSourceId[0] !== source.id) {
    prevSourceId[1](source.id);
    populateForm(source);
  }

  const updateMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload = {
        ...data,
        lineages: JSON.stringify(selectedLineages),
        categories: JSON.stringify(categories),
        dissertationTags: JSON.stringify(dissertationTags),
        year: data.year || null,
      };
      const res = await apiRequest("PATCH", `/api/sources/${id}`, payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sources"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({ title: "Saved" });
      setIsEditing(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => { await apiRequest("DELETE", `/api/sources/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sources"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({ title: "Deleted" });
      navigate("/");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const toggleLineage = (lineage: string) => {
    setSelectedLineages((prev) =>
      prev.includes(lineage) ? prev.filter((l) => l !== lineage) : [...prev, lineage]
    );
  };

  const addCategory = () => {
    const trimmed = categoryInput.trim();
    if (trimmed && !categories.includes(trimmed)) { setCategories([...categories, trimmed]); setCategoryInput(""); }
  };

  const addDissertationTag = () => {
    const trimmed = dissertationInput.trim();
    if (trimmed && !dissertationTags.includes(trimmed)) { setDissertationTags([...dissertationTags, trimmed]); setDissertationInput(""); }
  };

  if (isLoading) return <DetailSkeleton />;

  if (!source) {
    return (
      <div className="px-8 py-8 max-w-2xl mx-auto text-center py-20">
        <h2 className="font-semibold text-base mb-1">Source not found</h2>
        <p className="text-sm text-muted-foreground mb-4">This source may have been deleted.</p>
        <Link href="/"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button></Link>
      </div>
    );
  }

  // --- VIEW MODE ---
  if (!isEditing) {
    const lineages = (() => { try { return JSON.parse(source.lineages || "[]") as string[]; } catch { return []; } })();
    const cats = (() => { try { return JSON.parse(source.categories || "[]") as string[]; } catch { return []; } })();
    const dissTags = (() => { try { return JSON.parse(source.dissertationTags || "[]") as string[]; } catch { return []; } })();

    return (
      <div className="px-8 py-8 max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-start gap-3 mb-2">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold text-xl tracking-tight leading-snug" data-testid="text-source-title">
              {source.title}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {source.authors}{source.year ? `, ${source.year}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 ml-12 mb-8">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {source.status || "found"}
          </span>
          {source.language && source.language !== "English" && (
            <>
              <span className="text-muted-foreground/40">·</span>
              <span className="text-[11px] text-muted-foreground">{source.language}</span>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 mb-8">
          <Button size="sm" onClick={() => { setIsEditing(true); populateForm(source); }} data-testid="button-edit">
            Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-destructive" data-testid="button-delete">
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this source?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently remove this source from your library.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteMutation.mutate()} className="bg-destructive text-destructive-foreground" data-testid="button-confirm-delete">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Fields as definition list */}
        <dl className="space-y-0">
          {source.journal && <Field label="Journal"><span className="italic">{source.journal}</span></Field>}
          {source.doi && <Field label="DOI"><span className="font-mono text-xs">{source.doi}</span></Field>}
          {source.url && (
            <Field label="URL">
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1 text-sm">
                {source.url.length > 60 ? source.url.slice(0, 60) + "…" : source.url}
                <ExternalLink className="h-3 w-3" />
              </a>
            </Field>
          )}

          {(source.titleOriginal || source.titleRomanized) && (
            <>
              <div className="pt-4 pb-2"><hr className="border-border/60" /></div>
              {source.titleOriginal && <Field label="Original Title">{source.titleOriginal}</Field>}
              {source.titleRomanized && <Field label="Romanized">{source.titleRomanized}</Field>}
            </>
          )}

          {source.evidenceQuality && (
            <>
              <div className="pt-4 pb-2"><hr className="border-border/60" /></div>
              <Field label="Evidence Quality">{source.evidenceQuality}</Field>
            </>
          )}
          {lineages.length > 0 && (
            <Field label="Lineage">
              <span className="text-sm">{lineages.join(", ")}</span>
            </Field>
          )}
          {dissTags.length > 0 && (
            <Field label="Dissertation Tags">
              <span className="text-sm">{dissTags.join(", ")}</span>
            </Field>
          )}
          {cats.length > 0 && (
            <Field label="Categories">
              <span className="text-sm">{cats.join(", ")}</span>
            </Field>
          )}

          {(source.abstractSummary || source.keyFindings || source.notes) && (
            <>
              <div className="pt-4 pb-2"><hr className="border-border/60" /></div>
              {source.abstractSummary && <Field label="Summary"><span className="whitespace-pre-wrap">{source.abstractSummary}</span></Field>}
              {source.keyFindings && <Field label="Key Findings"><span className="whitespace-pre-wrap">{source.keyFindings}</span></Field>}
              {source.notes && <Field label="Notes"><span className="whitespace-pre-wrap">{source.notes}</span></Field>}
            </>
          )}

          {source.citation && (
            <>
              <div className="pt-4 pb-2"><hr className="border-border/60" /></div>
              <Field label="Turabian Citation">
                <span className="font-mono text-xs leading-relaxed whitespace-pre-wrap">{source.citation}</span>
              </Field>
            </>
          )}
        </dl>

        {/* File attachment section */}
        <div className="mt-8 pt-6 border-t border-border/60">
          <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-3">Attached File</h2>
          {source.fileName ? (
            <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50">
              <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" data-testid="text-file-name">{source.fileName}</p>
              </div>
              <a
                href={`/api/sources/${source.id}/file`}
                download
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                data-testid="link-download-file"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive text-xs h-7"
                onClick={async () => {
                  await apiRequest("DELETE", `/api/sources/${source.id}/file`);
                  queryClient.invalidateQueries({ queryKey: ["/api/sources", id] });
                  toast({ title: "File removed" });
                }}
                data-testid="button-remove-file"
              >
                Remove
              </Button>
            </div>
          ) : (
            <div>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".pdf,.epub,.doc,.docx,.txt,.rtf,.odt"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setIsUploading(true);
                  try {
                    const formData = new FormData();
                    formData.append("file", file);
                    const res = await fetch(`/api/sources/${source.id}/upload`, {
                      method: "POST",
                      body: formData,
                    });
                    if (!res.ok) throw new Error("Upload failed");
                    queryClient.invalidateQueries({ queryKey: ["/api/sources", id] });
                    toast({ title: "File uploaded" });
                  } catch (err: any) {
                    toast({ title: "Error", description: err.message, variant: "destructive" });
                  } finally {
                    setIsUploading(false);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }
                }}
                data-testid="input-file-upload"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                data-testid="button-upload-file"
              >
                <Upload className="h-3.5 w-3.5 mr-1.5" />
                {isUploading ? "Uploading…" : "Upload PDF or Document"}
              </Button>
              <p className="text-xs text-muted-foreground mt-1.5">PDF, EPUB, DOC, DOCX, TXT, RTF, or ODT — up to 50 MB</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- EDIT MODE ---
  return (
    <div className="px-8 py-8 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Button variant="ghost" size="icon" onClick={() => setIsEditing(false)} data-testid="button-cancel-edit">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="font-semibold text-xl tracking-tight" data-testid="text-page-title">Edit Source</h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((d) => updateMutation.mutate(d))} className="space-y-10">

          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Basic Info</h2>
            <FormField control={form.control} name="title" render={({ field }) => (
              <FormItem><FormLabel className="text-sm">Title</FormLabel><FormControl><Input {...field} data-testid="input-edit-title" /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="authors" render={({ field }) => (
              <FormItem><FormLabel className="text-sm">Authors</FormLabel><FormControl><Input {...field} data-testid="input-edit-authors" /></FormControl><FormMessage /></FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="year" render={({ field }) => (
                <FormItem><FormLabel className="text-sm">Year</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ""} data-testid="input-edit-year" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="journal" render={({ field }) => (
                <FormItem><FormLabel className="text-sm">Journal</FormLabel><FormControl><Input {...field} value={field.value ?? ""} data-testid="input-edit-journal" /></FormControl><FormMessage /></FormItem>
              )} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="doi" render={({ field }) => (
                <FormItem><FormLabel className="text-sm">DOI</FormLabel><FormControl><Input {...field} value={field.value ?? ""} data-testid="input-edit-doi" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="url" render={({ field }) => (
                <FormItem><FormLabel className="text-sm">URL</FormLabel><FormControl><Input {...field} value={field.value ?? ""} data-testid="input-edit-url" /></FormControl><FormMessage /></FormItem>
              )} />
            </div>
          </section>

          <hr className="border-border/60" />

          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Multilingual</h2>
            <FormField control={form.control} name="language" render={({ field }) => (
              <FormItem><FormLabel className="text-sm">Language</FormLabel>
                <Select onValueChange={field.onChange} value={field.value ?? "English"}>
                  <FormControl><SelectTrigger data-testid="select-edit-language"><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>{LANGUAGES.map((lang) => <SelectItem key={lang} value={lang}>{lang}</SelectItem>)}</SelectContent>
                </Select><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="titleOriginal" render={({ field }) => (
              <FormItem><FormLabel className="text-sm">Original Title</FormLabel><FormControl><Input {...field} value={field.value ?? ""} data-testid="input-edit-title-original" /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="titleRomanized" render={({ field }) => (
              <FormItem><FormLabel className="text-sm">Romanized Title</FormLabel><FormControl><Input {...field} value={field.value ?? ""} data-testid="input-edit-title-romanized" /></FormControl><FormMessage /></FormItem>
            )} />
          </section>

          <hr className="border-border/60" />

          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Classification</h2>
            <div>
              <label className="text-sm font-medium mb-2 block">Pedagogical Lineage</label>
              <div className="flex flex-wrap gap-1.5" data-testid="edit-lineage-selector">
                {LINEAGE_OPTIONS.map((lineage) => {
                  const isSelected = selectedLineages.includes(lineage);
                  return (
                    <button key={lineage} type="button" onClick={() => toggleLineage(lineage)}
                      className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${isSelected ? "bg-foreground text-background border-foreground" : "bg-transparent text-muted-foreground border-border hover:border-foreground/30"}`}>
                      {lineage}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="evidenceQuality" render={({ field }) => (
                <FormItem><FormLabel className="text-sm">Evidence Quality</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? ""}>
                    <FormControl><SelectTrigger data-testid="select-edit-evidence"><SelectValue placeholder="Select…" /></SelectTrigger></FormControl>
                    <SelectContent>{EVIDENCE_OPTIONS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                  </Select><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem><FormLabel className="text-sm">Status</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? "found"}>
                    <FormControl><SelectTrigger data-testid="select-edit-status"><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>{STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                  </Select><FormMessage /></FormItem>
              )} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Dissertation Tags</label>
              <div className="flex gap-2 mb-2">
                <Input placeholder="e.g. Chapter 2, RQ1" value={dissertationInput} onChange={(e) => setDissertationInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addDissertationTag(); } }} className="h-8 text-sm" data-testid="input-edit-dissertation-tag" />
                <Button type="button" variant="secondary" size="sm" onClick={addDissertationTag}>Add</Button>
              </div>
              {dissertationTags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {dissertationTags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs gap-1">{tag}<X className="h-3 w-3 cursor-pointer" onClick={() => setDissertationTags(dissertationTags.filter((t) => t !== tag))} /></Badge>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Categories</label>
              <div className="flex gap-2 mb-2">
                <Input placeholder="e.g. Embouchure" value={categoryInput} onChange={(e) => setCategoryInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCategory(); } }} className="h-8 text-sm" data-testid="input-edit-category" />
                <Button type="button" variant="secondary" size="sm" onClick={addCategory}>Add</Button>
              </div>
              {categories.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {categories.map((cat) => (
                    <Badge key={cat} variant="secondary" className="text-xs gap-1">{cat}<X className="h-3 w-3 cursor-pointer" onClick={() => setCategories(categories.filter((c) => c !== cat))} /></Badge>
                  ))}
                </div>
              )}
            </div>
          </section>

          <hr className="border-border/60" />

          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Notes</h2>
            <FormField control={form.control} name="abstractSummary" render={({ field }) => (
              <FormItem><FormLabel className="text-sm">Summary</FormLabel><FormControl><Textarea rows={3} {...field} value={field.value ?? ""} data-testid="input-edit-abstract" /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="keyFindings" render={({ field }) => (
              <FormItem><FormLabel className="text-sm">Key Findings</FormLabel><FormControl><Textarea rows={3} {...field} value={field.value ?? ""} data-testid="input-edit-key-findings" /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="notes" render={({ field }) => (
              <FormItem><FormLabel className="text-sm">Personal Notes</FormLabel><FormControl><Textarea rows={3} {...field} value={field.value ?? ""} data-testid="input-edit-notes" /></FormControl><FormMessage /></FormItem>
            )} />
          </section>

          <hr className="border-border/60" />

          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Citation</h2>
            <FormField control={form.control} name="citation" render={({ field }) => (
              <FormItem><FormLabel className="text-sm">Turabian Citation</FormLabel><FormControl><Textarea rows={3} {...field} value={field.value ?? ""} data-testid="input-edit-citation" /></FormControl><FormMessage /></FormItem>
            )} />
          </section>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" size="sm" disabled={updateMutation.isPending} data-testid="button-save-edit">
              {updateMutation.isPending ? "Saving…" : "Save Changes"}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditing(false)} data-testid="button-cancel-edit-form">Cancel</Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
