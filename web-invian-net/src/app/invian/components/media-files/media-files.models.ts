/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
import { SafeResourceUrl } from '@angular/platform-browser';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { groupBy, isNil, startsWith } from 'lodash-es';
import { Observable, defer, first, fromEvent } from 'rxjs';

export enum FileTypes {
    image = 'image',
    video = 'video',
    xlsx = 'xlsx', // excel
    pptx = 'pptx', // ppt
    docx = 'docx', // word
    pdf = 'pdf',
    zip = 'zip',
    html = 'html',
    audio = 'audio',
    sequence = 'sequence',
    carousel = 'carousel',
}

export enum Measures {
    BYTES = 'bytes',
    KB = 'KB',
    MB = 'MB',
    GB = 'GB',
}

export enum FileModes {
    contain = 'contain',
    cover = 'cover',
    avatar = 'avatar',
}

export class FileDimension<D> {
    width: D;
    height: D;

    constructor(width: D, height: D) {
        this.width = width;
        this.height = height;
    }
}

export class AspectRatio<D> {
    width: D;
    height: D;

    constructor(width: D, height: D) {
        this.width = width;
        this.height = height;
    }
}

export const STANDARD_ART_DURATION = 600;

export class Files {
    static getType(url: string | null | undefined): FileTypes | null {
        if (!url) return null;

        const mimeType = this.getMimeType(url);

        return this.getTypeOfMimeType(mimeType);
    }

    static isFileType(value: string): boolean {
        return Object.values(FileTypes).includes(value as FileTypes);
    }

    static getFilename(url: string | null): string {
        if (!url) return '';

        const last = url.lastIndexOf('/');
        const lastPoint = url.lastIndexOf('.');

        return url.substring(last + 1, lastPoint);
    }

    static getMimeType(url: string): string {
        if (!url) return url;

        const fileFormat = this.getFileFormat(url);

        if (!fileFormat) return url;

        const type = mimeTypeData[fileFormat];

        return type;
    }

    static addMimeType(name: string, type: string): string {
        const currentMime = Files.getMimeType(name);

        if (type === currentMime) return name;

        return name + '.' + type.split('/')[1];
    }

    static getExtension(url: string): string | null {
        if (!url) return null;

        const cleanUrl = BaseUrl.cleanUrl(url);
        const last = cleanUrl.lastIndexOf('.');

        return cleanUrl.substring(last, cleanUrl.length);
    }

    static setExtension(url: string | null | undefined, extension: string): string | null {
        if (!url) return null;

        const last = url.lastIndexOf('.');

        return url.substring(0, last) + extension;
    }

    /**
     * Determines wheter the path is a no image path. Search for the word "no_image" in the path.
     * In case the path for no image changes, this function will need to be updated
     * @param path : string - Can be either a URL or a data URI representing the video file
     * @returns boolean - True if the path is a no image path
     */
    static isANoImagePath(path: string | null): boolean {
        if (!path) return false;
        return path.split('/').includes('no_image');
    }

    static getFileFormat(url: string | null): FileFormat | null {
        if (!url) return null;

        const extension = this.getExtension(url);

        if (!extension) return null;

        return extension.substring(1) as FileFormat;
    }

