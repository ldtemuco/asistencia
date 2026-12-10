import * as query from "./queries/roster.ts";
import * as response from "./include/response.ts";
import { isValidYear, isValidCourse, isValidDate, isValidBlockNumber } from "./include/validations.ts";


export async function readAttendanceRoster(url: URL, database: D1Database)
{
  const year = url.searchParams.get('year')?.trim() ?? ''
  const course = url.searchParams.get('course')?.replace(/\s+/g, '').toUpperCase() ?? ''
  const date = url.searchParams.get('date')?.trim() ?? ''
  const block = url.searchParams.get('blockNumber')

  if (!isValidYear(year))
  {
    return response.attendanceRosterYearError();
  }

  if (!isValidCourse(course))
  {
    return response.attendanceRosterCourseError();
  }

  if (!isValidDate(date))
  {
    return response.attendanceRosterDateError();
  }

  if (!isValidBlockNumber(block))
  {
    return response.attendanceRosterBlockNumberError();
  }

  const blockNumber = Number(block)

  
  try
  {
    const savedCourse = await database.prepare(query.qSavedCourse).bind(Number(year), course).first()

    if (!savedCourse)
    {
      return response.attendanceRosterCourseYearError();
    }

    const { results: blocks } = await database.prepare(query.qBlocks).bind(Number(year)).all<{ blockNumber: number; label: string }>()

    
    if(!blocks.some(block => block.blockNumber === blockNumber))
    {
      return response.attendanceRosterBlockYearError();
    }
    const result = await database.prepare(query.qStudents).bind(date, blockNumber, Number(year), course, date, date).all()
    return response.attendanceRoster(savedCourse, date, blocks, blockNumber, result.results)     
    
  }
  catch
  {
    return response.attendanceRosterError();
  }
}