import * as query from "./queries/roster.ts";
import * as response from "./include/response.ts";
import { isValidBlockNumber, isValidDate, isValidYear, isValidCourse, isValidAttendanceMark } from "./include/validations.ts";

export async function saveAttendanceMarks(request: Request, database: D1Database)
{
  const contentType = request.headers.get('Content-Type')?.split(';')[0]?.trim()

  if (contentType !== 'application/json')
  {
    return response.attendanceMarksContentTypeError();
  }

  const body: unknown = await request.json().catch(() => null)

  if (typeof body !== 'object' || body === null)
  {
    return response.attendanceMarksJSONBodyError();
  }

  const { year, date, blockNumber, marks } = body as Record<string, unknown>
  const courseValue = (body as Record<string, unknown>).course
  const course = typeof courseValue === 'string' ? courseValue.replace(/\s+/g, '').toUpperCase(): ''

  if(!isValidYear(String(year)))
  {
    return response.attendanceMarksYearError();
  }

  if(!isValidCourse(course))
  {
    return response.attendanceMarksCourseError();
  }

  if(!isValidDate(String(date)))
  {
    return response.attendanceMarksDateError();
  }

  if(!isValidBlockNumber(String(blockNumber)))
  {
    return response.attendanceMarksBlockNumberError();
  }  

  if (!Array.isArray(marks) || marks.length === 0 || !marks.every(isValidAttendanceMark))
  {
    return response.attendanceMarksInvalidMarksError();
  }

  if (new Set(marks.map(mark => mark.enrollmentId)).size !== marks.length)
  {
    return response.attendanceMarksDuplicateEnrollmentsError();
  }

  try
  {
    const selectedBlock = await database.prepare(query.qSelectBlock).bind(year, course, blockNumber).first()

    if (!selectedBlock)
    {
      return response.attendanceMarksCourseBlockYearError();
    }

    const marksJson = JSON.stringify(marks)
    const activeEnrollments = await database.prepare(query.qActiveEnrollments).bind(marksJson, year, course, date, date).first<{ total: number }>()

    if (activeEnrollments?.total !== marks.length)
    {
      return response.attendanceMarksExpiredEnrollmentsError();
    }

    await database.batch([
      database.prepare(query.qInsertAttendanceSession).bind(year, course, date, blockNumber),
      database.prepare(query.qInsertAttendanceMarks).bind(marksJson, year, course, date, blockNumber),
    ])

    return response.attendanceMarksSaveNotification(marks.length);
  }
  catch
  {
    return response.attendanceMarksSaveError();
  }
}