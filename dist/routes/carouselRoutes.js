"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const carouselController_1 = require("../controllers/carouselController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const multer_1 = __importDefault(require("multer"));
const router = express_1.default.Router();
router.get('/', carouselController_1.getCarouselItems);
router.post('/', authMiddleware_1.authenticateToken, (req, res, next) => {
    carouselController_1.uploadCarouselMedia.single('file')(req, res, (err) => {
        if (err instanceof multer_1.default.MulterError) {
            return res.status(400).json({
                success: false,
                error: {
                    code: 'UPLOAD_ERROR',
                    message: err.message
                }
            });
        }
        else if (err) {
            return res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_FILE',
                    message: err.message
                }
            });
        }
        next();
    });
}, carouselController_1.addCarouselItem);
router.put('/reorder', authMiddleware_1.authenticateToken, carouselController_1.reorderCarouselItems);
router.delete('/:id', authMiddleware_1.authenticateToken, carouselController_1.deleteCarouselItem);
exports.default = router;
