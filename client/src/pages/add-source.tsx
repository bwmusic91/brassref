import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { z } from "zod";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, X } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";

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

export default function AddSource() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [selectedLineages, setSelectedLineages] = useState<string[]>([]);
  const [categoryInput, setCategoryInput] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [dissertationInput, setDissertationInput] = useState("");
  const [dissertationTags, setDissertationTags] = useState<string[]>([]);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      authors: "",
      year: undefined,
      journal: "",
      doi: "",
      url: "",
      titleOriginal: "",
      titleRomanized: "",
      language: "English",
      abstractSummary: "",
      keyFindings: "",
      notes: "",
      lineages: "[]",
      evidenceQuality: "",
      status: "found",
      dissertationTags: "[]",
      categories: "[]",
      citation: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload = {
        ...data,
        lineages: JSON.stringify(selectedLineages),
        categories: JSON.stringify(categories),
        dissertationTags: JSON.stringify(dissertationTags),
        year: data.year || null,
      };
      const res = await apiRequest("POST", "/api/sources", payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sources"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({ title: "Source added" });
      navigate("/");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const onSubmit = (data: FormData) => mutation.mutate(data);

  const toggleLineage = (lineage: string) => {
    setSelectedLineages((prev) =>
      prev.includes(lineage) ? prev.filter((l) => l !== lineage) : [...prev, lineage]
    );
  };

  const addCategory = () => {
    const trimmed = categoryInput.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories([...categories, trimmed]);
      setCategoryInput("");
    }
  };

  const addDissertationTag = () => {
    const trimmed = dissertationInput.trim();
    if (trimmed && !dissertationTags.includes(trimmed)) {
      setDissertationTags([...dissertationTags, trimmed]);
      setDissertationInput("");
    }
  };

  return (
    <div className="px-8 py-8 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Link href="/">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="font-semibold text-xl tracking-tight" data-testid="text-page-title">
          Add Source
        </h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">

          {/* Basic Info */}
          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Basic Info</h2>
            <FormField control={form.control} name="title" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Title</FormLabel>
                <FormControl><Input placeholder="Title of the source" {...field} data-testid="input-title" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="authors" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Authors</FormLabel>
                <FormControl><Input placeholder="Last, First" {...field} data-testid="input-authors" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="year" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">Year</FormLabel>
                  <FormControl><Input type="number" placeholder="2024" {...field} value={field.value ?? ""} data-testid="input-year" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="journal" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">Journal</FormLabel>
                  <FormControl><Input placeholder="Journal name" {...field} value={field.value ?? ""} data-testid="input-journal" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="doi" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">DOI</FormLabel>
                  <FormControl><Input placeholder="10.xxxx/xxxxx" {...field} value={field.value ?? ""} data-testid="input-doi" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="url" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">URL</FormLabel>
                  <FormControl><Input placeholder="https://..." {...field} value={field.value ?? ""} data-testid="input-url" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
          </section>

          <hr className="border-border/60" />

          {/* Multilingual */}
          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Multilingual</h2>
            <FormField control={form.control} name="language" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Language</FormLabel>
                <Select onValueChange={field.onChange} value={field.value ?? "English"}>
                  <FormControl>
                    <SelectTrigger data-testid="select-language"><SelectValue /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {LANGUAGES.map((lang) => (
                      <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="titleOriginal" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Original Title</FormLabel>
                <FormControl><Input placeholder="Title in original language" {...field} value={field.value ?? ""} data-testid="input-title-original" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="titleRomanized" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Romanized Title</FormLabel>
                <FormControl><Input placeholder="Romanized version" {...field} value={field.value ?? ""} data-testid="input-title-romanized" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </section>

          <hr className="border-border/60" />

          {/* Classification */}
          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Classification</h2>

            <div>
              <label className="text-sm font-medium mb-2 block">Pedagogical Lineage</label>
              <div className="flex flex-wrap gap-1.5" data-testid="lineage-selector">
                {LINEAGE_OPTIONS.map((lineage) => {
                  const isSelected = selectedLineages.includes(lineage);
                  return (
                    <button
                      key={lineage}
                      type="button"
                      onClick={() => toggleLineage(lineage)}
                      className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                        isSelected
                          ? "bg-foreground text-background border-foreground"
                          : "bg-transparent text-muted-foreground border-border hover:border-foreground/30"
                      }`}
                      data-testid={`badge-lineage-${lineage.replace(/\s+/g, "-").toLowerCase()}`}
                    >
                      {lineage}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="evidenceQuality" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">Evidence Quality</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? ""}>
                    <FormControl>
                      <SelectTrigger data-testid="select-evidence-quality"><SelectValue placeholder="Select…" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EVIDENCE_OPTIONS.map((e) => (
                        <SelectItem key={e} value={e}>{e}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">Status</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? "found"}>
                    <FormControl>
                      <SelectTrigger data-testid="select-status"><SelectValue /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Tags */}
            <div>
              <label className="text-sm font-medium mb-1.5 block">Dissertation Tags</label>
              <div className="flex gap-2 mb-2">
                <Input
                  placeholder="e.g. Chapter 2, RQ1"
                  value={dissertationInput}
                  onChange={(e) => setDissertationInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addDissertationTag(); } }}
                  className="h-8 text-sm"
                  data-testid="input-dissertation-tag"
                />
                <Button type="button" variant="secondary" size="sm" onClick={addDissertationTag} data-testid="button-add-dissertation-tag">Add</Button>
              </div>
              {dissertationTags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {dissertationTags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs gap-1">
                      {tag}
                      <X className="h-3 w-3 cursor-pointer" onClick={() => setDissertationTags(dissertationTags.filter((t) => t !== tag))} />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 block">Categories</label>
              <div className="flex gap-2 mb-2">
                <Input
                  placeholder="e.g. Embouchure, Air Support"
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCategory(); } }}
                  className="h-8 text-sm"
                  data-testid="input-category"
                />
                <Button type="button" variant="secondary" size="sm" onClick={addCategory} data-testid="button-add-category">Add</Button>
              </div>
              {categories.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {categories.map((cat) => (
                    <Badge key={cat} variant="secondary" className="text-xs gap-1">
                      {cat}
                      <X className="h-3 w-3 cursor-pointer" onClick={() => setCategories(categories.filter((c) => c !== cat))} />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </section>

          <hr className="border-border/60" />

          {/* Notes */}
          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Notes</h2>
            <FormField control={form.control} name="abstractSummary" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Abstract / Summary</FormLabel>
                <FormControl><Textarea placeholder="Brief summary…" rows={3} {...field} value={field.value ?? ""} data-testid="input-abstract" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="keyFindings" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Key Findings</FormLabel>
                <FormControl><Textarea placeholder="Key findings or insights…" rows={3} {...field} value={field.value ?? ""} data-testid="input-key-findings" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="notes" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Personal Notes</FormLabel>
                <FormControl><Textarea placeholder="Your notes…" rows={3} {...field} value={field.value ?? ""} data-testid="input-notes" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </section>

          <hr className="border-border/60" />

          {/* Citation */}
          <section className="space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Citation</h2>
            <FormField control={form.control} name="citation" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Turabian Citation</FormLabel>
                <FormControl><Textarea placeholder="Full Turabian-style citation…" rows={3} {...field} value={field.value ?? ""} data-testid="input-citation" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </section>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" size="sm" disabled={mutation.isPending} data-testid="button-save-source">
              {mutation.isPending ? "Saving…" : "Save Source"}
            </Button>
            <Link href="/">
              <Button type="button" variant="ghost" size="sm" data-testid="button-cancel">Cancel</Button>
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
