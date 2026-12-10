import * as query from "./queries/roster.ts";
import * as response from "./include/response.ts";
import { isValidYear, isValidCourse } from "./include/validations.ts";

export async function readRosters(url: URL, database: D1Database)
{
  const yearParam = url.searchParams.get('year')
  const courseParam = url.searchParams.get('course')

  try
  {
    if (yearParam === null && courseParam === null)
    {
      const rosterInfoStatement = await database.prepare(query.qRosterInfo).all()
      return response.rosterInfo(rosterInfoStatement.results);
    }
    const course = courseParam?.replace(/\s+/g, '').toUpperCase() ?? ''
    const year = yearParam?.trim() ?? ''

    if (!isValidCourse(course))
    {
      return response.readRosterCourseError();
    }

    if (!isValidYear(year))
    {
      return response.readRosterYearError();
    }

    const courseRosterStatement = database.prepare(query.qCourseRosterInfo).bind(Number(year), course);

    type CourseRosterInfo =
    {
        year: number;
        course: string;
        headTeacher: string;
        specialty: string | null;
        students: string;
    };

    const savedCourse = await courseRosterStatement.first<CourseRosterInfo>();

    if (savedCourse === null)
    {
        return response.readRosterCourseYearError();
    }   

    return response.courseRoster(savedCourse);
  }
  catch
  {
    return response.readRosterError();
  }
}