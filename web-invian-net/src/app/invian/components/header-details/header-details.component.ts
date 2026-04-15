/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgTemplateOutlet } from '@angular/common';
import { Component, ContentChild, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { fuseAnimations } from '@fuse/animations';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'invian-header-details',
    templateUrl: './header-details.component.html',
    animations: [fuseAnimations],
    imports: [NgTemplateOutlet, LowerCasePipe, RouterModule, MatButtonModule, MatIconModule, TranslateModule],
})
export class InvianHeaderDetailsComponent implements OnChanges {
    /**
     * The return link
     */
    @Input() returnLink: string[] = ['home'];

    /**
     * The label of the return link
     */
    @Input() returnLabel = '';

    /**
     * The navigation fragment
     */
    @Input() fragment?: string;

    /**
     * Indicates if the header is in creating mode
     * If true, the header will show a add label at the left of the title
     * @default false
     */
    @Input() isCreating?: boolean = false;

    /**
     * The title of the header
     */
    @Input() title = '';

    /**
     * Indicates if the title should be updated when the title input changes.
     * If undefined, the title will be updated when the title input changes.
     */
    @Input() reload?: boolean;

    @ContentChild('chipStatus') chipStatusTemplate?: any;
    @ContentChild('subHeader') subHeaderTemplate?: any;

    /**
     * This property is used to store the current tittle
     */
    public staticTitle = '';

    /**
     * If reload is undefined, the title will be updated when the title input changes.
     */
    private autoReload = true;

    ngOnChanges(changes: SimpleChanges) {
        this.autoReload = this.reload === undefined;

        if (changes['title']?.currentValue) {
            if (this.autoReload) {
                this.staticTitle = changes['title'].currentValue;
            } else if (this.staticTitle.length === 0) {
                this.staticTitle = this.title;
            }
        }

        if (changes['reload'] && !changes['reload'].firstChange && this.staticTitle.length > 0) {
            this.staticTitle = this.title;
        }
    }
}
