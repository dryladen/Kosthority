"use client";

import { CalendarIcon } from "lucide-react";
import { Control, FieldValues, Path } from "react-hook-form";
import { Calendar } from "@/components/ui/calendar";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDateId } from "@/lib/dates";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

// Dates are plain "YYYY-MM-DD" strings (ADR 0012); build the local Date by parts so no timezone shifts the day.
const parse = (ymd: string) => {
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : undefined;
};
const toYmd = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label?: string;
  placeholder?: string;
};

export function DatePicker<T extends FieldValues>({ control, name, label, placeholder = "Pilih tanggal" }: Props<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const value = typeof field.value === "string" ? field.value : "";
        const selected = value ? parse(value) : undefined;
        return (
          <FormItem className="w-full">
            <FormLabel>{label}</FormLabel>
            <Popover>
              <PopoverTrigger asChild>
                <FormControl>
                  <button
                    type="button"
                    className={cn(
                      "flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border border-field bg-background px-4 text-left text-sm hover:border-primary/40 data-[state=open]:border-primary data-[state=open]:ring-2 data-[state=open]:ring-primary/20",
                      !selected && "text-muted-foreground",
                    )}
                  >
                    <span>{selected ? formatDateId(value) : placeholder}</span>
                    <CalendarIcon className="size-4 text-muted-foreground" />
                  </button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  captionLayout="dropdown"
                  startMonth={new Date(2020, 0)}
                  endMonth={new Date(2040, 11)}
                  selected={selected}
                  defaultMonth={selected}
                  onSelect={(date) => date && field.onChange(toYmd(date))}
                />
              </PopoverContent>
            </Popover>
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}
