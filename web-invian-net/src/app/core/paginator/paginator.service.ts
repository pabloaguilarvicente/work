import { inject, Injectable } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { TranslateService } from '@ngx-translate/core';

@Injectable({
    providedIn: 'root',
})
export class PaginatorService extends MatPaginatorIntl {
    private translateService = inject(TranslateService);

    /**
     * Constructor
     */
    constructor() {
        super();

        this.getPaginatorIntl();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getPaginatorIntl(): void {
        this.translateService
            .stream([
                'pagination.items_per_page',
                'pagination.next_page',
                'pagination.previous_page',
                'pagination.first_page',
                'pagination.last_page',
            ])
            .subscribe((translation) => {
                this.itemsPerPageLabel = translation['pagination.items_per_page'];
                this.nextPageLabel = translation['pagination.next_page'];
                this.previousPageLabel = translation['pagination.previous_page'];
                this.firstPageLabel = translation['pagination.first_page'];
                this.lastPageLabel = translation['pagination.last_page'];
                this.changes.next();
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public override getRangeLabel = (page: number, pageSize: number, length: number): string => {
        if (length === 0 || pageSize === 0) {
            return `0 / ${length}`;
        }
        length = Math.max(length, 0);
        const startIndex = page * pageSize;
        const endIndex = startIndex < length ? Math.min(startIndex + pageSize, length) : startIndex + pageSize;
        return `${startIndex + 1} - ${endIndex} / ${length}`;
    };
}
