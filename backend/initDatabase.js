
const db = require('./config/database');

db.serialize(() => {

    db.run(`
        CREATE TABLE IF NOT EXISTS Users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS Books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            genre TEXT,
            description TEXT,
            cover_image TEXT
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS ReadingShelf (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            book_id INTEGER NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('Want to Read', 'Reading', 'Read')),
            FOREIGN KEY (user_id) REFERENCES Users(id),
            FOREIGN KEY (book_id) REFERENCES Books(id),
            UNIQUE(user_id, book_id)
        )
    `);

    console.log('Booktalk tables created successfully!');
});

db.close();
