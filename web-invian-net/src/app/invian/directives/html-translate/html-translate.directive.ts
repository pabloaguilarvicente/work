/* eslint-disable @typescript-eslint/no-explicit-any */
import { Directive, ElementRef, Input, OnChanges, SecurityContext, SimpleChanges } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';

/**
 * Directive to translate HTML content instead of usind the translate pipe
 *
 * @example
 * <div [invianHtmlTranslate]="'key'"></div>
 *
 * @example
 * <div [invianHtmlTranslate]="'key'" [translateParams]="{param: 'value'}"></div>
 *
 * @example
 * <div [invianHtmlTranslate]="'key'" [translateParams]="{param: 'value'}" [translateParamsEffects]="{param: 'bold'}"></div>
 *
 * @usageNotes
 * The content of the element will be replaced by the translation. So, the element should be empty.
 */
@Directive({
    selector: '[invianHtmlTranslate]',
    standalone: true,
})
export class InvianHtmlTranslateDirective implements OnChanges {
    /**
     * Key to translate. It will be used to get the translation from the translation file.
     * @see
     * i18n folder
     */
    @Input('invianHtmlTranslate') translateKey!: string;
    /**
     * Params to pass to the translation. It will be used to replace the params in the translation.
     * The params need to be described in the translation file.
     */
    @Input() translateParams: Record<string, any> | undefined;

    /**
     * Effects to apply to the translation params. It will be used to apply effects to the translation params.
     * The key is the param name and the value is the effect to apply.
     * The effects available are: bold, italic, underline.
     * bold: will make the param bold. Applies the <b> tag.
     * italic: will make the param italic. Applies the <i> tag.
     * underline: will make the param underline. Applies the <u> tag.
     */
    @Input() translateParamsEffects?: Record<string, 'bold' | 'italic' | 'underline'>;

    /**
     * Constructor
     */
    constructor(
        private el: ElementRef,
        private translateService: TranslateService,
        private sanitizer: DomSanitizer
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['translateKey']?.currentValue) {
            this.updateTranslation();
        }
    }

    /**
     * Update the translation of the element by calling the translate service
     */
    private updateTranslation() {
        this.translateService.get(this.translateKey, this.translateParams).subscribe((res) => {
            if (this.translateParamsEffects && this.translateParams) {
                for (const key in this.translateParamsEffects) {
                    switch (this.translateParamsEffects[key]) {
                        case 'bold':
                            res = res.replaceAll(this.translateParams[key], `<b>${this.translateParams[key]}</b>`);
                            break;
                        case 'italic':
                            res = res.replaceAll(this.translateParams[key], `<i>${this.translateParams[key]}</i>`);
                            break;
                        case 'underline':
                            res = res.replaceAll(this.translateParams[key], `<u>${this.translateParams[key]}</u>`);
                            break;
                    }
                }
            }
            this.el.nativeElement.innerHTML = this.sanitizer.sanitize(SecurityContext.HTML, res);
        });
    }
}
