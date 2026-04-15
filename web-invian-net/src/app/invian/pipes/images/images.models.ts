/* eslint-disable @typescript-eslint/no-explicit-any */
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';

export enum ImageSizes {
    xs = 'xs',
    s = 's',
    m = 'm',
    l = 'l',
    xl = 'xl',
    white = 'white',
}

export interface ImageDimensions {
    original: string;
    xs: string;
    s: string;
    m: string;
    l: string;
    xl: string;
    white: string;
}

export class Images {
    /**
     *
     * @param url type string or null
     * @param format type ImageSizes
     * @returns type string
     */
    static format(url: string | null, format?: keyof typeof ImageSizes): string {
        if (!url) return '';

        if (format && format in ImageSizes) {
            return BaseUrl.format(this.resize(url, format));
        }

        return BaseUrl.format(url);
    }

    /**
     *
     * @param path type string or null
     * @returns type ImageDimensions or null
     */
    static dimensions(path: string | null): ImageDimensions | null {
        if (!path) return null;

        const params = {
            original: path,
            xs: path ? Images.resize(path, ImageSizes.xs) : path,
            s: path ? Images.resize(path, ImageSizes.s) : path,
            m: path ? Images.resize(path, ImageSizes.m) : path,
            l: path ? Images.resize(path, ImageSizes.l) : path,
            xl: path ? Images.resize(path, ImageSizes.xl) : path,
            white: path ? Images.resize(path, ImageSizes.white) : path,
        };

        return params;
    }

    /**
     * Resize the image url to a specific format
     * @param url  type string or null
     * @param format type ImageSizes
     * @returns type string
     */
    static resize(url: string | null | undefined, format?: keyof typeof ImageSizes): string {
        if (!url) return '';

        const first = url.lastIndexOf('_') | 0;
        const last = url.lastIndexOf('.') | 0;
        const size = url.substring(first, last);
        const sizes = Object.keys(ImageSizes).map((item: string) => `_${item}`);

        // remove if it has resizing
        if (sizes.includes(size)) {
            url = [url.substring(0, first), url.substring(last, url.length)].join('');
        }

        // return the url if they don't send format
        if (!format) return url;

        if (format in ImageSizes) {
            return [
                url.substring(0, last),
                `_${ImageSizes[format].toLocaleLowerCase()}`,
                url.substring(last, url.length),
            ].join('');
        } else {
            return url;
        }
    }

    /**
     *
     * @param image type HTMLImageElement
     * @returns type string
     */
    static imageToBase64Invert(image: HTMLImageElement): string {
        // Create canvas
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

        // Asignamos la misma altura y ancho de la imagen al canvas
        ctx.canvas.width = image.width;
        ctx.canvas.height = image.height;

        // Dibujamos la imagen en el canvas
        ctx.drawImage(image, 0, 0);

        // Pasamos la imagen a blanco y negro invertido
        const imageData = ctx.getImageData(0, 0, image.width, image.height);
        const numPixels = imageData.data;
        for (let i = 0; i < numPixels.length; i++) {
            const r = numPixels[i * 4];
            const g = numPixels[i * 4 + 1];
            const b = numPixels[i * 4 + 2];

            const avg = (r + g + b) / 3;

            numPixels[i * 4] = avg === 0 ? 0 : 255;
            numPixels[i * 4 + 1] = avg === 0 ? 0 : 255;
            numPixels[i * 4 + 2] = avg === 0 ? 0 : 255;
        }

        // Asignamos la imagen al Canvas
        ctx.putImageData(imageData, 0, 0, 0, 0, image.width, image.height);

        // Retornamos la imagen en Base64
        const dataURL = canvas.toDataURL('image/png');
        return dataURL;
    }

    /**
     *
     * @param dataUrl type string
     * @param filename type string
     * @returns type File
     */
    static dataURLtoFile(dataUrl: string, filename: string): File {
        const arr: any = dataUrl.split(',');
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);

        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }

        return new File([u8arr], filename, { type: mime });
    }
}
