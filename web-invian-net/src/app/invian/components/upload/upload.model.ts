import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Subject } from 'rxjs';

export interface ImageProperty {
    previewUrl: string;
    name: string;
    size: number | null;
    type: keyof typeof FileTypes | null;
    open: Subject<void>;
}
