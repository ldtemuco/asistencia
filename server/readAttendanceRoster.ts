import * as query from './queries/roster.ts';
import * as response from './include/response.ts';
import {
  isValidYear,
  isValidCourse,
  isValidDate,
  isValidBlockNumber,
} from './include/validations.ts';

export async function readAttendanceRoster(url: URL, database: D1Database)
{
  if (!url.search)
  {
    try
    {
      const { results } = await database.prepare(query.qAttendanceCourses).all();
      return response.rosterInfo(results);
    }
    catch
    {
      return response.attendanceRosterError();
    }
  }

  const year = url.searchParams.get('year')?.trim() ?? '';
  const course = url.searchParams.get('course')?.replace(/\s+/g, '').toUpperCase() ?? '';
  const date = url.searchParams.get('date')?.trim() ?? '';
  const block = url.searchParams.get('blockNumber');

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

  if (block !== null && !isValidBlockNumber(block))
  {
    return response.attendanceRosterBlockNumberError();
  }

  const academicYear = Number(year);
  const blockNumber = block === null ? null : Number(block);

  try
  {
    const savedCourse = await database.prepare(query.qSavedCourse)
      .bind(academicYear, course)
      .first();

    if (!savedCourse)
    {
      return response.attendanceRosterCourseYearError();
    }

    const { results: blocks } = await database.prepare(query.qBlocks)
      .bind(academicYear)
      .all<{ blockNumber: number; label: string }>();

    if (blockNumber !== null && !blocks.some(item => item.blockNumber === blockNumber))
    {
      return response.attendanceRosterBlockYearError();
    }

    const { results: students } = await database.prepare(query.qStudents)
      .bind(date, blockNumber, academicYear, course, date, date)
      .all();

    return response.attendanceRoster(savedCourse, date, blocks, blockNumber, students);
  }
  catch
  {
    return response.attendanceRosterError();
  }
}