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
import { HERO_SLIDES, PHOTOS } from "@/components/landing/photos";
import { REGIONS } from "@/components/landing/regions";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  Dialog,
  DialogClose,
  DialogContent,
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
import { InfoTip } from "@/components/ui/InfoTip";
import { Input } from "@/components/ui/input";
import { Field, Label, RequiredLegend } from "@/components/ui/label";
import { Photo } from "@/components/ui/photo";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Slideshow } from "@/components/ui/slideshow";
import { StageTracker } from "@/components/ui/stage-tracker";
import { StatTile } from "@/components/ui/stat-tile";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Timeline } from "@/components/ui/timeline";
import { toast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";

/* -------------------------------------------------------------------------- */
/* Rules for later phases                                                      */
/* -------------------------------------------------------------------------- */

const RULES: { title: string; points: string[] }[] = [
  {
    title: "Look like a public service",
    points: [
      "Solid colour fields, real photographs, calm motion.",
      "No chat assistants, sparkle icons, glowing gradients, glass effects or blobs.",
      "Show security where it matters: a padlock at sign-in, a short privacy note. No fear-based wording.",
    ],
  },
  {
    title: "Easy for every citizen",
    points: [
      "Plain English. Short words, short sentences.",
      "One clear main action on each screen.",
      "Text at least 17px. Buttons and links at least 48px tall.",
      "Navigation always shows an icon and a label.",
      "Forgiving forms: say what went wrong and how to fix it.",
      "Works on cheap phones and slow connections: optimised images, little JavaScript.",
    ],
  },
  {
    title: "Very little text",
    points: [
      "No descriptions on cards, buttons, fields or tiles.",
      "A short line is allowed only under a section heading.",
      "Anything more goes behind the “i” button (InfoTip).",
    ],
  },
];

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
      <Section id="rules" title="Design rules" note="Follow these on every screen.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {RULES.map((rule) => (
            <Card key={rule.title}>
              <CardHeader>
                <CardTitle>{rule.title}</CardTitle>
              </CardHeader>
              <CardContent className="pt-3">
                <ul className="list-disc space-y-2 pl-5 text-base text-ink-700 marker:text-brand-500">
                  {rule.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>InfoTip: the “i” button</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-x-10 gap-y-4 pt-3">
            <p className="flex items-center gap-1 text-lg font-semibold">
              Childcare subsidy
              <InfoTip label="About the childcare subsidy">
                Working parents can apply for help with the cost of day care at a licensed centre.
              </InfoTip>
            </p>
            <div className="flex items-center gap-1 rounded-lg bg-masthead px-4 py-2 text-lg font-semibold text-paper">
              Choose your region
              <InfoTip label="About the regions" tone="inverse">
                Opens on click or tap, never on hover alone. Press Esc to close.
              </InfoTip>
            </div>
            <Field label="Password" htmlFor="rules-password" info="Use at least 8 characters." className="w-full max-w-xs">
              <Input id="rules-password" type="password" />
            </Field>
          </CardContent>
        </Card>
      </Section>

      <Section id="palette" title="Palette" note="The same tokens in the light and the dark theme.">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <ThemeSpecimen theme="light" />
          <ThemeSpecimen theme="dark" />
        </div>
      </Section>

      <Section id="type" title="Typography" note="Fraunces for headings. IBM Plex Sans for everything else.">
        <Card>
          <CardContent className="space-y-6">
            <p className="font-display text-display text-brand-900" style={{ fontVariationSettings: '"wght" 540' }}>
              Safe, licensed childcare.
            </p>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <h1 className="text-3xl">Heading one</h1>
                <h2 className="text-2xl">Heading two</h2>
                <h3 className="text-xl">Heading three</h3>
                <h4 className="text-lg">Heading four</h4>
              </div>
              <div className="space-y-3">
                <p className="text-base leading-relaxed">Body text is 17 pixels. Find a licensed day care near you.</p>
                <p className="text-sm text-muted">Small text, 15 pixels.</p>
                <p className="font-mono text-base text-ink-700">CPA-LIC-2026-000418</p>
                <p className="tabular text-3xl font-semibold">1,284</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </Section>

      <Section id="actions" title="Buttons" note="One primary button on a screen.">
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

      <Section id="forms" title="Forms" note="Labels above fields. Help behind the “i” button. Errors say how to fix it.">
        <Card>
          <CardContent>
            <FormDemo />
          </CardContent>
        </Card>
      </Section>

      <Section id="status" title="Badges and status" note="The label carries the meaning. Colour supports it.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Badges</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2 pt-3">
              <Badge tone="neutral" dot>Draft</Badge>
              <Badge tone="info" dot>Under review</Badge>
              <Badge tone="warn" dot>Documents requested</Badge>
              <Badge tone="success" dot>Licence issued</Badge>
              <Badge tone="danger" dot>Refused</Badge>
              <Badge tone="brand">CPA officer</Badge>
              <Badge tone="gold">Centre of Excellence</Badge>
              <Badge tone="neutral" size="sm">Small</Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Avatars</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3 pt-3">
              <Avatar name="Sample Provider" size="sm" />
              <Avatar name="Sample Officer" />
              <Avatar name="Sample Inspector" size="lg" />
            </CardContent>
          </Card>
        </div>

        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Stage tracker</CardTitle>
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
          <StatTile label="New applications" value="12" tone="info" icon={<Inbox />} info="Applications waiting for a first review." />
          <StatTile label="Inspections this week" value="7" tone="brand" icon={<CalendarCheck />} delta={{ value: "+2", direction: "up", good: true }} />
          <StatTile label="Documents requested" value="5" tone="warn" icon={<FileText />} />
          <StatTile label="Licensed centres" value="128" tone="success" icon={<Building2 />} href="#data" />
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
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Region</TableHead>
                  <TableHead>Main town</TableHead>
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
            </CardHeader>
            <CardContent>
              <Timeline
                items={[
                  { id: "t1", title: "Licence issued", time: "12 Dec, 10:14", tone: "success", icon: <ScrollText />, actor: "by a CPA officer" },
                  { id: "t2", title: "Inspection completed", time: "9 Dec, 15:40", tone: "info", icon: <ClipboardCheck />, description: "All standards met." },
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
            </CardHeader>
            <CardContent className="pt-3 text-base text-ink-700">One subject per card. Cards are not nested.</CardContent>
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
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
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
                  <DialogTitle>Ask for more documents?</DialogTitle>
                </DialogHeader>
                <Field
                  label="Message to the provider"
                  htmlFor="dialog-note"
                  info="Say which document is needed and why. The application waits until the provider replies."
                >
                  <Textarea id="dialog-note" />
                </Field>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="ghost">Cancel</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button onClick={() => toast.success("Request sent")}>Send request</Button>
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
                <SheetBody className="space-y-4 text-base">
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
                    <span className="font-mono text-sm">CPA-LIC-2026-000418</span>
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

            <Tooltip label="Names an icon-only control">
              <Button variant="secondary">Tooltip</Button>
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
                <TabsContent value="overview" className="text-base text-ink-700">
                  Overview panel
                </TabsContent>
                <TabsContent value="documents" className="text-base text-ink-700">
                  Documents panel
                </TabsContent>
                <TabsContent value="inspections" className="text-base text-ink-700">
                  Inspections panel
                </TabsContent>
                <TabsContent value="history" className="text-base text-ink-700">
                  History panel
                </TabsContent>
              </Tabs>
            </div>
          </CardContent>
        </Card>
      </Section>

      <Section id="photos" title="Photographs" note="Real photographs, with alt text that says what is in the picture.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl bg-masthead p-4 sm:p-5">
            <Slideshow
              slides={HERO_SLIDES}
              label="Slideshow example"
              sizes="(min-width: 1024px) 40vw, 92vw"
              frameClassName="aspect-[4/3] rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 content-start gap-4">
            <Photo photo={PHOTOS.reading} sizes="(min-width: 1024px) 20vw, 45vw" className="aspect-[4/3] w-full" />
            <Photo photo={PHOTOS.classroomTable} sizes="(min-width: 1024px) 20vw, 45vw" className="aspect-[4/3] w-full" />
          </div>
        </div>
      </Section>

      <Section id="feedback" title="Feedback">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Toast</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3 pt-3">
              <Button variant="secondary" onClick={() => toast.success("Application saved")}>
                Success
              </Button>
              <Button variant="secondary" onClick={() => toast.error("Upload failed. Choose a file under 10 MB.")}>
                Error
              </Button>
              <Button
                variant="secondary"
                onClick={() => toast("Inspection moved to Thursday", { action: { label: "Undo", onClick: () => toast("Change undone") } })}
              >
                With undo
              </Button>
            </CardContent>
          </Card>
          <EmptyState
            icon={<Inbox />}
            title="No applications yet"
            info="When you start an application it appears here with its status."
            action={
              <Button>
                <Plus /> Start an application
              </Button>
            }
          />
        </div>
      </Section>

      <Section id="brand" title="Brand" note="Text wordmark until the official artwork is added.">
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
        {note && <p className="mt-1 text-base text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted">{children}</p>;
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
      <p className="mb-4 text-base font-semibold text-foreground">{theme === "light" ? "Light" : "Dark"}</p>

      <div className="space-y-2.5">
        {FAMILIES.map(([family, label]) => (
          <div key={family} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
            <span className="truncate text-sm text-muted">{label}</span>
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
          <Badge tone="danger" dot>Refused</Badge>
        </div>
        <div className="mt-3">
          <Label htmlFor={`specimen-${theme}`}>Centre name</Label>
          <Input id={`specimen-${theme}`} />
        </div>
        <p className="mt-3 text-base text-foreground">
          Text. <span className="text-muted">Muted text.</span>{" "}
          <span className="font-medium text-brand-700">Link.</span>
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
      <p className="mt-1 truncate text-xs font-medium text-foreground">{label}</p>
      <p className="font-mono text-[0.6875rem] text-muted">{hex || " "}</p>
    </div>
  );
}

function FormDemo() {
  const [agree, setAgree] = React.useState<boolean | "indeterminate">(true);
  return (
    <form className="grid grid-cols-1 gap-5 md:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
      <RequiredLegend className="md:col-span-2" />
      <Field label="Centre name" htmlFor="demo-name" required info="Write it as it appears on your business registration.">
        <Input id="demo-name" />
      </Field>
      <Field label="Contact email" htmlFor="demo-email" required error="Enter an email address, like name@example.com.">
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
      <Field label="Licence type" htmlFor="demo-native">
        <select id="demo-native" className="input" defaultValue="centre">
          <option value="centre">Day care centre</option>
          <option value="home">Home-based day care</option>
        </select>
      </Field>
      <Field label="Anything else?" htmlFor="demo-notes" optional className="md:col-span-2">
        <Textarea id="demo-notes" rows={3} />
      </Field>
      <div className="flex min-h-[3rem] items-center gap-3 md:col-span-2">
        <Checkbox id="demo-agree" checked={agree} onCheckedChange={setAgree} />
        <Label htmlFor="demo-agree" className="mb-0 font-normal">
          These details are correct.
        </Label>
      </div>
      <div className="md:col-span-2">
        <Field label="Disabled field" htmlFor="demo-disabled-input">
          <Input id="demo-disabled-input" disabled defaultValue="Read only" />
        </Field>
      </div>
    </form>
  );
}
