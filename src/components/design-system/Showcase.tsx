"use client";

import { clsx } from "clsx";
import { Ban, Ellipsis, Plus, UsersRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Foundations, Specimen } from "@/components/design-system/Foundations";
import { NavigationSpecimen, VerificationSpecimens, WalletSpecimens } from "@/components/design-system/ProductSpecimens";
import { PublicSpecimens } from "@/components/design-system/PublicSpecimens";
import { displayFonts } from "@/components/public/displayFonts";
import { Alert } from "@/components/ui/Alert";
import { Aside, Block, BlockHeader, Figure, Figures, KeyValueList } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { IconButton } from "@/components/ui/IconButton";
import { CopyButton, ShortId } from "@/components/ui/CopyButton";
import { DataTable } from "@/components/ui/DataTable";
import { ConfirmDialog, Dialog, Drawer } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { Textarea } from "@/components/ui/Textarea";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { ExplainPopover } from "@/components/ui/Popover";
import { SearchInput } from "@/components/ui/SearchInput";
import { SecretReveal } from "@/components/ui/SecretReveal";
import { Select } from "@/components/ui/Select";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { StatusPill, statusSets } from "@/components/ui/StatusPill";
import { Stepper } from "@/components/ui/Stepper";
import { Switch } from "@/components/ui/Switch";
import { Tooltip } from "@/components/ui/Tooltip";

const LONG_NAME = "Maria-Fernanda Albuquerque Santos-Villareal de la Cruz";
const SAMPLE_UID = "7f3a2c91-4b0e-4d6a-a8e5-91c2d3e4f5a6";

const contents = [
  ["logo", "Logo"], ["colour", "Colour"], ["type", "Type"], ["layout", "Layout"], ["buttons", "Buttons"], ["fields", "Fields"], ["pills", "Status pills"], ["messages", "Messages"], ["cards", "Blocks and data"],
  ["table", "Table"], ["states", "Loading, empty, error"], ["overlays", "Dialogs and popovers"], ["secret", "Sign-in slip"], ["stepper", "Stepper"], ["navigation", "Navigation sidebar"], ["wallet", "Wallet status"], ["verdicts", "Verification result"], ["public", "Public pages"],
];

