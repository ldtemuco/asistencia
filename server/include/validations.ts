const MAX_YEAR = 3000;

export function isValidDate(dateString: string): boolean
{
  const parsedDate = new Date(`${dateString}T00:00:00Z`);
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === dateString;
}

export function isValidYear(yearString: string): boolean
{
  const yearNumber = Number(yearString);
  return /^\d{4}$/.test(yearString) && yearNumber >= 1900 && yearNumber <= MAX_YEAR;
}

export function isValidCourse(courseString: string): boolean
{
  return /^[A-Z0-9]+$/.test(courseString);
}

export function isValidBlockNumber(blockNumberString: string | null): blockNumberString is string
{
  if (blockNumberString === null || !/^\d+$/.test(blockNumberString))
  {
      return false;
  }
  const blockNumber = Number(blockNumberString);
  return Number.isSafeInteger(blockNumber) && blockNumber > 0;
}

export function  isValidEnrollmentId(enrollmentId: unknown): enrollmentId is number
{
  return typeof enrollmentId === 'number' && Number.isSafeInteger(enrollmentId) && enrollmentId > 0;
}

export function isValidStatus(status: unknown): status is 'present' | 'absent'
{
  return status === 'present' || status === 'absent';
}

export function isValidAttendanceMark(mark: unknown)
{
  if (typeof mark !== 'object' || mark === null)
  {
    return false
  }

  const { enrollmentId, status } = mark as Partial<{ enrollmentId: unknown; status: unknown }>

  return isValidEnrollmentId(enrollmentId) && isValidStatus(status)
}