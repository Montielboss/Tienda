const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() ?? '';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() ?? '';
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE_BYTES = 25 * 1024 * 1024;
const MAX_VIDEO_DURATION_SECONDS = 30;
const MAX_IMAGE_DIMENSION = 1600;
const WEBP_QUALITY = 0.82;

type CloudinaryFileType = 'image' | 'video';

function supportsWebP(): boolean {
    if (typeof HTMLCanvasElement === 'undefined') return false;
    return document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0;
}

export async function compressImage(file: File): Promise<File> {
    if (!supportsWebP()) return file;

    const img = new Image();
    const url = URL.createObjectURL(file);

    await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('No se pudo leer la imagen.'));
        img.src = url;
    });

    URL.revokeObjectURL(url);

    let { width, height } = img;
    if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
        if (width >= height) {
            height = Math.round((height * MAX_IMAGE_DIMENSION) / width);
            width = MAX_IMAGE_DIMENSION;
        } else {
            width = Math.round((width * MAX_IMAGE_DIMENSION) / height);
            height = MAX_IMAGE_DIMENSION;
        }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    return new Promise<File>((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) { reject(new Error('No se pudo comprimir la imagen.')); return; }
                resolve(new File([blob], file.name.replace(/\.[^/.]+$/, '.webp'), { type: 'image/webp' }));
            },
            'image/webp',
            WEBP_QUALITY,
        );
    });
}

export async function checkVideoDuration(file: File): Promise<number> {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        const url = URL.createObjectURL(file);
        video.src = url;
        const timeout = setTimeout(() => {
            URL.revokeObjectURL(url);
            reject(new Error('Tardó demasiado en leer el video.'));
        }, 10000);
        video.onloadedmetadata = () => {
            clearTimeout(timeout);
            URL.revokeObjectURL(url);
            resolve(video.duration);
        };
        video.onerror = () => {
            clearTimeout(timeout);
            URL.revokeObjectURL(url);
            reject(new Error('No se pudo leer el video.'));
        };
    });
}

export async function uploadFileToCloudinary(file: File): Promise<{ url: string; type: CloudinaryFileType }> {
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
        throw new Error('Configura VITE_CLOUDINARY_CLOUD_NAME y VITE_CLOUDINARY_UPLOAD_PRESET antes de compilar.');
    }

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
        throw new Error('Elige un archivo de imagen o video.');
    }

    if (isImage) {
        if (file.size > MAX_IMAGE_SIZE_BYTES) {
            throw new Error('La foto debe pesar menos de 5 MB.');
        }
    }

    if (isVideo) {
        if (file.size > MAX_VIDEO_SIZE_BYTES) {
            throw new Error('El video debe pesar menos de 25 MB.');
        }
        const duration = await checkVideoDuration(file);
        if (duration > MAX_VIDEO_DURATION_SECONDS) {
            throw new Error(`El video dura ${Math.round(duration)} segundos. Máximo 30 segundos.`);
        }
    }

    let fileToUpload = file;
    if (isImage) {
        try {
            fileToUpload = await compressImage(file);
        } catch {
            // Si falla la compresión, se sube el original.
        }
    }

    const formData = new FormData();
    formData.append('file', fileToUpload);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/upload`, {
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
            : 'No se pudo subir el archivo a Cloudinary.';
        throw new Error(errorMessage);
    }

    if (typeof result.secure_url !== 'string') {
        throw new Error('Cloudinary no devolvió el enlace del archivo.');
    }

    return { url: result.secure_url, type: isImage ? 'image' : 'video' };
}

export async function uploadImageToCloudinary(file: File): Promise<string> {
    const result = await uploadFileToCloudinary(file);
    if (result.type !== 'image') {
        throw new Error('El archivo subido no es una imagen.');
    }
    return result.url;
}
