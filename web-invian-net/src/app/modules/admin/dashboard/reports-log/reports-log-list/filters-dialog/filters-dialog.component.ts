/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-filters-dialog',
    templateUrl: './filters-dialog.component.html',
    imports: [TranslateModule, InvianDatesPipe],
})
export class FiltersDialogComponent {
    public filters: any;

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: any) {
        this.filters = data;
    }

    public isSegmentsArray() {
        return this.filters?.segments instanceof Array;
    }
}
