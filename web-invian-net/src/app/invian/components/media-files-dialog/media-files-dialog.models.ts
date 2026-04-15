import { AspectRatio, FileDimension } from '@invian/components/media-files/media-files.models';

export function getSizeDialog(aspect_ratio: AspectRatio<number>): FileDimension<string> {
    const windowWidth = window.innerWidth < 900 ? window.innerWidth : 900;
    const windowHeight = window.innerHeight < 700 ? window.innerHeight : 700;

    const width = Math.floor((windowHeight * aspect_ratio.width) / aspect_ratio.height);
    const height = Math.floor((windowWidth * aspect_ratio.height) / aspect_ratio.width);

    const params = {
        width: width < windowWidth ? `${width}px` : `${windowWidth}px`,
        height: height < windowHeight ? `${height}px` : `${windowHeight}px`,
    };

    return params;
}
