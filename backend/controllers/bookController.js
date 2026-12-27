const db = require('../config/database');

// Get all books and search books
const getBooks = async (req, res) => {
    const search = req.query.search || '';

    try {
        const result = await db.execute({
            sql: `SELECT * FROM Books
                  WHERE title LIKE ? OR author LIKE ?
                  ORDER BY title`,
            args: [`%${search}%`, `%${search}%`]
        });

        res.json(result.rows);
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch books'
        });
    }
};

// Get a single book
const getBookById = async (req, res) => {
    try {
        const result = await db.execute({
            sql: 'SELECT * FROM Books WHERE id = ?',
            args: [req.params.id]
        });

        const book = result.rows[0];

        if (!book) {
            return res.status(404).json({
                message: 'Book not found'
            });
        }

        res.json(book);
    } catch (error) {
        res.status(500).json({
            message: 'Database error'
        });
    }
};

// Add a new book
const addBook = async (req, res) => {
    const { title, author, genre, description, cover_image, pdf_url } = req.body;

    if (!title || !author) {
        return res.status(400).json({
            message: 'Title and author are required'
        });
    }

    try {
        const result = await db.execute({
            sql: `INSERT INTO Books (title, author, genre, description, cover_image, pdf_url)
                  VALUES (?, ?, ?, ?, ?, ?)`,
            args: [title, author, genre || null, description || null, cover_image || null, pdf_url || null]
        });

        res.status(201).json({
            message: 'Book added successfully',
            bookId: Number(result.lastInsertRowid)
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to add book'
        });
    }
};

module.exports = { getBooks, getBookById, addBook };