/** Every token and component in every state, with usage notes. Development only: see app/design-system/page.tsx. */
export function Showcase() {
  return (
    <main className={clsx(displayFonts, "mx-auto flex w-full max-w-(--content-max) flex-col gap-10 px-4 py-8 md:p-10")}>
      <PageHeader description="Every token and component, in every state. This page exists only in development." label="Testamur" lines={["Design system,", <Accent key="accent">in every state.</Accent>]} />
      <nav aria-label="Contents" className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm">{contents.map(([id, label]) => <a className="text-link" href={`#${id}`} key={id}>{label}</a>)}</nav>
      <Foundations />
      <Buttons />
      <Fields />
      <Pills />
      <Messages />
      <BlocksAndData />
      <TableSpecimen />
      <States />
      <Overlays />
      <Specimen id="secret" note="For temporary passwords, which the server shows once. It stays until “I have copied it”. Never put a secret in a toast, a URL or storage. The groups of four are spacing only: selecting the text gives the exact password." title="Sign-in slip (SecretReveal)">
        <SecretSpecimen />
      </Specimen>
      <StepperSpecimen />
      <NavigationSpecimen />
      <WalletSpecimens />
      <VerificationSpecimens />
      <PublicSpecimens />
    </main>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3"><span className="w-32 shrink-0 text-code text-neutral-600">{label}</span>{children}</div>;
}

function Buttons() {
  return (
    <Specimen id="buttons" note="One primary button per area. Use ButtonLink to go somewhere and Button to do something. Destructive buttons always come after a confirmation. On phones every button is at least 44 px high." title="Buttons">
      <div className="flex flex-col gap-4 rounded-lg border border-neutral-100 bg-white p-5">
        <Row label="Variants"><Button variant="primary">Issue certificate</Button><Button>Preview</Button><Button variant="ghost">Cancel</Button><Button variant="destructive">Revoke certificate</Button><Button variant="link">View transaction</Button></Row>
        <Row label="Hover, focus"><Button className="bg-brand-800!" variant="primary">Hover</Button><Button className="outline-2 outline-offset-2 outline-brand-600" variant="primary">Focus</Button><Button className="bg-neutral-50!">Hover</Button><Button className="outline-2 outline-offset-2 outline-brand-600">Focus</Button></Row>
        <Row label="Disabled"><Button disabled variant="primary">Issue certificate</Button><Button disabled>Preview</Button><Button disabled variant="ghost">Cancel</Button><Button disabled variant="destructive">Revoke certificate</Button></Row>
        <Row label="Loading"><Button loading loadingText="Saving…" variant="primary">Save</Button><Button loading loadingText="Loading…">Load</Button><Button loading loadingText="Revoking…" variant="destructive">Revoke</Button></Row>
        <Row label="Sizes"><Button size="sm">Small 32</Button><Button>Medium 40</Button><Button size="lg">Large 48</Button><Button size="xl">Public pages 56</Button></Row>
        <Row label="Icon, link"><Button icon={<Plus aria-hidden="true" className="size-4" />} variant="primary">Add student</Button><IconButton label="More actions"><Ellipsis aria-hidden="true" /></IconButton><IconButton disabled label="More actions"><Ellipsis aria-hidden="true" /></IconButton><ButtonLink href="#buttons">A link</ButtonLink></Row>
      </div>
    </Specimen>
  );
}

function Fields() {
  const [search, setSearch] = useState("Ramdin");
  const [enabled, setEnabled] = useState(true);
  return (
    <Specimen id="fields" note="Label above, then the control, the error, and the hint. Write errors as instructions (“Enter…”), never “Invalid”. Field connects them for screen readers; on submit, move focus to the first field with an error." title="Fields">
      <div className="grid gap-5 rounded-lg border border-neutral-100 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field hint="As it should appear on certificates." label="Full name">{(control) => <Input {...control} defaultValue={LONG_NAME} />}</Field>
        <Field error="Enter a valid email address, like name@example.ac.mu." label="Login email">{(control) => <Input {...control} defaultValue="maria@example" />}</Field>
        <Field label="Date of birth" optional>{(control) => <Input {...control} type="date" />}</Field>
        <Field hint="It cannot be changed." label="Student number (read-only)">{(control) => <Input {...control} mono readOnly value="EU-2022-0931" />}</Field>
        <Field label="Disabled">{(control) => <Input {...control} defaultValue="Software Engineering" disabled />}</Field>
        <Field label="Result">{(control) => <Select {...control}><option>All results</option><option>Valid</option></Select>}</Field>
        <Field label="Password">{(control) => <PasswordInput {...control} defaultValue="correct horse" />}</Field>
        <div className="flex flex-col gap-1.5"><span className="text-body-sm font-semibold">Search</span><SearchInput label="Search students" onValueChange={setSearch} placeholder="Search by name or student number" value={search} /></div>
        <div className="flex flex-col gap-1.5">
          <span className="text-body-sm font-semibold">Switch</span>
          <span className="flex items-center justify-between gap-4 text-body-sm"><span id="specimen-switch">Notify me when my certificates are verified</span><Switch aria-labelledby="specimen-switch" checked={enabled} onClick={() => setEnabled(!enabled)} /></span>
          <span className="flex items-center justify-between gap-4 text-body-sm"><span id="specimen-switch-off">While it is being saved</span><Switch aria-labelledby="specimen-switch-off" checked={false} disabled /></span>
        </div>
        <Field error="Enter a reason for revoking this certificate." hint="Verifiers see it." label="Reason">{(control) => <Textarea {...control} />}</Field>
      </div>
    </Specimen>
  );
}

const setNames: Record<keyof typeof statusSets, string> = {
  certificate: "Certificate status", onChain: "On-chain state", publicRecord: "On-chain state, for students", verdict: "Verification verdict", correction: "Correction stage",
  institution: "Institution", issuer: "Issuer status", template: "Template", staff: "Staff", setup: "Wallet card",
};

function Pills() {
  return (
    <Specimen id="pills" note="Tone, icon and word, always all three. Students never read “on-chain”. “The check did not finish” is not a verdict and never gets a pill." title="Status pills">
      <div className="divide-y divide-neutral-50 rounded-lg border border-neutral-100 bg-white px-5">
        {(Object.keys(statusSets) as (keyof typeof statusSets)[]).map((set) => (
          <div className="grid items-center gap-x-4 gap-y-2 py-3 md:grid-cols-[14rem_minmax(0,1fr)]" key={set}>
            <span className="text-code text-neutral-600">{setNames[set]}</span>
            <div className="flex flex-wrap gap-2">{Object.keys(statusSets[set]).map((value) => <StatusPill key={value} set={set} value={value as never} />)}</div>
          </div>
        ))}
      </div>
    </Specimen>
  );
}

function Messages() {
  return (
    <Specimen id="messages" note="On the page, where it happened. Problems are announced at once, confirmations politely, standing notes not at all." title="Messages (Alert)">
      <div className="grid gap-3 lg:grid-cols-2">
        <Alert>Changes affect only certificates you issue from now on.</Alert>
        <Alert live="off" tone="success"><strong className="font-semibold">Details saved.</strong> New certificates will use them. Certificates already issued are unchanged.</Alert>
        <Alert action={<Button size="sm">Switch network</Button>} tone="warning">Your wallet is on Ethereum. Switch to Polygon Amoy to issue.</Alert>
        <Alert live="off" timer tone="danger"><strong className="font-semibold">Too many attempts.</strong> Please try again in about 12 minutes.</Alert>
      </div>
    </Specimen>
  );
}

function BlocksAndData() {
  return (
    <Specimen id="cards" note="Contents sit on the paper. A 2 px charcoal rule opens a block and 1 px rules separate its rows. White boxes are only for certificates, alerts and dialogs." title="Blocks, figures, key and value, short IDs">
      <div className="grid gap-4 lg:grid-cols-3">
        <Block>
          <BlockHeader aside={<StatusPill set="certificate" value="active" />} description="A label, a sentence and something on the right." title="A block" />
          <div><KeyValueList items={[{ label: "Student", value: LONG_NAME }, { label: "Certificate", value: "Bachelor of Science (Honours)" }, { label: "Issued", value: "14 July 2026" }]} /></div>
        </Block>
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Figures>
            <Figure hint="1,271 confirmed on-chain" label="Certificates issued" value={1284} />
            <Figure hint="Retry on-chain step" label="Needing attention" tone="danger" value={2} />
            <Figure hint="counts up once" label="Checks" value={312} />
            <Figure label="Loading" loading value={0} />
          </Figures>
          <Aside>A remark beside the work: what something means, or why it is so.</Aside>
        </div>
        <Block className="flex flex-col items-start gap-4 p-5">
          <ShortId value={SAMPLE_UID} what="certificate ID" />
          <ShortId end={4} start={6} value="0x8a4f2B9C61D0e7a35F18B4C2D90E61A7C3d4e21B" what="wallet address" />
          <div className="flex items-center gap-2 text-body-sm">kavya.d@student.example.test <CopyButton value="kavya.d@student.example.test" what="login email" /></div>
        </Block>
      </div>
    </Specimen>
  );
}

const students = [
  { id: "1", name: "Kavya Doorgakant", number: "EU-2026-0412", programme: "Software Engineering", year: 2026 },
  { id: "2", name: LONG_NAME, number: "EU-2022-0931", programme: "Business Information Systems", year: 2022 },
  { id: "3", name: "Jean-Luc Moutou", number: "EU-2025-0057", programme: "Data Science", year: 2025 },
];

function TableSpecimen() {
  const [page, setPage] = useState(3);
  return (
    <Specimen id="table" note="Below 768 px each row becomes a card with the same fields in the same order. A wide table scrolls inside its card; the page never scrolls sideways. Highlight the row that has just changed." title="Table and pagination">
      <Block className="overflow-hidden">
        <DataTable
          caption="Sample students"
          columns={[
            { id: "name", header: "Name", className: "font-semibold wrap-anywhere md:max-w-[360px]", cell: (row) => row.name },
            { id: "number", header: "Student number", className: "font-mono text-code whitespace-nowrap", cell: (row) => row.number },
            { id: "programme", header: "Programme", cell: (row) => row.programme },
            { id: "year", header: "Enrolment year", cell: (row) => row.year },
            { id: "actions", header: "Actions", headerHidden: true, align: "end", className: "md:py-2!", cell: (row) => <Button aria-label={`Edit ${row.name}`} size="sm" variant="ghost">Edit</Button> },
          ]}
          highlightedKey="1"
          rowKey={(row) => row.id}
          rows={students}
        />
        <Pagination onPageChange={setPage} page={page} pageSize={20} total={214} />
      </Block>
    </Specimen>
  );
}

function States() {
  return (
    <Specimen id="states" note="Skeletons have the size of what replaces them. An empty state says why it is empty and offers the next step. An error explains and offers a retry." title="Loading, empty and error">
      <div className="grid gap-4 lg:grid-cols-2">
        <Block className="overflow-hidden"><DataTable caption="Sample, loading" columns={[{ id: "a", header: "Name", cell: () => "" }, { id: "b", header: "Programme", cell: () => "" }, { id: "c", header: "Year", cell: () => "" }]} loading minWidth={320} rowKey={() => ""} rows={[]} skeletonRows={4} /></Block>
        <Block className="flex items-center p-4"><ErrorState className="w-full" onRetry={() => undefined} title="We could not load your students">The server did not answer. This is usually temporary.</ErrorState></Block>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Block><EmptyState action={<Button variant="primary">Add student</Button>} drawing="students" title="No students yet">Add your students so you can issue their certificates.</EmptyState></Block>
        <Block><EmptyState action={<Button>Check your wallet is ready</Button>} drawing="certificate" title="No certificates issued yet">Your first certificate will appear here.</EmptyState></Block>
        <Block><EmptyState drawing="inbox" title="No corrections waiting">When a student asks for a correction it will appear here.</EmptyState></Block>
        <Block><EmptyState action={<Button variant="primary">Verify a certificate</Button>} drawing="scan" title="No checks yet">Certificates you verify are kept here.</EmptyState></Block>
        <Block><EmptyState drawing="bell" title="You are all caught up">New notifications will appear here.</EmptyState></Block>
        <Block><EmptyState action={<Button>Clear search</Button>} drawing="search" title="No students match “Ramdhin”">Check the spelling, or search by student number.</EmptyState></Block>
      </div>
    </Specimen>
  );
}

function Overlays() {
  const [open, setOpen] = useState<"" | "dialog" | "drawer" | "confirm">("");
  const close = () => setOpen("");
  return (
    <Specimen id="overlays" note="All are native dialogs: focus stays inside, Escape closes, and focus returns to what opened them. A drawer is for a form that belongs to the list behind it. A confirmation always says what will happen and what will not. Tooltips only name icons; explanations go in a popover." title="Dialogs, drawer, popover, tooltip">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-100 bg-white p-5 text-body-sm">
        <Button onClick={() => setOpen("dialog")}>Open a dialog</Button>
        <Button onClick={() => setOpen("drawer")}>Open a drawer</Button>
        <Button onClick={() => setOpen("confirm")}>Open a confirmation</Button>
        <ExplainPopover title="Wallet" trigger="What is a wallet?"><p>A browser extension that holds your institution’s private signing key.</p></ExplainPopover>
        <Tooltip label="Students"><IconButton label="Students"><UsersRound aria-hidden="true" /></IconButton></Tooltip>
      </div>
      {open === "dialog" && <Dialog description="Nadia Bhunjun · EU-2024-0333" footer={<><Button onClick={close}>Cancel</Button><Button onClick={close} variant="primary">Save changes</Button></>} onClose={close} title="Edit student"><Field label="Full name">{(control) => <Input {...control} defaultValue="Nadia Bhunjun" />}</Field></Dialog>}
      {open === "drawer" && <Drawer footer={<><Button onClick={close}>Cancel</Button><Button onClick={close} variant="primary">Add student</Button></>} onClose={close} title="Add a student"><Field label="Full name">{(control) => <Input {...control} />}</Field></Drawer>}
      {open === "confirm" && (
        <ConfirmDialog
          cancelLabel="Keep certificate"
          confirmLabel="Revoke certificate"
          description="Bachelor of Science (Honours) for Aisha Ramdin"
          icon={<Ban />}
          onClose={close}
          onConfirm={close}
          title="Revoke this certificate?"
          willHappen="anyone who verifies it sees “Revoked” and your reason, straight away."
          willNotHappen="it is not deleted. Revoking cannot be undone."
        >
          <Field hint="Shown to verifiers." label="Reason">{(control) => <Textarea {...control} defaultValue="Issued with the wrong programme name." />}</Field>
        </ConfirmDialog>
      )}
    </Specimen>
  );
}

function SecretSpecimen() {
  const [shown, setShown] = useState(false);
  // Shown on request: it takes focus when it appears, which would scroll this page.
  return shown
    ? <SecretReveal email="m.albuquerque@student.example.test" onDismiss={() => setShown(false)} password="vK7q29TmpL4xWc3Rz8HnQ5bJ_t-9dE2a" title={`${LONG_NAME} was added. Here are their sign-in details.`} />
    : <div><Button onClick={() => setShown(true)}>Show the slip</Button></div>;
}

function StepperSpecimen() {
  return (
    <Specimen id="stepper" note="Saved, approved in the wallet, waiting for the network, recorded. After a failure the certificate still exists: say so, and offer “Retry on-chain step”." title="Stepper">
      <div className="grid gap-4 md:grid-cols-2">
        <Block className="p-5">
          <Stepper label="Issuing, in progress" steps={[
            { id: "a", title: "Certificate saved", detail: "Stored in the registry · 14:32 MUT", state: "done" },
            { id: "b", title: "Approve it in MetaMask", detail: "Check the MetaMask window and confirm.", state: "current" },
            { id: "c", title: "Wait for the network", state: "todo" },
            { id: "d", title: "Recorded on the public blockchain", state: "todo" },
          ]} />
        </Block>
        <Block className="flex flex-col gap-4 p-5">
          <Stepper label="Issuing, failed" steps={[
            { id: "a", title: "Certificate saved", state: "done" },
            { id: "b", title: "Approved in your wallet", state: "done" },
            { id: "c", title: "Network confirmation timed out", detail: "The certificate is saved; only the public record is missing.", state: "failed" },
            { id: "d", title: "Recorded on the public blockchain", state: "todo" },
          ]} />
          <div className="flex gap-2"><Button variant="primary">Retry on-chain step</Button><Button variant="ghost">Check again</Button></div>
        </Block>
      </div>
    </Specimen>
  );
}
