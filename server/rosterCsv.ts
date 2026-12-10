export class RosterCsvError extends Error {}

const specialtyNames = new Map([
  ['contabilidad', 'Contabilidad'],
  ['administracion', 'Administración'],
  ['programacion', 'Programación'],
  ['grafica', 'Gráfica'],
  ['formacion general', 'Formación General'],
  ['formaciongeneral', 'Formación General'],
])

function normalizeRun(value: string): string | null
{
  if (!/^[0-9]{8,9}$/.test(value))
  {
    return null
  }

  return value.padEnd(9, '0')
}

export function parseRosterCsv(bytes: ArrayBuffer)
{
  let csv: string

  try
  {
    csv = new TextDecoder('utf-8', {
      fatal: true,
      ignoreBOM: false,
    }).decode(bytes)
  }
  catch
  {
    csv = new TextDecoder('windows-1252').decode(bytes)
  }

  // Lee un campo a la vez, incluidos los campos entre comillas.
  const field = /(?:"((?:[^"]|"")*)"|([^";\r\n]*))(?:(;|\r\n|\n|\r)|$)/y
  const rows: { line: number; cells: string[] }[] = []
  let cells: string[] = []
  let line = 1
  let rowLine = 1
  let offset = 0

  while (offset < csv.length || cells.length > 0)
  {
    field.lastIndex = offset
    const match = field.exec(csv)

    if (!match)
    {
      throw new RosterCsvError(`Fila ${rowLine}: revisa las comillas y los separadores.`)
    }

    const value = match[1]?.replaceAll('""', '"') ?? match[2] ?? ''
    cells.push(value.trim().normalize('NFC'))
    line += (match[0].match(/\r\n|\n|\r/g) ?? []).length
    offset = field.lastIndex

    if (match[3] !== ';')
    {
      if (cells.some(Boolean))
      {
        rows.push({ line: rowLine, cells })
      }

      cells = []
      rowLine = line
    }
  }

  const [headTeacherRow, courseRow, yearRow, ...tableRows] = rows
  const metadata = [
    [headTeacherRow, 'JEFATURA'],
    [courseRow, 'CURSO'],
    [yearRow, 'AÑO'],
  ] as const

  for (const [row, label] of metadata)
  {
    if (row?.cells[0]?.toUpperCase() !== label || row.cells.slice(2).some(Boolean))
    {
      throw new RosterCsvError(`Se esperaba el campo ${label} al comienzo del archivo.`)
    }
  }

  const headTeacher = headTeacherRow?.cells[1] ?? ''
  const course = courseRow?.cells[1]?.replace(/\s+/g, '').toUpperCase() ?? ''
  const year = yearRow?.cells[1] ?? ''

  if (!course || !/^\d{4}$/.test(year) || Number(year) < 1900)
  {
    throw new RosterCsvError('Indica un curso y un año válido de cuatro dígitos.')
  }

  const specialtyRow = tableRows[0]?.cells[0]?.toUpperCase() === 'ESPECIALIDAD'
    ? tableRows[0]
    : undefined
  const [header, ...records] = specialtyRow ? tableRows.slice(1) : tableRows

  const specialtyKey = (specialtyRow?.cells[1] ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')

  const specialty = specialtyNames.get(specialtyKey) ?? null

  if (specialtyRow && (specialty === null || specialtyRow.cells.slice(2).some(Boolean)))
  {
    const allowedNames = [...new Set(specialtyNames.values())].join(', ')
    throw new RosterCsvError(
      `Fila ${specialtyRow.line}: indica una especialidad válida (${allowedNames}).`,
    )
  }

  const expected = 'N;APELLIDO PATERNO;APELLIDO MATERNO;NOMBRES'
  const headings = header?.cells.map(cell => cell.toUpperCase()) ?? []
  const runIndex = headings.indexOf('RUN')

  if (headings.filter((_, index) => index !== runIndex).join(';') !== expected)
  {
    throw new RosterCsvError(`Se esperaban las columnas ${expected}, con RUN opcional.`)
  }

  const numbers = new Set<number>()
  const runs = new Set<string>()

  const students = records.flatMap(({ line, cells }) =>
  {
    const [numberText = '', paternalSurname = '', maternalSurname = '', givenNames = ''] =
      cells.filter((_, index) => index !== runIndex)

    const runValue = runIndex < 0 ? '' : cells[runIndex] ?? ''
    const listNumber = Number(numberText)

    if (
      cells.length !== headings.length ||
      !/^\d+$/.test(numberText) ||
      !Number.isSafeInteger(listNumber) ||
      listNumber < 1
    )
    {
      throw new RosterCsvError(
        `Fila ${line}: se esperan ${headings.length} columnas y un número de lista válido.`,
      )
    }

    if (!paternalSurname && !maternalSurname && !givenNames && !runValue)
    {
      return []
    }

    if ((!paternalSurname && !maternalSurname) || !givenNames)
    {
      throw new RosterCsvError(`Fila ${line}: completa los nombres y al menos un apellido.`)
    }

    if (numbers.has(listNumber))
    {
      throw new RosterCsvError(`Fila ${line}: el número de lista ${listNumber} está repetido.`)
    }

    const run = runIndex < 0 ? null : normalizeRun(runValue)

    if (runIndex >= 0 && !run)
    {
      throw new RosterCsvError(`Fila ${line}: el RUN debe contener 8 o 9 números sin el dígito verificador, sin puntos y sin guiones.`)
    }

    if (run && runs.has(run))
    {
      throw new RosterCsvError(`Fila ${line}: el ID ${run} está repetido.`)
    }

    if (run)
    {
      runs.add(run)
    }

    numbers.add(listNumber)

    return [{
      listNumber,
      paternalSurname,
      maternalSurname,
      givenNames,
      ...(run ? { run } : {}),
    }]
  })

  if (students.length === 0)
  {
    throw new RosterCsvError('La nómina debe incluir al menos un estudiante.')
  }

  students.sort((first, second) => first.listNumber - second.listNumber)

  return {
    headTeacher,
    course,
    year: Number(year),
    specialty,
    hasRun: runIndex >= 0,
    students,
  }
}