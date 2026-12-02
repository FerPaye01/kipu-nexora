/** Prefijo contractual de los dilemas familiares del banco (`S7_familia_*`); el backend decide cuándo llegan. */
export const esPreguntaFamiliar = (id?: string | null) => !!id?.startsWith('S7_familia_')
