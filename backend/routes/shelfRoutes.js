
const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');

const {
    getShelf,
    addToShelf,
    updateShelfStatus,
    removeFromShelf
} = require('../controllers/shelfController');

// All shelf routes require login
router.use(authMiddleware);

router.get('/', getShelf);
router.post('/', addToShelf);
router.put('/:id', updateShelfStatus);
router.delete('/:id', removeFromShelf);

module.exports = router;
