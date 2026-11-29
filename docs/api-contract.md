# Contrato de API (congelado)

Base: `/api/v1`. Frontend ↔ Backend.

## `GET /api/v1/profiles`
Devuelve los 10 perfiles ficticios (`P01`–`P10`) para el selector rápido de demo.

## `POST /api/v1/orientation/turn`

### Request
```json
{
  "session_id": "anon-uuid-v4",
  "message": "Me gusta programar y los videojuegos, presupuesto máximo 800 soles.",
  "current_profile": {
    "edad": 16,
    "grado": "5.° de secundaria",
    "intereses": ["programar", "videojuegos"],
    "fortalezas": [],
    "notas": { "Matemática": "AD" },
    "presupuesto_mensual_soles": 800,
    "preferencia": "carrera corta",
    "preocupacion": "costo alto"
  }
}
```

### Response
`status`: `"questioning"` | `"ready"`.

```json
{
  "status": "ready",
  "profile_completeness": 100,
  "updated_profile": { "...": "..." },
  "agent_message": "Con tu facilidad para la lógica y tu meta de empezar rápido cuidando el presupuesto de S/ 800, estas 3 opciones oficiales encajan contigo:",
  "quick_replies": [],
  "recommendations": [
    {
      "career_id": "C27",
      "nombre": "Desarrollo de Software",
      "tipo": "Programa técnico",
      "area": "Tecnología",
      "duracion_anios": 3,
      "pension_min_soles": 0,
      "pension_max_soles": 900,
      "origen_dato": "oficial_manantial",
      "viabilidad_economica": "Viable en institución pública o beca (S/ 0) y rango privado base cercano a S/ 800.",
      "afinidades_detectadas": ["programar", "crear aplicaciones", "Matemática (AD)"],
      "por_que_encaja_estudiante": "Convierte tu interés por los videojuegos y la lógica en desarrollo real de software en 3 años.",
      "resumen_familia": {
        "inversion_estimada": "S/ 0 (público/beca) hasta S/ 900/mes referencial",
        "requisitos": "Secundaria completa; evaluación de ingreso",
        "salidas_laborales": ["Programación", "Soporte de aplicaciones", "Pruebas de software"],
        "alerta_o_consejo": "Permite inserción laboral temprana sin endeudamiento largo."
      }
    }
  ],
  "family_comparison_note": "Comparativa para revisar en familia: incluye opciones técnicas de 3 años y alternativas universitarias públicas."
}
```

Cuando `status` es `"ready"`, `recommendations` trae **al menos 3** opciones comparables.
