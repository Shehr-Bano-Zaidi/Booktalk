const db = require('../config/database');

// Get logged-in user's shelf
const getShelf = async (req, res) => {
    try {
        const result = await db.execute({
            sql: `SELECT Books.*, ReadingShelf.status, ReadingShelf.id AS shelf_id
                  FROM ReadingShelf
                  JOIN Books ON ReadingShelf.book_id = Books.id
                  WHERE ReadingShelf.user_id = ?`,
            args: [req.session.userId]
        });

        res.json(result.rows);
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch shelf'
        });
    }
};

// Add book to shelf
const addToShelf = async (req, res) => {
    const { book_id, status } = req.body;
    const allowedStatuses = ['Want to Read', 'Reading', 'Read'];

    if (!book_id || !allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: 'Valid book ID and reading status are required'
        });
    }

    try {
        const result = await db.execute({
            sql: `INSERT INTO ReadingShelf (user_id, book_id, status)
                  VALUES (?, ?, ?)`,
            args: [req.session.userId, book_id, status]
        });

        res.status(201).json({
            message: 'Book added to shelf',
            shelfId: Number(result.lastInsertRowid)
        });
    } catch (error) {
        if (error.message && error.message.includes('UNIQUE')) {
            return res.status(409).json({
                message: 'Book already exists on your shelf'
            });
        }

        if (error.message && error.message.includes('FOREIGN KEY')) {
            return res.status(404).json({
                message: 'Book not found'
            });
        }

        res.status(500).json({
            message: 'Failed to add book'
        });
    }
};

// Update reading status
const updateShelfStatus = async (req, res) => {
    const { status } = req.body;
    const allowedStatuses = ['Want to Read', 'Reading', 'Read'];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: 'Invalid reading status'
        });
    }

    try {
        const result = await db.execute({
            sql: `UPDATE ReadingShelf
                  SET status = ?
                  WHERE id = ? AND user_id = ?`,
            args: [status, req.params.id, req.session.userId]
        });

        if (result.rowsAffected === 0) {
            return res.status(404).json({
                message: 'Shelf entry not found'
            });
        }

        res.json({
            message: 'Reading status updated'
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to update shelf'
        });
    }
};

// Remove book from shelf
const removeFromShelf = async (req, res) => {
    try {
        const result = await db.execute({
            sql: `DELETE FROM ReadingShelf
                  WHERE id = ? AND user_id = ?`,
            args: [req.params.id, req.session.userId]
        });

        if (result.rowsAffected === 0) {
            return res.status(404).json({
                message: 'Shelf entry not found'
            });
        }

        res.json({
            message: 'Book removed from shelf'
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to remove book'
        });
    }
};

module.exports = {
    getShelf,
    addToShelf,
    updateShelfStatus,
    removeFromShelf
};
