CREATE TABLE rosters (
    academic_year INTEGER NOT NULL,
    course TEXT NOT NULL,
    head_teacher TEXT NOT NULL,
    students TEXT NOT NULL CHECK (json_valid(students)),
    imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (academic_year, course)
);