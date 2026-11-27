import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '../lib/firebase';

const MAX_DIMENSION = 1600; // px on the longest side - plenty for a full-screen product photo
const QUALITY = 0.82;

/**
 * Shrink and re-encode a photo in the browser before upload.
 * Phone photos are often 3-5MB; this typically brings them to 150-400KB with no visible loss.
 * Falls back to the original file if anything goes wrong or the result isn't smaller.
 * @param {File} file
 * @returns {Promise<File>}
 */
export const compressImage = async (file) => {
  try {
    // imageOrientation keeps portrait phone photos the right way up
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const toBlob = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));

    // Prefer WebP; browsers that can't encode it hand back PNG, so use JPEG instead
    let blob = await toBlob('image/webp');
    if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg');
    if (!blob || blob.size >= file.size) return file;

    const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.${extension}`, { type: blob.type });
  } catch (error) {
    console.warn('Image compression skipped:', error);
    return file;
  }
};

/**
 * Upload image to Firebase Storage (compressed first)
 * @param {File} file - Image file
 * @param {string} productId - Product ID for organizing images
 * @returns {Promise<string>} - Download URL of uploaded image
 */
export const uploadProductImage = async (file, productId) => {
  if (!file) throw new Error('No file provided');

  const optimized = await compressImage(file);

  // Create unique filename
  const timestamp = Date.now();
  const filename = `${timestamp}-${optimized.name}`;
  const storageRef = ref(storage, `products/${productId}/${filename}`);

  try {
    // Long cache lifetime: each upload gets a unique name, so the file never changes
    await uploadBytes(storageRef, optimized, {
      contentType: optimized.type,
      cacheControl: 'public, max-age=31536000, immutable',
    });

    return await getDownloadURL(storageRef);
  } catch (error) {
    console.error('Error uploading image:', error);
    throw error;
  }
};

/**
 * Delete image from Firebase Storage
 * @param {string} imageUrl - Full URL of image to delete
 */
export const deleteProductImage = async (imageUrl) => {
  try {
    // Extract path from URL
    const urlParts = imageUrl.split('/o/');
    if (urlParts.length < 2) return;
    
    const pathPart = urlParts[1].split('?')[0];
    const path = decodeURIComponent(pathPart);
    
    const imageRef = ref(storage, path);
    await deleteObject(imageRef);
  } catch (error) {
    console.error('Error deleting image:', error);
    // Don't throw - image might already be deleted
  }
};

/**
 * Validate image file
 * @param {File} file - Image file to validate
 * @returns {Object} - {valid: boolean, error: string}
 */
export const validateImage = (file) => {
  const maxSize = 15 * 1024 * 1024; // 15MB - images are compressed before upload
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (!file) {
    return { valid: false, error: 'No file provided' };
  }

  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Only JPG, PNG, and WebP images are allowed' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: 'Image must be less than 15MB' };
  }

  return { valid: true, error: null };
};