CREATE TABLE students (
    run TEXT NOT NULL PRIMARY KEY
        CHECK (length(run) = 9 AND run NOT GLOB '*[^0-9]*'),
    paternal_surname TEXT NOT NULL,
    maternal_surname TEXT NOT NULL,
    given_names TEXT NOT NULL
);

CREATE TABLE courses (
    academic_year INTEGER NOT NULL,
    code TEXT NOT NULL,
    specialty TEXT,
    head_teacher TEXT,
    PRIMARY KEY (academic_year, code)
);

CREATE TABLE enrollments (
    id INTEGER PRIMARY KEY,
    student_run TEXT NOT NULL,
    academic_year INTEGER NOT NULL,
    course_code TEXT NOT NULL,
    started_on TEXT NOT NULL,
    ended_on TEXT,
    CHECK (ended_on IS NULL OR ended_on >= started_on),
    FOREIGN KEY (student_run)
        REFERENCES students (run),
    FOREIGN KEY (academic_year, course_code)
        REFERENCES courses (academic_year, code)
);

CREATE UNIQUE INDEX enrollments_one_open_per_student_year
    ON enrollments (student_run, academic_year)
    WHERE ended_on IS NULL;

CREATE INDEX enrollments_by_course
    ON enrollments (academic_year, course_code, started_on);