    static readFile(file: File): Observable<string> {
        return new Observable<string>((observer) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                observer.next(reader.result as string);
                observer.complete();
            };
        });
    }

    /**
     * Convert a MIME type to a file type
     * @param mimeType : string - MIME type of the file
     * @returns : FileTypes | null - The type of the file
     */

    static getTypeOfMimeType(mimeType: string | null): FileTypes | null {
        if (!mimeType) return null;

        const fileTypes = [
            { types: typeImage, fileType: FileTypes.image },
            { types: typeVideo, fileType: FileTypes.video },
            { types: typeExcel, fileType: FileTypes.xlsx },
            { types: typePpt, fileType: FileTypes.pptx },
            { types: typeWord, fileType: FileTypes.docx },
            { types: typePdf, fileType: FileTypes.pdf },
            { types: typeAudio, fileType: FileTypes.audio },
            { types: typeZip, fileType: FileTypes.zip },
            { types: typeHtml, fileType: FileTypes.html },
        ];

        for (const key in fileTypes) {
            if (Object.values(fileTypes[key].types).includes(mimeType)) {
                return fileTypes[key].fileType;
            }
        }

        return null;
    }

    static getMimeTypeOfType(fileType: FileTypes): string[] | null {
        switch (fileType) {
            case FileTypes.image:
                return Object.values(typeImage) as string[];
            case FileTypes.video:
                return Object.values(typeVideo) as string[];
            case FileTypes.audio:
                return Object.values(typeAudio) as string[];
            case FileTypes.html:
                return Object.values(typeHtml) as string[];
            case FileTypes.xlsx:
                return Object.values(typeExcel) as string[];
            case FileTypes.pptx:
                return Object.values(typePpt) as string[];
            case FileTypes.docx:
                return Object.values(typeWord) as string[];
            case FileTypes.pdf:
                return Object.values(typePdf) as string[];
            case FileTypes.zip:
                return Object.values(typeZip) as string[];
            default:
                return null;
        }
    }

    static mimeTypesToExtensions(mimeArray: string[]): string[] {
        const result: string[] = [];

        for (const mime of mimeArray) {
            const ext = Object.keys(mimeTypeData).find(
                (key) => mimeTypeData[key as keyof typeof mimeTypeData] === mime
            );

            if (ext && !result.includes(ext)) {
                result.push(ext);
            }
        }

        return result;
    }

    static validateFileType(file: File, allowedTypes: string[]): boolean {
        const fileName = file.name.toLowerCase();
        const fileExtension = this.getExtension(fileName);

        // Extension validation
        let extensionValid = false;
        if (fileExtension) {
            const allowedExtensions = this.mimeTypesToExtensions(allowedTypes);
            extensionValid = allowedExtensions.includes(fileExtension.substring(1));
        }

        // MIME type validation
        let mimeTypeValid = false;
        const fileTypeSplit = file.type.split('/');
        for (const type of allowedTypes) {
            const splitted = type.split('/');
            if (fileTypeSplit[0] === splitted[0]) {
                if (splitted[1] === '*' || fileTypeSplit[1].trim().toLowerCase() === splitted[1].trim().toLowerCase()) {
                    mimeTypeValid = true;
                    break;
                }
            }
        }

        return extensionValid && mimeTypeValid;
    }

    static groupByFileTypes(mimeType: string[]): Record<FileTypes, string[]> {
        const files = mimeType
            .map((mimeType) => {
                const fileType = Files.getTypeOfMimeType(mimeType);
                if (!fileType) return null;
                return { type: fileType, mimeType };
            })
            .filter((f) => f) as { type: FileTypes; mimeType: string }[];

        const grouped = groupBy(files, 'type');

        return Object.entries(grouped).reduce(
            (acc, [key, value]) => {
                acc[key as FileTypes] = value.map((f) => f.mimeType);
                return acc;
            },
            {} as Record<FileTypes, string[]>
        );
    }

    /**
     * Get a size in bytes of a numeric value
     * @param size type string | number | null
     * @param measure type Measures
     * @returns type string
     */
    static transformSize(size: string | number | null, measure?: Measures): string {
        if (isNil(size)) return '';

        const KBsize = 1024;

        if (typeof size === 'string') {
            size = parseInt(size, 10);
        }

        if (!measure) {
            if (size < KBsize) {
                measure = Measures.BYTES;
            } else if (size < Math.pow(KBsize, 2)) {
                measure = Measures.KB;
            } else if (size < Math.pow(KBsize, 3)) {
                measure = Measures.MB;
            } else if (size >= Math.pow(KBsize, 3)) {
                measure = Measures.GB;
            }
        }

        switch (measure) {
            case Measures.KB:
                size = size / KBsize;
                break;
            case Measures.MB:
                size = size / Math.pow(KBsize, 2);
                break;
            case Measures.GB:
                size = size / Math.pow(KBsize, 3);
                break;
        }

        return measure === Measures.BYTES ? `${size} ${measure}` : `${size.toFixed(2)} ${measure}`;
    }

    /**
     * Open files in a new window
     * @param url type string
     */
    static open(url: string): void {
        if (url) window.open(url, '_blank');
    }

    /**
     * Download files by creating a hyperlink element
     * @param url type string
     * @param name type string
     */
    static download(url: string, name?: string | null): void {
        if (!url) return;

        if (!name) name = this.getFilename(url);

        const extension = this.getExtension(url);

        fetch(url).then((t) => {
            return t.blob().then((b) => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(b);
                a.setAttribute('download', name + extension);
                a.click();
            });
        });
    }

    /**
     * Download file and return it as a Blob
     * @param url : string - The URL of the file. Could be a data URI or a URL
     * @returns : Observable<Blob> - The file as a Blob
     */
    static urlToBlob(url: string): Observable<Blob> {
        const parsedUrl = BaseUrl.format(url);

        return new Observable<Blob>((observer) => {
            fetch(parsedUrl)
                .then((response) => response.blob())
                .then((blob) => {
                    observer.next(blob);
                    observer.complete();
                });
        });
    }

    static urlToFile(url: string, filename: string): Observable<File> {
        return defer(async () => {
            const res = await fetch(url);
            const blob = await res.blob();

            const mimeType = Files.getMimeType(url) || blob.type;
            const name = Files.addMimeType(filename, mimeType);

            return new File([blob], name, { type: mimeType });
        });
    }

    /**
     *
     * @param url : string - The URL of the image. Could be a data URI or a URL
     * @returns : Promise<{ width: number; height: number }> - The dimensions of the image
     */
    static getImageDimensions(url: string): Promise<AspectRatio<number>> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.src = url;

            img.onload = () => {
                resolve({
                    width: img.width,
                    height: img.height,
                } as AspectRatio<number>);
            };

            img.onerror = () => {
                reject(`Error loading image at ${url}`);
            };
        });
    }

    static getVideoDimensions(url: string): Promise<AspectRatio<number>> {
        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.src = url;

            video.onloadedmetadata = () => {
                resolve({
                    width: video.videoWidth,
                    height: video.videoHeight,
                } as AspectRatio<number>);
            };

            video.onerror = () => {
                reject(`Error loading video at ${url}`);
            };
        });
    }

    /**
     * Open a blob as a URL
     */
    static openBlobAsURL(blob: Blob, name: string): void {
        const url = window.URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.setAttribute('download', name);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        window.URL.revokeObjectURL(url);
    }

    /**
     * convert html url to zip
     * @param url type string | null, example: https://www.example.com/art/index.html
     * @returns type string, example: https://www.example.com/art.zip
     */
    static htmlToZip(url?: string | null): string {
        if (!url) return '';

        const last = url.lastIndexOf('/');

        if (this.getExtension(url) !== '.html') return url;

        return url.substring(0, last) + '.zip';
    }

    /**
     * convert html url to image
     * @param url type string | null, example: https://www.example.com/art/index.html
     * @returns type string, example: https://www.example.com/art.jpg
     */
    static htmltoImage(url?: string | null): string {
        if (!url) return '';

        const last = url.lastIndexOf('/');

        if (this.getExtension(url) !== '.html') return url;

        return url.substring(0, last) + '.jpg';
    }

    /**
     * Compute the video duration if it is a video, if it is not a video it returns 600 seconds
     * @param path : string - Can be either a URL or a data URI representing the video file
     * @param filename : string - The name of the file. Its used to determine the file type
     * @returns - Observable<number> - The duration of the video in seconds
     */
    static getVideoDuration(path: string, filename?: string): Observable<number> {
        const isVideo = this.getType(filename ?? path) === FileTypes.video;

        if (!isVideo || !path) {
            return new Observable<number>((observer) => {
                observer.next(STANDARD_ART_DURATION);
                observer.complete();
            });
        }

        return new Observable<number>((observer) => {
            const video = document.createElement('video');
            video.src = startsWith(path, 'data:') ? path : BaseUrl.format(path);
            const loadedMetadata$ = fromEvent(video, 'loadedmetadata').pipe(first());
            const error$ = fromEvent(video, 'error').pipe(first());

            loadedMetadata$.subscribe(() => {
                const duration = Math.round(video.duration);
                video.remove();
                observer.next(duration);
                observer.complete();
            });

            error$.subscribe(() => {
                video.remove();
            });
        });
    }
}

