import { Control, FieldValues, Path } from "react-hook-form";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input as RawInput } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  label?: string;
} & React.InputHTMLAttributes<HTMLInputElement>;
export function Input<TFieldValues extends FieldValues>({
  control,
  name,
  label,
	className,
  type,
  ...props
}: Props<TFieldValues>) {
  // type="number" gives a spinner, changes value on scroll and lets "e" and "-" in. Money and meter readings are
  // typed as numeric text instead: same digits keyboard, none of that.
  const isNumber = type === "number";
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="w-full">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <RawInput
              className={cn(className)}
              type={isNumber ? "text" : type}
              inputMode={isNumber ? (props.inputMode ?? "numeric") : props.inputMode}
              autoComplete={props.autoComplete ?? "off"}
              {...props}
              {...field}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}