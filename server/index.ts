import { parseRosterCsv, RosterCsvError } from './rosterCsv'
import { readRosters } from './readRosters'
import { readAttendanceRoster } from './readAttendanceRoster'
import { saveAttendanceMarks } from './saveAttendanceMarks'
const maxCsvBytes = 256 * 1024

export default {
  async fetch(request, env)
  {
    const url = new URL(request.url)
    const isPreview = url.pathname === '/api/rosters/preview'
    const isSave = url.pathname === '/api/rosters'
    const isAttendanceRoster = url.pathname === '/api/attendance/roster'
    const isAttendanceMarks = url.pathname === '/api/attendance/marks'

    if (isPreview || isSave || isAttendanceRoster || isAttendanceMarks)
    {
      if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
      {
        return Response.json(
          { message: 'La importación está disponible en el entorno local.' },
          { status: 403 },
        )
      }

      if (isAttendanceMarks)
      {
        if (request.method !== 'POST')
        {
          return Response.json(
            { message: 'Método no permitido para esta ruta.' },
            { status: 405, headers: { Allow: 'POST' } },
          )
        }

        return saveAttendanceMarks(request, env.ROSTER_DB)
      }

      if (isAttendanceRoster)
      {
        if (request.method !== 'GET')
        {
          return Response.json(
            { message: 'Método no permitido para esta ruta.' },
            { status: 405, headers: { Allow: 'GET' } },
          )
        }

        return readAttendanceRoster(url, env.ROSTER_DB)
      }

      if (isSave && request.method === 'GET')
      {
        return readRosters(url, env.ROSTER_DB)
      }

      if (request.method !== 'POST')
      {
        return Response.json(
          { message: 'Método no permitido para esta ruta.' },
          {
            status: 405,
            headers: {
              Allow: isSave ? 'GET, POST' : 'POST',
              'Content-Type': 'application/json; charset=utf-8',
            },
          },
        )
      }

      const contentType = request.headers.get('Content-Type')?.split(';')[0]?.trim()

      if (contentType !== 'text/csv')
      {
        return Response.json(
          { message: 'El archivo debe enviarse como text/csv.' },
          { status: 415 },
        )
      }

      if (Number(request.headers.get('Content-Length')) > maxCsvBytes)
      {
        return Response.json(
          { message: 'El archivo supera los 256 KB.' },
          { status: 413 },
        )
      }

      try
      {
        const bytes = await request.arrayBuffer()

        if (bytes.byteLength > maxCsvBytes)
        {
          return Response.json(
            { message: 'El archivo supera los 256 KB.' },
            { status: 413 },
          )
        }

        const roster = parseRosterCsv(bytes)

        if (isPreview)
        {
          return Response.json(roster, {
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store',
            },
          })
        }

        const students = JSON.stringify(roster.students)

        const result = await env.ROSTER_DB.prepare(`
          INSERT INTO rosters (academic_year, course, head_teacher, specialty, students)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT (academic_year, course) DO NOTHING
        `).bind(
          roster.year,
          roster.course,
          roster.headTeacher,
          roster.specialty,
          students,
        ).run()

        if (result.meta.changes > 0)
        {
          return Response.json(
            { message: `Se guardaron ${roster.students.length} estudiantes.` },
            { status: 201 },
          )
        }

        const savedRoster = await env.ROSTER_DB.prepare(`
          SELECT head_teacher, specialty, students
          FROM rosters
          WHERE academic_year = ? AND course = ?
        `).bind(roster.year, roster.course).first<{
          head_teacher: string
          specialty: string | null
          students: string
        }>()

        if (
          savedRoster &&
          savedRoster.head_teacher === roster.headTeacher &&
          savedRoster.specialty === roster.specialty &&
          savedRoster.students === students
        )
        {
          return Response.json({ message: 'Esta nómina ya está guardada.' })
        }

        return Response.json(
          { message: 'Ya existe una nómina diferente para este curso y año.' },
          { status: 409 },
        )
      }
      catch (error)
      {
        if (error instanceof RosterCsvError)
        {
          return Response.json(
            { message: error.message },
            {
              status: 422,
              headers: { 'Content-Type': 'application/json; charset=utf-8' },
            },
          )
        }

        return Response.json(
          { message: 'No se pudo procesar la nómina.' },
          { status: 500 },
        )
      }
    }

    if (url.pathname.startsWith('/api/'))
    {
      return Response.json({ name: 'Cloudflare' })
    }

    return new Response(null, { status: 404 })
  },
} satisfies ExportedHandler<Env>