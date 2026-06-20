/**
 * Utility for converting File objects to Base64 strings.
 * 
 * @param {File} file 
 * @returns {Promise<string>} Base64 string without data prefix
 */
export const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result;
      // Remove data:image/jpeg;base64, prefix
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => {
      console.error(`[imageUtils:fileToBase64] Failed to read file ${file.name}:`, error);
      reject(error);
    };
  });
};

/**
 * Creates a 256px max-dimension JPEG thumbnail for local display and persistence.
 * 
 * @param {File} file 
 * @returns {Promise<string>} Base64 string WITH data:image/jpeg;base64, prefix
 */
export const downscaleImage = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const max_size = 256;

        if (width > height) {
          if (width > max_size) {
            height *= max_size / width;
            width = max_size;
          }
        } else {
          if (height > max_size) {
            width *= max_size / height;
            height = max_size;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(dataUrl);
      };
      img.onerror = (err) => {
        console.error("[imageUtils:downscaleImage] Image load error:", err);
        reject(err);
      };
    };
    reader.onerror = (err) => {
      console.error("[imageUtils:downscaleImage] File read error:", err);
      reject(err);
    };
  });
};

/**
 * Removes preview_url or heavy fields before sending to profile API
 * to keep the payload size manageable.
 */
export const stripPreviews = (analyses) => {
  return analyses.map(({ image_hash, description, scores, overall, improvement }) => ({
    image_hash,
    description,
    scores,
    overall,
    improvement
  }));
};