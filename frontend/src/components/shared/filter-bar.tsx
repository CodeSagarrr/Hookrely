/*
 * Reusable filter controls with accessible shadcn Select fields.
 * A parent card supplies padding so controls align with its content edge.
 * Pages own filter values and keep them in the URL.
 */
"use client";
import { Button } from "@/components/ui/button";
import { SelectField, type SelectOption } from "@/components/ui/select";

type FilterBarProps = { status: string; endpoint: string; statuses: SelectOption[]; endpoints: SelectOption[]; onStatusChange: (value: string) => void; onEndpointChange: (value: string) => void; onClear?: () => void };
export function FilterBar({ status, endpoint, statuses, endpoints, onStatusChange, onEndpointChange, onClear }: FilterBarProps) {
  return <div className="flex flex-wrap items-end gap-3"><SelectField label="Status" value={status} options={statuses} onChange={onStatusChange} /><SelectField label="Endpoint" value={endpoint} options={endpoints} onChange={onEndpointChange} />{onClear && <Button variant="ghost" size="sm" onClick={onClear}>Clear filters</Button>}</div>;
}