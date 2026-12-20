const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() ?? '';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() ?? '';
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

export async function uploadImageToCloudinary(file: File): Promise<string> {
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
        throw new Error('Configura VITE_CLOUDINARY_CLOUD_NAME y VITE_CLOUDINARY_UPLOAD_PRESET antes de compilar.');
    }
    if (!file.type.startsWith('image/')) {
        throw new Error('Elige un archivo de imagen.');
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        throw new Error('La foto debe pesar menos de 10 MB.');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/image/upload`, {
        method: 'POST',
        body: formData,
    });

    let payload: unknown;
    try {
        payload = await response.json();
    } catch {
        throw new Error('Cloudinary respondió con un formato inesperado. Inténtalo de nuevo.');
    }
    if (typeof payload !== 'object' || payload === null) {
        throw new Error('Cloudinary respondió con un formato inesperado. Inténtalo de nuevo.');
    }

    const result = payload as Record<string, unknown>;
    if (!response.ok) {
        const uploadError = result.error;
        const errorMessage = typeof uploadError === 'object'
            && uploadError !== null
            && 'message' in uploadError
            && typeof uploadError.message === 'string'
            ? uploadError.message
            : 'No se pudo subir la foto a Cloudinary.';
        throw new Error(errorMessage);
    }
    if (typeof result.secure_url !== 'string') {
        throw new Error('Cloudinary no devolvió el enlace de la foto.');
    }

    return result.secure_url;
}
