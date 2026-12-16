"use client";

import * as React from "react";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  ClipboardCheck,
  Download,
  FileText,
  FileUp,
  Inbox,
  MoreHorizontal,
  Pencil,
  Plus,
  ScrollText,
  Trash2,
} from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { StageTracker } from "@/components/ui/stage-tracker";
import { StatTile } from "@/components/ui/stat-tile";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Timeline } from "@/components/ui/timeline";
import { toast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { REGIONS } from "@/components/landing/regions";

/* -------------------------------------------------------------------------- */
/* Sample data (fictional)                                                     */
/* -------------------------------------------------------------------------- */

type CentreRow = { id: string; centre: string; region: string; capacity: number; status: string };

const CENTRES: CentreRow[] = [
  { id: "c1", centre: "Sunrise Early Learners", region: "Region 4", capacity: 48, status: "Licence issued" },
  { id: "c2", centre: "Little Kiskadee Day Care", region: "Region 6", capacity: 30, status: "Under review" },
  { id: "c3", centre: "Riverside Play School", region: "Region 3", capacity: 24, status: "Documents requested" },
  { id: "c4", centre: "Bartica Bright Start", region: "Region 7", capacity: 18, status: "Inspection scheduled" },
  { id: "c5", centre: "Linden Tiny Steps", region: "Region 10", capacity: 36, status: "Licence issued" },
  { id: "c6", centre: "Essequibo Coast Nursery", region: "Region 2", capacity: 22, status: "Submitted" },
];

const STATUS_TONE: Record<string, "info" | "warn" | "success" | "neutral"> = {
  "Licence issued": "success",
  "Under review": "info",
  "Documents requested": "warn",
  "Inspection scheduled": "info",
  Submitted: "info",
};

const COLUMNS: DataTableColumn<CentreRow>[] = [
  { key: "centre", header: "Centre", sortable: true, cell: (r) => <span className="font-medium text-foreground">{r.centre}</span> },
  { key: "region", header: "Region", sortable: true },
  { key: "capacity", header: "Capacity", sortable: true, align: "right" },
  { key: "status", header: "Status", sortable: true, cell: (r) => <Badge tone={STATUS_TONE[r.status] ?? "neutral"} dot>{r.status}</Badge> },
];

const STAGES = [
  { id: "draft", label: "Draft" },
  { id: "submitted", label: "Submitted" },
  { id: "review", label: "Under review" },
  { id: "approved", label: "Approved" },
  { id: "scheduled", label: "Inspection scheduled" },
  { id: "inspected", label: "Inspection complete" },
  { id: "issued", label: "Licence issued" },
];

const FAMILIES = [
  ["brand", "Brand green"],
  ["gold", "Gold"],
  ["ink", "Neutral"],
  ["success", "Success"],
  ["warning", "Warning"],
  ["danger", "Danger"],
  ["info", "Info"],
] as const;

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

const SURFACES = [
  ["background", "Background"],
  ["surface", "Surface"],
  ["raised", "Raised"],
  ["sunken", "Sunken"],
  ["line", "Line"],
  ["line-strong", "Line strong"],
  ["primary", "Primary"],
  ["masthead", "Masthead"],
] as const;

/* -------------------------------------------------------------------------- */

export function Gallery() {
  return (
    <div className="mt-10 space-y-16">
      <Section id="palette" title="Palette" note="The same tokens, resolved in the light and the dark theme.">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <ThemeSpecimen theme="light" />
          <ThemeSpecimen theme="dark" />
        </div>
      </Section>

      <Section id="type" title="Typography" note="Fraunces for display headings, IBM Plex Sans for text and controls, IBM Plex Mono for reference numbers.">
        <Card>
          <CardContent className="space-y-6">
            <div>
              <Caption>Display · Fraunces</Caption>
              <p className="font-display text-display text-brand-900" style={{ fontVariationSettings: '"wght" 520, "SOFT" 40' }}>
                Licensed childcare, in every region.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <Caption>Headings</Caption>
                <h1 className="text-3xl">Heading one</h1>
                <h2 className="text-2xl">Heading two</h2>
                <h3 className="text-lg">Heading three</h3>
                <h4 className="text-base">Heading four</h4>
              </div>
              <div className="space-y-3">
                <Caption>Text · IBM Plex Sans</Caption>
                <p className="text-base leading-relaxed">
                  Body text. A licence shows that a day care centre met the standards when it was last inspected.
                </p>
                <p className="text-sm text-muted">Secondary text, used for hints and supporting detail.</p>
                <p className="font-mono text-sm text-ink-700">CPA-LIC-2026-000418</p>
                <p className="tabular text-2xl font-semibold">1,284</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </Section>

      <Section id="actions" title="Buttons">
        <Card>
          <CardContent className="space-y-6">
            <Row label="Variants">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="gold">Gold</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="link">Link</Button>
            </Row>
            <Row label="Sizes">
              <Button size="sm">Small</Button>
              <Button>Medium</Button>
              <Button size="lg">Large</Button>
              <Tooltip label="Add a centre">
                <Button size="icon" variant="secondary" aria-label="Add a centre">
                  <Plus />
                </Button>
              </Tooltip>
            </Row>
            <Row label="States">
              <Button>
                Continue <ArrowRight />
              </Button>
              <Button variant="secondary">
                <Download /> Download
              </Button>
              <Button loading>Saving</Button>
              <Button disabled>Disabled</Button>
            </Row>
            <Row label="On green">
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-masthead p-4">
                <Button variant="inverse">Sign in</Button>
                <Button variant="gold">Find a day care</Button>
              </div>
            </Row>
          </CardContent>
        </Card>
      </Section>

      <Section id="forms" title="Forms">
        <Card>
          <CardContent>
            <FormDemo />
          </CardContent>
        </Card>
      </Section>

      <Section id="status" title="Badges and status">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Badge tones</CardTitle>
              <CardDescription>Meaning is always in the label. Colour and the dot reinforce it.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Badge tone="neutral" dot>Draft</Badge>
              <Badge tone="info" dot>Under review</Badge>
              <Badge tone="warn" dot>Documents requested</Badge>
              <Badge tone="success" dot>Licence issued</Badge>
              <Badge tone="danger" dot>Denied</Badge>
              <Badge tone="brand">CPA officer</Badge>
              <Badge tone="gold">Centre of Excellence</Badge>
              <Badge tone="neutral" size="sm">Small</Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Avatars</CardTitle>
              <CardDescription>Initials on a tint; an image when one exists.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Avatar name="Sample Provider" size="sm" />
              <Avatar name="Sample Officer" />
              <Avatar name="Sample Inspector" size="lg" />
            </CardContent>
          </Card>
        </div>

        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Stage tracker</CardTitle>
            <CardDescription>Application status: done, current, upcoming. Collapses to a bar on phones.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-10">
            <StageTracker stages={STAGES} currentIndex={2} />
            <StageTracker stages={STAGES} currentIndex={6} />
            <StageTracker stages={STAGES} currentIndex={-1} failed failedLabel="Application withdrawn" />
          </CardContent>
        </Card>
      </Section>

      <Section id="data" title="Data display">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="New applications" value="12" tone="info" icon={<Inbox />} hint="awaiting first review" />
          <StatTile label="Inspections this week" value="7" tone="brand" icon={<CalendarCheck />} delta={{ value: "+2", direction: "up", good: true }} hint="vs last week" />
          <StatTile label="Documents requested" value="5" tone="warn" icon={<FileText />} />
          <StatTile label="Licensed centres" value="128" tone="success" icon={<Building2 />} href="#data" hint="open the register" />
        </div>

        <div className="mt-4">
          <DataTable
            columns={COLUMNS}
            rows={CENTRES}
            caption="Sample centres"
            filterPlaceholder="Filter centres"
            initialSort={{ key: "centre", dir: "asc" }}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle>Table</CardTitle>
              <CardDescription>Static rows from a server component.</CardDescription>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Region</TableHead>
                  <TableHead>Principal town</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {REGIONS.slice(0, 4).map((r) => (
                  <TableRow key={r.number}>
                    <TableCell>
                      <span className="font-medium text-foreground">Region {r.number}</span> · {r.name}
                    </TableCell>
                    <TableCell>{r.town}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
              <CardDescription>Case activity, newest first.</CardDescription>
            </CardHeader>
            <CardContent>
              <Timeline
                items={[
                  { id: "t1", title: "Licence issued", time: "12 Dec, 10:14", tone: "success", icon: <ScrollText />, actor: "by a CPA officer" },
                  { id: "t2", title: "Inspection completed", time: "9 Dec, 15:40", tone: "info", icon: <ClipboardCheck />, description: "All standards met. No follow-up needed." },
                  { id: "t3", title: "Document uploaded", time: "2 Dec, 09:05", tone: "info", icon: <FileUp /> },
                  { id: "t4", title: "Application submitted", time: "28 Nov, 11:22", tone: "brand" },
                ]}
              />
            </CardContent>
          </Card>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Card</CardTitle>
              <CardDescription>Header, content and footer.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-ink-700">
              Cards group one subject. They are not nested inside other cards.
            </CardContent>
            <CardFooter>
              <Button size="sm">Save</Button>
              <Button size="sm" variant="ghost">
                Cancel
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Skeleton</CardTitle>
              <CardDescription>Holds the layout while content loads.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-2/5" />
                  <Skeleton className="h-3 w-3/5" />
                </div>
              </div>
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        </div>
      </Section>

      <Section id="overlays" title="Overlays">
        <Card>
          <CardContent className="flex flex-wrap gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="secondary">Open dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Request more documents?</DialogTitle>
                  <DialogDescription>
                    The provider is told what is missing and the application waits until they reply.
                  </DialogDescription>
                </DialogHeader>
                <Field label="Message to the provider" htmlFor="dialog-note">
                  <Textarea id="dialog-note" placeholder="Say exactly which document is needed and why." />
                </Field>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="ghost">Cancel</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button onClick={() => toast.success("Request sent", { description: "The provider has been notified." })}>
                      Send request
                    </Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant="secondary">Open sheet</Button>
              </SheetTrigger>
              <SheetContent side="right">
                <SheetHeader>
                  <SheetTitle>Sunrise Early Learners</SheetTitle>
                  <SheetDescription>Region 4 · Demerara-Mahaica</SheetDescription>
                </SheetHeader>
                <SheetBody className="space-y-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted">Status</span>
                    <Badge tone="success" dot>Licence issued</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted">Capacity</span>
                    <span className="tabular font-medium">48 children</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted">Reference</span>
                    <span className="font-mono text-xs">CPA-LIC-2026-000418</span>
                  </div>
                </SheetBody>
                <SheetFooter>
                  <SheetClose asChild>
                    <Button variant="secondary">Close</Button>
                  </SheetClose>
                </SheetFooter>
              </SheetContent>
            </Sheet>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary">
                  <MoreHorizontal /> Menu
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>Application</DropdownMenuLabel>
                <DropdownMenuItem>
                  <Pencil /> Edit details
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Download /> Download summary
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem tone="danger">
                  <Trash2 /> Withdraw
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip label="Tooltips name icon-only controls">
              <Button variant="secondary">Hover or focus me</Button>
            </Tooltip>
          </CardContent>
        </Card>
      </Section>

      <Section id="navigation" title="Navigation">
        <Card>
          <CardContent className="space-y-8">
            <div>
              <Caption>Breadcrumbs</Caption>
              <Breadcrumbs
                items={[
                  { label: "Provider Portal", href: "#navigation" },
                  { label: "Applications", href: "#navigation" },
                  { label: "Sunrise Early Learners" },
                ]}
              />
            </div>
            <div>
              <Caption>Tabs</Caption>
              <Tabs defaultValue="overview">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="documents">
                    Documents <Badge tone="warn" size="sm">2</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="inspections">Inspections</TabsTrigger>
                  <TabsTrigger value="history">History</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="text-sm text-ink-700">
                  Centre details, capacity and the people responsible.
                </TabsContent>
                <TabsContent value="documents" className="text-sm text-ink-700">
                  Two documents are waiting for review.
                </TabsContent>
                <TabsContent value="inspections" className="text-sm text-ink-700">
                  Visits and their findings.
                </TabsContent>
                <TabsContent value="history" className="text-sm text-ink-700">
                  Every change to this application.
                </TabsContent>
              </Tabs>
            </div>
          </CardContent>
        </Card>
      </Section>

      <Section id="feedback" title="Feedback">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Toast</CardTitle>
              <CardDescription>Brief confirmation that does not interrupt.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => toast.success("Application saved", { description: "You can come back to it at any time." })}>
                Success
              </Button>
              <Button variant="secondary" onClick={() => toast.error("Upload failed", { description: "The file is larger than 10 MB. Choose a smaller file." })}>
                Error
              </Button>
              <Button variant="secondary" onClick={() => toast("Inspection moved", { description: "New date: Thursday at 10:00.", action: { label: "Undo", onClick: () => toast("Change undone") } })}>
                With action
              </Button>
            </CardContent>
          </Card>
          <EmptyState
            icon={<Inbox />}
            title="No applications yet"
            description="When you start an application it appears here, with its status and next step."
            action={
              <Button>
                <Plus /> Start an application
              </Button>
            }
          />
        </div>
      </Section>

      <Section id="brand" title="Brand" note="Text wordmark until the official artwork is placed in public/brand/.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardContent className="space-y-6">
              <BrandMark variant="agency" size="lg" />
              <BrandMark variant="agency" />
              <BrandMark variant="product" size="sm" />
            </CardContent>
          </Card>
          <div className="overflow-hidden rounded-xl bg-masthead">
            <div className="space-y-6 p-5 sm:p-6">
              <BrandMark variant="agency" tone="inverse" size="lg" />
              <BrandMark variant="agency" tone="inverse" />
              <BrandMark variant="product" tone="inverse" size="sm" />
            </div>
            <div className="flag-rule" aria-hidden="true" />
          </div>
        </div>
      </Section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24">
      <div className="mb-5 border-b border-line pb-3">
        <h2 id={`${id}-heading`} className="text-2xl">
          {title}
        </h2>
        {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-2xs font-semibold uppercase tracking-[0.08em] text-muted">{children}</p>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Caption>{label}</Caption>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

/** A self-contained panel that forces one theme, whatever the page theme is. */
function ThemeSpecimen({ theme }: { theme: "light" | "dark" }) {
  return (
    <div className={`${theme} min-w-0 rounded-xl border border-line bg-background p-4 sm:p-5`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">{theme === "light" ? "Light theme" : "Dark theme"}</p>
        <Badge tone="brand" size="sm">
          {theme}
        </Badge>
      </div>

      <div className="space-y-2.5">
        {FAMILIES.map(([family, label]) => (
          <div key={family} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
            <span className="truncate text-xs text-muted">{label}</span>
            <div className="flex overflow-hidden rounded-md ring-1 ring-inset ring-line">
              {SHADES.map((shade) => (
                <Swatch key={shade} variable={`--${family}-${shade}`} label={`${family}-${shade}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
        <span />
        <div className="flex text-[0.5625rem] text-muted" aria-hidden="true">
          {SHADES.map((shade) => (
            <span key={shade} className="flex-1 text-center">
              {shade}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SURFACES.map(([token, label]) => (
          <SurfaceSwatch key={token} variable={`--${token}`} label={label} />
        ))}
      </div>

      <div className="mt-5 rounded-lg border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Primary</Button>
          <Button size="sm" variant="secondary">
            Secondary
          </Button>
          <Button size="sm" variant="gold">
            Gold
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge tone="info" dot>Under review</Badge>
          <Badge tone="warn" dot>Documents requested</Badge>
          <Badge tone="success" dot>Licence issued</Badge>
          <Badge tone="danger" dot>Denied</Badge>
        </div>
        <div className="mt-3">
          <Label htmlFor={`specimen-${theme}`}>Centre name</Label>
          <Input id={`specimen-${theme}`} placeholder="Sunrise Early Learners" />
        </div>
        <p className="mt-3 text-sm text-foreground">
          Foreground text. <span className="text-muted">Muted text.</span>{" "}
          <span className="font-medium text-brand-700">Brand link.</span>
        </p>
      </div>
    </div>
  );
}

function toHex(rgb: string): string {
  const m = rgb.match(/\d+(\.\d+)?/g);
  if (!m || m.length < 3) return "";
  return "#" + m.slice(0, 3).map((n) => Math.round(Number(n)).toString(16).padStart(2, "0")).join("").toUpperCase();
}

function useResolvedHex(): [React.RefObject<HTMLSpanElement>, string] {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [hex, setHex] = React.useState("");
  React.useEffect(() => {
    if (ref.current) setHex(toHex(getComputedStyle(ref.current).backgroundColor));
  }, []);
  return [ref, hex];
}

function Swatch({ variable, label }: { variable: string; label: string }) {
  const [ref, hex] = useResolvedHex();
  return (
    <span
      ref={ref}
      title={hex ? `${label}  ${hex}` : label}
      className="h-8 min-w-0 flex-1"
      style={{ backgroundColor: `rgb(var(${variable}))` }}
    />
  );
}

function SurfaceSwatch({ variable, label }: { variable: string; label: string }) {
  const [ref, hex] = useResolvedHex();
  return (
    <div className="min-w-0">
      <span
        ref={ref}
        className="block h-9 rounded-md ring-1 ring-inset ring-line-strong"
        style={{ backgroundColor: `rgb(var(${variable}))` }}
      />
      <p className="mt-1 truncate text-2xs font-medium text-foreground">{label}</p>
      <p className="font-mono text-[0.625rem] text-muted">{hex || " "}</p>
    </div>
  );
}

function FormDemo() {
  const [agree, setAgree] = React.useState<boolean | "indeterminate">(true);
  return (
    <form className="grid grid-cols-1 gap-5 md:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
      <Field label="Centre name" htmlFor="demo-name" hint="As it appears on your business registration.">
        <Input id="demo-name" placeholder="Sunrise Early Learners" aria-describedby="demo-name-hint" />
      </Field>
      <Field label="Contact email" htmlFor="demo-email" error="Enter an email address, like name@example.com.">
        <Input id="demo-email" type="email" defaultValue="sunrise@" aria-invalid="true" aria-describedby="demo-email-error" />
      </Field>
      <div>
        <Label htmlFor="demo-region">Region</Label>
        <Select defaultValue="4">
          <SelectTrigger id="demo-region">
            <SelectValue placeholder="Choose a region" />
          </SelectTrigger>
          <SelectContent>
            {REGIONS.map((r) => (
              <SelectItem key={r.number} value={String(r.number)}>
                Region {r.number} · {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Field label="Licence type" htmlFor="demo-native" hint="A native select, styled by the .input class.">
        <select id="demo-native" className="input" defaultValue="centre">
          <option value="centre">Day care centre</option>
          <option value="home">Home-based day care</option>
        </select>
      </Field>
      <Field label="Anything else we should know?" htmlFor="demo-notes" optional className="md:col-span-2">
        <Textarea id="demo-notes" rows={3} placeholder="Opening hours, age groups, special services." />
      </Field>
      <div className="flex items-start gap-3 md:col-span-2">
        <Checkbox id="demo-agree" checked={agree} onCheckedChange={setAgree} className="mt-0.5" />
        <Label htmlFor="demo-agree" className="mb-0 font-normal">
          I confirm the details above are correct.
        </Label>
      </div>
      <div className="flex items-start gap-3 md:col-span-2">
        <Checkbox id="demo-disabled" disabled className="mt-0.5" />
        <Label htmlFor="demo-disabled" className="mb-0 font-normal text-muted">
          Disabled option
        </Label>
      </div>
      <div className="md:col-span-2">
        <Field label="Disabled field" htmlFor="demo-disabled-input">
          <Input id="demo-disabled-input" disabled defaultValue="Read only for this role" />
        </Field>
      </div>
    </form>
  );
}
