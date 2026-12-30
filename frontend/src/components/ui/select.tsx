/*
 * Styled Select primitive built on the installed Base UI Select parts.
 * It provides the shared keyboard and popup behavior expected by the UI kit.
 * Feature filters supply controlled values and their option labels.
 */
"use client";
import { Check, ChevronDown } from "lucide-react";
import { Select as SelectPrimitive } from "@base-ui/react/select";

export type SelectOption = { value: string; label: string };
export function SelectField({ label, value, options, onChange }: { label: string; value: string; options: SelectOption[]; onChange: (value: string) => void }) {
  return (
    <div className="grid min-w-40 gap-1">
      <SelectPrimitive.Root value={value} onValueChange={(nextValue) => nextValue && onChange(nextValue)}>
        <SelectPrimitive.Label className="text-xs text-muted-foreground">{label}</SelectPrimitive.Label>
        <SelectPrimitive.Trigger aria-label={label} className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <SelectPrimitive.Value className="min-w-0 truncate" placeholder={`All ${label.toLowerCase()}`} />
          <SelectPrimitive.Icon><ChevronDown aria-hidden="true" size={16} /></SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal><SelectPrimitive.Positioner sideOffset={4}><SelectPrimitive.Popup className="z-50 max-h-60 min-w-40 overflow-auto rounded-md border border-border bg-card p-1 shadow-lg"><SelectPrimitive.List>
          {options.map((option) => <SelectPrimitive.Item key={option.value} value={option.value} className="flex min-h-8 cursor-pointer items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-muted focus:bg-muted"><SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText><SelectPrimitive.ItemIndicator><Check aria-hidden="true" size={16} /></SelectPrimitive.ItemIndicator></SelectPrimitive.Item>)}
        </SelectPrimitive.List></SelectPrimitive.Popup></SelectPrimitive.Positioner></SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}