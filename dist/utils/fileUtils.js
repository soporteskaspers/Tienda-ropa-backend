"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteFiles = exports.deleteFile = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
/**
 * Eliminar un archivo del sistema de archivos
 * @param filename - Nombre del archivo a eliminar
 */
const deleteFile = (filename) => {
    try {
        const filePath = path_1.default.join(__dirname, '../../uploads', filename);
        if (fs_1.default.existsSync(filePath)) {
            fs_1.default.unlinkSync(filePath);
        }
    }
    catch (error) {
        console.error(`Error deleting file ${filename}:`, error);
    }
};
exports.deleteFile = deleteFile;
/**
 * Eliminar múltiples archivos del sistema de archivos
 * @param filenames - Array de nombres de archivos a eliminar
 */
const deleteFiles = (filenames) => {
    filenames.forEach(filename => (0, exports.deleteFile)(filename));
};
exports.deleteFiles = deleteFiles;
