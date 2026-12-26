"use client"

import { useLanguage } from "@/components/language-provider"
import { CheckField } from "./choice-fields"
import { FieldPair, FieldStack, TextAreaField, TextField, type ContentFieldsProps } from "./fields"

export function EventFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  const { veventDataInicio, veventDiaTodo, veventHoraInicio, veventHoraFim } = form.valores
  return (
    <FieldStack>
      <TextField
        form={form}
        field="veventResumo"
        required
        label={t({ pt: "Título do evento", en: "Event title", es: "Título del evento" })}
        placeholder={t({ pt: "Nome do evento", en: "Event name", es: "Nombre del evento" })}
      />
      <TextField
        form={form}
        field="veventLocalizacao"
        label={t({ pt: "Local", en: "Location", es: "Lugar" })}
        placeholder={t({ pt: "Local do evento", en: "Event location", es: "Lugar del evento" })}
      />
      <TextAreaField
        form={form}
        field="veventDescricao"
        label={t({ pt: "Descrição", en: "Description", es: "Descripción" })}
        placeholder={t({ pt: "Descrição do evento", en: "Event description", es: "Descripción del evento" })}
      />
      <CheckField form={form} field="veventDiaTodo" label={t({ pt: "Evento de dia inteiro", en: "All-day event", es: "Evento de todo el día" })} />
      <FieldPair>
        <TextField
          form={form}
          field="veventDataInicio"
          required
          label={t({ pt: "Data de início", en: "Start date", es: "Fecha de inicio" })}
          type="date"
        />
        <TextField
          form={form}
          field="veventHoraInicio"
          label={t({ pt: "Hora de início", en: "Start time", es: "Hora de inicio" })}
          hint={
            !veventDiaTodo && !veventHoraInicio && !veventHoraFim
              ? t({ pt: "Sem hora, vale o dia todo.", en: "Without a time, it lasts all day.", es: "Sin hora, dura todo el día." })
              : undefined
          }
          type="time"
          disabled={veventDiaTodo}
        />
        <TextField
          form={form}
          field="veventDataFim"
          label={t({ pt: "Data de fim", en: "End date", es: "Fecha de fin" })}
          type="date"
          min={veventDataInicio || undefined}
        />
        <TextField
          form={form}
          field="veventHoraFim"
          label={t({ pt: "Hora de fim", en: "End time", es: "Hora de fin" })}
          hint={
            !veventDiaTodo && veventHoraInicio && !veventHoraFim
              ? t({ pt: "Sem hora de fim, dura 1 hora.", en: "Without an end time, it lasts 1 hour.", es: "Sin hora de fin, dura 1 hora." })
              : undefined
          }
          type="time"
          disabled={veventDiaTodo}
        />
      </FieldPair>
    </FieldStack>
  )
}
