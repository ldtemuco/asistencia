//--------------------------------------------------------------------------------------------------
//readRosters.ts
//--------------------------------------------------------------------------------------------------
export const qRosterInfo = 
`
SELECT 
    academic_year AS year,
    course,
    specialty,
    json_array_length(students) AS studentCount
FROM 
    rosters
ORDER BY 
    academic_year DESC, 
    course
`;
//--------------------------------------------------------------------------------------------------
export const qCourseRosterInfo = 
`
SELECT 
    academic_year AS year,
    course,
    head_teacher AS headTeacher,
    specialty,
    students
FROM 
    rosters
WHERE 
    academic_year = ? 
    AND 
        course = ?
`;
//--------------------------------------------------------------------------------------------------

//--------------------------------------------------------------------------------------------------
//readAttendanceRoster.ts
//--------------------------------------------------------------------------------------------------
export const qSavedCourse = 
`
SELECT 
    academic_year AS year, 
    code AS course, specialty
FROM 
    courses
WHERE 
    academic_year = ? AND code = ?
`
//--------------------------------------------------------------------------------------------------
export const qBlocks = 
`SELECT 
    block_number AS blockNumber, 
    label
FROM 
    attendance_blocks
WHERE 
    academic_year = ?
ORDER BY 
    block_number
`;
//--------------------------------------------------------------------------------------------------
export const qStudents = 
`
SELECT 
    enrollment.id AS enrollmentId,
    student.run,
    student.paternal_surname AS paternalSurname,
    student.maternal_surname AS maternalSurname,
    student.given_names AS givenNames,
    mark.status
FROM 
    enrollments AS enrollment
INNER JOIN
    students AS student ON student.run = enrollment.student_run
LEFT JOIN 
    attendance_sessions AS session 
    ON 
        session.academic_year = enrollment.academic_year
    AND 
        session.course_code = enrollment.course_code
    AND 
        session.attendance_date = ?
    AND 
        session.block_number = ?
LEFT JOIN 
    attendance_marks AS mark 
    ON 
        mark.session_id = session.id
    AND 
        mark.enrollment_id = enrollment.id
WHERE 
    enrollment.academic_year = ?
    AND 
        enrollment.course_code = ?
    AND 
        enrollment.started_on <= ?
    AND 
        (enrollment.ended_on IS NULL OR enrollment.ended_on > ?)
ORDER BY 
    student.paternal_surname,
    student.maternal_surname,
    student.given_names,
    student.run
`;
//--------------------------------------------------------------------------------------------------

//--------------------------------------------------------------------------------------------------
//saveAttendanceMarks.ts
//--------------------------------------------------------------------------------------------------
export const qSelectBlock =
`
SELECT 
    1
FROM 
    courses AS course
INNER JOIN 
    attendance_blocks AS block
    ON 
        block.academic_year = course.academic_year
    WHERE 
        course.academic_year = ?
        AND 
            course.code = ?
        AND 
            block.block_number = ?
`;
//--------------------------------------------------------------------------------------------------
export const qActiveEnrollments =
`
SELECT 
    COUNT(*) AS total
FROM 
    json_each(?) AS mark
INNER JOIN 
    enrollments AS enrollment
    ON
        enrollment.id = json_extract(mark.value, '$.enrollmentId')
        WHERE enrollment.academic_year = ?
            AND 
                enrollment.course_code = ?
            AND 
                enrollment.started_on <= ?
            AND 
                (enrollment.ended_on IS NULL OR enrollment.ended_on > ?)
`;
//--------------------------------------------------------------------------------------------------
export const qInsertAttendanceSession =
`
INSERT INTO 
    attendance_sessions(academic_year, course_code, attendance_date, block_number)
VALUES 
    (?, ?, ?, ?)
ON CONFLICT 
    (academic_year, course_code, attendance_date, block_number) DO NOTHING
`;
//--------------------------------------------------------------------------------------------------
export const qInsertAttendanceMarks =
`
INSERT INTO 
    attendance_marks (session_id, enrollment_id, status)
    SELECT 
        session.id, enrollment.id, json_extract(mark.value, '$.status')
    FROM 
        attendance_sessions AS session
    CROSS JOIN 
        json_each(?) AS mark
    LEFT JOIN 
        enrollments AS enrollment
        ON 
            enrollment.id = json_extract(mark.value, '$.enrollmentId')
        AND 
            enrollment.academic_year = session.academic_year
        AND 
            enrollment.course_code = session.course_code
        AND 
            enrollment.started_on <= session.attendance_date
        AND 
            (enrollment.ended_on IS NULL OR enrollment.ended_on > session.attendance_date)
    WHERE 
        session.academic_year = ?
        AND 
            session.course_code = ?
        AND 
            session.attendance_date = ?
        AND 
            session.block_number = ?
ON CONFLICT (session_id, enrollment_id) DO UPDATE SET status = excluded.status
`;

export const qAttendanceCourses = 
`
SELECT 
    academic_year AS year, code AS course
FROM courses
ORDER BY 
    academic_year DESC, 
    code
`;