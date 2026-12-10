CREATE TABLE attendance_blocks (
    academic_year INTEGER NOT NULL,
    block_number INTEGER NOT NULL CHECK (block_number > 0),
    label TEXT NOT NULL CHECK (length(trim(label)) > 0),
    PRIMARY KEY (academic_year, block_number)
);

CREATE TABLE attendance_sessions (
    id INTEGER PRIMARY KEY,
    academic_year INTEGER NOT NULL,
    course_code TEXT NOT NULL,
    attendance_date TEXT NOT NULL
        CHECK (date(attendance_date, '+0 days') IS attendance_date),
    block_number INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (academic_year, course_code, attendance_date, block_number),
    FOREIGN KEY (academic_year, course_code)
        REFERENCES courses (academic_year, code),
    FOREIGN KEY (academic_year, block_number)
        REFERENCES attendance_blocks (academic_year, block_number)
);