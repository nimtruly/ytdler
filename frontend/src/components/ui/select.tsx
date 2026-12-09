"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

interface SelectProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  name?: string
  children?: React.ReactNode
}

interface SelectTriggerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  id?: string
  "aria-label"?: string
}

interface SelectValueProps {
  placeholder?: string
}

interface SelectContentProps {
  children?: React.ReactNode
  className?: string
  position?: string
}

interface SelectItemProps {
  value: string
  disabled?: boolean
  children?: React.ReactNode
  className?: string
}

const SelectTrigger = React.forwardRef<HTMLDivElement, SelectTriggerProps>(
  (_props, _ref) => null,
)
SelectTrigger.displayName = "SelectTrigger"

const SelectValue: React.FC<SelectValueProps> = () => null
SelectValue.displayName = "SelectValue"

const SelectContent: React.FC<SelectContentProps> = () => null
SelectContent.displayName = "SelectContent"

const SelectItem: React.FC<SelectItemProps> = () => null
SelectItem.displayName = "SelectItem"

const SelectGroup: React.FC<{ children?: React.ReactNode }> = () => null
const SelectLabel: React.FC<{ children?: React.ReactNode; className?: string }> = () => null
const SelectSeparator: React.FC<{ className?: string }> = () => null

function extractText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(extractText).join("")
  if (React.isValidElement(node)) {
    return extractText((node.props as { children?: React.ReactNode }).children)
  }
  return ""
}

function collectItems(
  nodes: React.ReactNode,
  out: { value: string; label: string; disabled?: boolean }[],
): void {
  React.Children.forEach(nodes, (child) => {
    if (!React.isValidElement(child)) return
    if (child.type === SelectItem) {
      const p = child.props as SelectItemProps
      out.push({
        value: p.value,
        label: extractText(p.children),
        disabled: p.disabled,
      })
    } else if (child.type === React.Fragment || child.type === SelectGroup) {
      collectItems((child.props as { children?: React.ReactNode }).children, out)
    }
  })
}

function Select({
  value,
  defaultValue,
  onValueChange,
  disabled,
  name,
  children,
}: SelectProps) {
  let triggerId: string | undefined
  let triggerClassName: string | undefined
  let triggerAriaLabel: string | undefined
  let placeholder: string | undefined
  const items: { value: string; label: string; disabled?: boolean }[] = []

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return
    if (child.type === SelectTrigger) {
      const p = child.props as SelectTriggerProps
      triggerId = p.id
      triggerClassName = p.className
      triggerAriaLabel = p["aria-label"]
      React.Children.forEach(p.children, (tc) => {
        if (React.isValidElement(tc) && tc.type === SelectValue) {
          placeholder = (tc.props as SelectValueProps).placeholder
        }
      })
    } else if (child.type === SelectContent) {
      collectItems((child.props as SelectContentProps).children, items)
    }
  })

  return (
    <div className="relative w-full">
      <select
        id={triggerId}
        name={name}
        aria-label={triggerAriaLabel}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        disabled={disabled}
        onChange={(e) => onValueChange?.(e.target.value)}
        className={cn(
          "flex h-11 w-full appearance-none rounded-lg bg-secondary pl-3.5 pr-9 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors hover:bg-secondary/80 cursor-pointer",
          triggerClassName,
        )}
      >
        {placeholder && !value && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {items.map((item) => (
          <option
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            className="bg-popover text-popover-foreground"
          >
            {item.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
}