export enum mimeTypeData {
    // images
    'jpg' = 'image/jpg',
    'jpeg' = 'image/jpeg',
    'png' = 'image/png',
    'gif' = 'image/gif',
    'webp' = 'image/webp',
    'icon' = 'image/x-icon',
    // videos
    'mp4' = 'video/mp4',
    'avi' = 'video/x-msvideo',
    'mpeg' = 'video/mpeg',
    'webm' = 'video/webm',
    'mov' = 'video/quicktime',
    'wmv' = 'video/x-ms-wmv',
    // audios
    'mp3' = 'audio/mpeg',
    'wav' = 'audio/wav',
    'ogg' = 'audio/ogg',
    'aac' = 'audio/aac',
    'flac' = 'audio/flac',
    // excels
    'xls' = 'application/vnd.ms-excel',
    'xlsx' = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'xlsm' = 'application/vnd.ms-excel.sheet.macroEnabled.12',
    // ppts
    'ppt' = 'application/vnd.ms-powerpoint',
    'pptx' = 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    // words
    'doc' = 'application/msword',
    'docx' = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    // pdfs
    'pdf' = 'application/pdf',
    // zips
    'zip' = 'application/zip',
    // html
    'html' = 'text/html',
}

export type FileFormat = keyof typeof mimeTypeData;

