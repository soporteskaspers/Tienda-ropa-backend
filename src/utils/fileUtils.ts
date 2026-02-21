import fs from 'fs';
import path from 'path';

/**
 * Eliminar un archivo del sistema de archivos
 * @param filename - Nombre del archivo a eliminar
 */
export const deleteFile = (filename: string): void => {
  try {
    const filePath = path.join(__dirname, '../../uploads', filename);
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error(`Error deleting file ${filename}:`, error);
  }
};

/**
 * Eliminar múltiples archivos del sistema de archivos
 * @param filenames - Array de nombres de archivos a eliminar
 */
export const deleteFiles = (filenames: string[]): void => {
  filenames.forEach(filename => deleteFile(filename));
};
