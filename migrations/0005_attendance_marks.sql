CREATE TABLE attendance_marks (
    session_id INTEGER NOT NULL,
    enrollment_id INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('present', 'absent')),
    PRIMARY KEY (session_id, enrollment_id),
    FOREIGN KEY (session_id)
        REFERENCES attendance_sessions (id),
    FOREIGN KEY (enrollment_id)
        REFERENCES enrollments (id)
);