export const typeImage = ['image/jpg', 'image/jpeg', 'image/png', 'image/x-png', 'image/gif', 'image/webp'];
export const typeVideo = [
    'video/mp4',
    'video/x-msvideo',
    'video/mpeg',
    'video/webm',
    'video/quicktime',
    'video/x-ms-wmv',
];
export const typeExcel = [
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel.sheet.macroEnabled.12', // .xlsm
];
export const typePpt = [
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];
export const typeWord = [
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
export const typePdf = ['application/pdf', 'application/x-pdf'];
export const typeZip = ['application/zip', 'application/zip-compressed', 'application/x-zip-compressed'];
export const typeHtml = ['text/html'];
export const typeAudio: string[] = [
    'audio/mpeg', // MP3
    'audio/wav', // WAV
    'audio/ogg', // OGG
    'audio/aac', // AAC
    'audio/x-midi', // MIDI
    'audio/flac', // FLAC
    'audio/mp4', // MP4 (audio)
    'audio/webm', // WebM
    'audio/x-ms-wma', // WMA
    'audio/x-aiff', // AIFF
    'audio/x-mpegurl', // M3U
    'audio/x-flac', // FLAC (alternativo)
];

export const allTypes = [
    ...typeImage,
    ...typeVideo,
    ...typeExcel,
    ...typePpt,
    ...typeWord,
    ...typePdf,
    ...typeZip,
    ...typeHtml,
    ...typeAudio,
];

export class FileData {
    type?: keyof typeof FileTypes | null;
    image_url?: string;
    gif_url?: string;
    video_url?: string;
    safe_url?: SafeResourceUrl;
}

export enum MediaMaxLength {
    'video' = '50 MB',
    'html' = '50 MB',
    'image' = '4 MB',
}

export const fileColor = {
    [FileTypes.image]: 'bg-purple-600',
    [FileTypes.video]: 'bg-gray-600',
    [FileTypes.xlsx]: 'bg-green-600',
    [FileTypes.pptx]: 'bg-orange-600',
    [FileTypes.docx]: 'bg-blue-600',
    [FileTypes.pdf]: 'bg-red-600',
    [FileTypes.zip]: 'bg-amber-500',
    [FileTypes.html]: 'bg-blue-400',
    [FileTypes.sequence]: 'bg-green-600',
    [FileTypes.carousel]: 'bg-blue-600',
    [FileTypes.audio]: 'bg-slate-600',
};

export const fileIconColor = {
    [FileTypes.image]: 'text-purple-600 dark:text-purple-100',
    [FileTypes.video]: 'text-gray-600 dark:text-gray-100',
    [FileTypes.xlsx]: 'text-green-600 dark:text-green-100',
    [FileTypes.pptx]: 'text-orange-600 dark:text-orange-100',
    [FileTypes.docx]: 'text-blue-600 dark:text-blue-100',
    [FileTypes.pdf]: 'text-red-600 dark:text-red-100',
    [FileTypes.zip]: 'text-amber-600 dark:text-amber-100',
    [FileTypes.html]: 'text-blue-600 dark:text-blue-100',
    [FileTypes.sequence]: 'text-green-600 dark:text-green-100',
    [FileTypes.carousel]: 'text-blue-600 dark:text-blue-100',
    [FileTypes.audio]: 'text-slate-600 dark:text-slate-100',
};

export const fileColorTag = {
    [FileTypes.image]: 'bg-purple-50 text-purple-600 dark:bg-purple-600 dark:text-purple-100',
    [FileTypes.video]: 'bg-gray-100 text-gray-600 dark:bg-gray-600 dark:text-gray-100',
    [FileTypes.xlsx]: 'bg-green-50 text-green-600 dark:bg-green-600 dark:text-green-100',
    [FileTypes.pptx]: 'bg-orange-50 text-orange-600 dark:bg-orange-600 dark:text-orange-100',
    [FileTypes.docx]: 'bg-blue-50 text-blue-600 dark:bg-blue-600 dark:text-blue-100',
    [FileTypes.pdf]: 'bg-red-50 text-red-600 dark:bg-red-600 dark:text-red-100',
    [FileTypes.zip]: 'bg-amber-50 text-amber-600 dark:bg-amber-600 dark:text-amber-100',
    [FileTypes.html]: 'bg-blue-50 text-blue-600 dark:bg-blue-600 dark:text-blue-100',
    [FileTypes.sequence]: 'bg-green-50 text-green-600 dark:bg-green-600 dark:text-green-100',
    [FileTypes.carousel]: 'bg-blue-50 text-blue-600 dark:bg-blue-600 dark:text-blue-100',
    [FileTypes.audio]: 'bg-slate-50 text-slate-600 dark:bg-slate-600 dark:text-slate-100',
};

export const fileIcon = {
    [FileTypes.image]: 'mat_outline:image',
    [FileTypes.video]: 'mat_outline:videocam',
    [FileTypes.xlsx]: 'heroicons_outline:document-chart-bar',
    [FileTypes.pptx]: 'heroicons_outline:presentation-chart-bar',
    [FileTypes.docx]: 'heroicons_outline:document-text',
    [FileTypes.pdf]: 'heroicons_outline:document',
    [FileTypes.zip]: 'mat_outline:file_present',
    [FileTypes.html]: 'mat_outline:code',
    [FileTypes.audio]: 'mat_outline:audiotrack',
    [FileTypes.sequence]: 'mat_outline:view_carousel',
    [FileTypes.carousel]: 'mat_outline:view_carousel',
};
