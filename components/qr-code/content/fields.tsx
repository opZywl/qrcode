"use client"

import type { ComponentProps, ReactNode } from "react"
import { Field, hintId } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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

export interface SharedFieldProps {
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

type TextFieldProps = SharedFieldProps & { field: TextFieldName; trailing?: ReactNode } & Omit<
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

type TextAreaFieldProps = SharedFieldProps & { field: TextFieldName; trailing?: ReactNode } & Omit<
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
