"use client"

import type { ReactNode } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Field } from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { QrContentFields } from "@/lib/qr/types"
import { controlProps, fieldId, type ContentFieldsProps, type SharedFieldProps } from "./fields"

type ChoiceFieldName = {
  [K in keyof QrContentFields]: QrContentFields[K] extends string ? (string extends QrContentFields[K] ? never : K) : never
}[keyof QrContentFields]

type CheckFieldName = {
  [K in keyof QrContentFields]: QrContentFields[K] extends boolean ? K : never
}[keyof QrContentFields]

interface ChoiceFieldProps<K extends ChoiceFieldName> extends SharedFieldProps {
  field: K
  options: readonly { value: QrContentFields[K]; label: string }[]
}

export function ChoiceField<K extends ChoiceFieldName>({ form, field, label, hint, required, fieldClassName, options }: ChoiceFieldProps<K>) {
  const { control, error } = controlProps(form, field, hint, required)
  const choose = (value: string) => {
    const option = options.find((item) => item.value === value)
    if (option) {
      form.onChange(field, option.value)
    }
  }
  return (
    <Field id={control.id} label={label} hint={hint} error={error} required={required} className={fieldClassName}>
      <Select value={form.valores[field]} onValueChange={choose}>
        <SelectTrigger {...control}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export function CheckField({ form, field, label }: { form: ContentFieldsProps; field: CheckFieldName; label: ReactNode }) {
  const id = fieldId(field)
  return (
    <div className="flex min-h-10 items-center gap-3">
      <Checkbox id={id} checked={form.valores[field]} onCheckedChange={(checked) => form.onChange(field, checked === true)} />
      <Label htmlFor={id} className="flex min-h-10 flex-1 items-center">
        {label}
      </Label>
    </div>
  )
}
