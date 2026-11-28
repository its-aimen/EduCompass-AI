import sqlite3
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
db_path = os.path.join(BASE_DIR, "students.db")

connection = sqlite3.connect(db_path)

cursor = connection.cursor()

cursor.execute("""
CREATE TABLE IF NOT EXISTS students(

    id INTEGER PRIMARY KEY AUTOINCREMENT,

    name TEXT NOT NULL,

    email TEXT NOT NULL,

    semester INTEGER,

    age INTEGER,

    department TEXT,

    phone TEXT

)
""")

connection.commit()

print("Students table created successfully!")

connection.close()