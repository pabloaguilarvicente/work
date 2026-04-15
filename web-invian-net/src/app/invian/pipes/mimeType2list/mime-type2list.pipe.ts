import { Pipe, PipeTransform } from '@angular/core';
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { TranslateService } from '@ngx-translate/core';

@Pipe({
    name: 'mimeType2list',
    standalone: true,
})
export class InvianMimeType2listPipe implements PipeTransform {
    private readonly translationKey: Partial<Record<FileTypes, string>> = {
        [FileTypes.image]: 'image.label',
        [FileTypes.video]: 'video.label',
        [FileTypes.audio]: 'types_activities.audio',
    };

    private readonly formatter = new Intl.ListFormat(this.translateService.currentLang, {
        style: 'long',
        type: 'conjunction',
    });

    constructor(private translateService: TranslateService) {}
    /**
     * @param mimeType type string[] - array of mime types, like: ["application/pdf", "image/jpeg"]
     * @returns string
     */
    transform(mimeType?: string[]): string {
        if (!mimeType || mimeType.length === 0) return this.translateService.instant('files.all');

        const grouped = Files.groupByFileTypes(mimeType || []);

        const items: string[] = [];
        Object.entries(grouped).forEach(([key, value]) => {
            const translation = this.getTranslation(key as FileTypes);
            const mimeTypesList = this.formatter.format(this.transformMimeTypes(value));

            items.push(`${translation} (${mimeTypesList})`);
        });
        return this.formatter.format(items);
    }
    /**
     * Converts mime types to file extensions
     * @param mimeType : string[] - array of mime types
     * @returns : string[] - array of file extensions
     */
    private transformMimeTypes(mimeType: string[]): string[] {
        return Files.mimeTypesToExtensions(mimeType).map((ext) => `.${ext}`);
    }
    /**
     * Determines which key use to get the translation, or use the file type itself
     * @param key : FileTypes - Fil type, like : FileTypes.PDF, FileTypes.IMAGE, etc
     * @returns : string - Correct translation for the file
     */
    private getTranslation(key: FileTypes): string {
        if (key === FileTypes.xlsx) {
            return 'Excel';
        }

        if (key === FileTypes.pptx) {
            return 'Powerpoint';
        }

        if (key === FileTypes.docx) {
            return 'Word';
        }

        const translationKey = this.translationKey[key];
        const translation: string = translationKey ? this.translateService.instant(translationKey) : key.toUpperCase();
        return translation;
    }
}
