"use client";

import { Label } from "@/components/ui/label";
import { useState } from "react";
import { NotebookText, Search } from "lucide-react";
import { toast } from "sonner";
import DeleteDialog from "@/components/form-controller/deleteDialog";
import { PageHeader } from "@/components/page-header";
import { RowActions, DangerAction } from "@/components/row-actions";
import { StatusMark, type StatusTone } from "@/components/status-mark";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateId, todayJakarta } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { noteCategoryLabels, notePriorityLabels } from "@/utils/schemas/note";
import { Note } from "@/utils/types";
import NoteForm from "./noteForm";

const PRIORITY_TONE: Record<string, StatusTone> = {
  high: "overdue",
  medium: "maint",
  low: "neutral",
};

// One group of filter chips with its label, so it is clear what is being filtered.
function ChipGroup({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <Label className="type-label mb-2 block">{label}</Label>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {[{ value: "all", label: "Semua" }, ...options].map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "type-caption h-9 rounded-full px-4 font-medium transition-colors",
              value === option.value
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-foreground hover:bg-accent",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function NotePage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [editing, setEditing] = useState<Note | undefined>();
  const [editOpen, setEditOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: notes, isLoading } = api.note.list.useQuery();
  const refreshAfter = useRefreshAfter();
  const remove = api.note.delete.useMutation({
    onSuccess: () => {
      toast.success("Catatan dihapus");
      setDeleteOpen(false);
      setEditOpen(false);
      void refreshAfter("note");
    },
    onError: (error) =>
      toast.error(`Gagal menghapus catatan: ${error.message}`),
  });

  const all = notes ?? [];
  const term = search.trim().toLowerCase();
  const shown = all.filter(
    (note) =>
      (!term ||
        note.title.toLowerCase().includes(term) ||
        note.content.toLowerCase().includes(term)) &&
      (category === "all" || note.category === category) &&
      (priority === "all" || note.priority === priority),
  );

  const open = (note: Note) => {
    setEditing(note);
    setOpenCount((count) => count + 1);
    setEditOpen(true);
  };

  const header = (
    <PageHeader
      title="Catatan"
      actions={
        <NoteForm
          title="Tambah Catatan Baru"
          description="Buat catatan baru untuk mencatat informasi penting"
          modeUpdate={false}
        />
      }
    />
  );

  if (isLoading) {
    return (
      <div>
        {header}
        <div className="mt-4 space-y-3">
          <Skeleton className="h-11 w-full rounded-xl" />
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {header}

      {all.length > 0 && (
        <div className="mt-4 space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Cari catatan"
              placeholder="Cari catatan..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-10 md:max-w-sm"
            />
          </div>
          <ChipGroup
            label="Kategori"
            value={category}
            onChange={setCategory}
            options={Object.entries(noteCategoryLabels).map(
              ([value, label]) => ({ value, label }),
            )}
          />
          <ChipGroup
            label="Prioritas"
            value={priority}
            onChange={setPriority}
            options={Object.entries(notePriorityLabels).map(
              ([value, label]) => ({ value, label }),
            )}
          />
          <p className="type-fine text-muted-foreground">
            <span className="num font-semibold">{shown.length}</span> dari{" "}
            <span className="num font-semibold">{all.length}</span> catatan
          </p>
        </div>
      )}

      {shown.length === 0 ? (
        <div className="py-16 text-center">
          <NotebookText
            className="mx-auto mb-3 h-10 w-10 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="type-heading">
            {all.length === 0 ? "Belum ada catatan" : "Tidak ada yang cocok"}
          </p>
          <p className="type-caption mt-1.5 text-muted-foreground">
            {all.length === 0
              ? "Tambahkan yang pertama dengan tombol di atas."
              : "Ubah kata kunci atau filter di atas."}
          </p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((note) => (
            <li key={note.id}>
              <button
                type="button"
                onClick={() => open(note)}
                className="block h-full w-full rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/40 active:bg-accent/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="type-body line-clamp-2 min-w-0 font-semibold">
                    {note.title}
                  </p>
                  <StatusMark tone={PRIORITY_TONE[note.priority] ?? "neutral"}>
                    {notePriorityLabels[note.priority]}
                  </StatusMark>
                </div>
                <p className="type-caption mt-1 text-muted-foreground">
                  {noteCategoryLabels[note.category]}
                  {note.apartments?.name ? ` · ${note.apartments.name}` : ""}
                </p>
                <p className="type-caption mt-3 line-clamp-3 border-t border-border pt-3">
                  {note.content}
                </p>
                <p className="type-fine mt-3 text-muted-foreground">
                  Dibuat {formatDateId(todayJakarta(new Date(note.created_at)))}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <NoteForm
          key={openCount}
          data={editing}
          title="Edit Catatan"
          description="Perbarui informasi catatan"
          modeUpdate
          isUpdateOpen={editOpen}
          setUpdateOpen={setEditOpen}
          extraActions={
            <RowActions>
              <DangerAction onClick={() => setDeleteOpen(true)}>
                Hapus catatan
              </DangerAction>
            </RowActions>
          }
        />
      )}

      <DeleteDialog
        deleteOpen={deleteOpen}
        setDeleteOpen={setDeleteOpen}
        actionFn={() =>
          editing ? remove.mutate({ id: editing.id }) : undefined
        }
      />
    </div>
  );
}
