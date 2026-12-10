INSERT INTO courses (academic_year, code, specialty, head_teacher)
SELECT 2027, '1A', 'Formación General', head_teacher
FROM rosters
WHERE academic_year = 2027 AND course = '1A'
ON CONFLICT (academic_year, code) DO NOTHING;

INSERT INTO students (run, paternal_surname, maternal_surname, given_names)
SELECT
    json_extract(entry.value, '$.run'),
    json_extract(entry.value, '$.paternalSurname'),
    json_extract(entry.value, '$.maternalSurname'),
    json_extract(entry.value, '$.givenNames')
FROM rosters AS roster
CROSS JOIN json_each(roster.students) AS entry
WHERE roster.academic_year = 2027 AND roster.course = '1A'
ON CONFLICT (run) DO NOTHING;

INSERT INTO enrollments (student_run, academic_year, course_code, started_on)
SELECT
    json_extract(entry.value, '$.run'),
    roster.academic_year,
    roster.course,
    '2027-03-01'
FROM rosters AS roster
CROSS JOIN json_each(roster.students) AS entry
WHERE roster.academic_year = 2027
  AND roster.course = '1A'
  AND NOT EXISTS (
      SELECT 1
      FROM enrollments AS existing
      WHERE existing.student_run = json_extract(entry.value, '$.run')
        AND existing.academic_year = roster.academic_year
        AND existing.course_code = roster.course
        AND existing.started_on = '2027-03-01'
  );