"use client"

import type { ComponentProps, ReactNode } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, hintId } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { QrContentFields } from "@/lib/qr/types"

export interface ContentFieldError {
  field: keyof QrContentFields
  message: string
}

export type ChangeContentField = <K extends keyof QrContentFields>(field: K, value: QrContentFields[K]) => void

export interface ContentFieldsProps {
  valores: QrContentFields
  erro: ContentFieldError | null
  onChange: ChangeContentField
}

export type TextFieldName = {
  [K in keyof QrContentFields]: string extends QrContentFields[K] ? K : never
}[keyof QrContentFields]

type ChoiceFieldName = {
  [K in keyof QrContentFields]: QrContentFields[K] extends string ? (string extends QrContentFields[K] ? never : K) : never
}[keyof QrContentFields]

type CheckFieldName = {
  [K in keyof QrContentFields]: QrContentFields[K] extends boolean ? K : never
}[keyof QrContentFields]

interface SharedProps {
  form: ContentFieldsProps
  label: ReactNode
  hint?: ReactNode
  required?: boolean
  fieldClassName?: string
}

export function fieldId(field: keyof QrContentFields) {
  return `campo-${field}`
}

export function controlProps(form: ContentFieldsProps, field: keyof QrContentFields, hint: ReactNode, required?: boolean) {
  const id = fieldId(field)
  const error = form.erro?.field === field ? form.erro.message : undefined
  return {
    error,
    control: {
      id,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error || hint ? hintId(id) : undefined,
      "aria-required": required || undefined,
    },
  }
}

export function Warning({ children }: { children: ReactNode }) {
  return <span className="text-aviso">{children}</span>
}

export function FieldStack({ children }: { children: ReactNode }) {
  return <div className="space-y-4">{children}</div>
}

export function FieldPair({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 min-[400px]:grid-cols-2 [&>*]:min-w-0">{children}</div>
}

type TextFieldProps = SharedProps & { field: TextFieldName; trailing?: ReactNode } & Omit<
    ComponentProps<typeof Input>,
    "form" | "id" | "value" | "onChange" | "required"
  >

export function TextField({ form, field, label, hint, required, fieldClassName, trailing, ...props }: TextFieldProps) {
  const { control, error } = controlProps(form, field, hint, required)
  const input = <Input value={form.valores[field]} onChange={(event) => form.onChange(field, event.target.value)} {...control} {...props} />
  return (
    <Field id={control.id} label={label} hint={hint} error={error} required={required} className={fieldClassName}>
      {trailing ? (
        <div className="relative">
          {input}
          {trailing}
        </div>
      ) : (
        input
      )}
    </Field>
  )
}

type TextAreaFieldProps = SharedProps & { field: TextFieldName; trailing?: ReactNode } & Omit<
    ComponentProps<typeof Textarea>,
    "form" | "id" | "value" | "onChange" | "required"
  >

export function TextAreaField({ form, field, label, hint, required, fieldClassName, trailing, ...props }: TextAreaFieldProps) {
  const { control, error } = controlProps(form, field, hint, required)
  return (
    <Field id={control.id} label={label} hint={hint} error={error} required={required} className={fieldClassName}>
      <div className="relative">
        <Textarea value={form.valores[field]} onChange={(event) => form.onChange(field, event.target.value)} {...control} {...props} />
        {trailing}
      </div>
    </Field>
  )
}

interface ChoiceFieldProps<K extends ChoiceFieldName> extends SharedProps {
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
