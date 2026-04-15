import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { DialogFormComponent } from '@modules/admin/settings/inventory/tags/tags-details/tag-child/dialog-form/dialog-form.component';
import { Tag } from '@modules/admin/settings/inventory/tags/tags.models';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-tag-child',
    templateUrl: './tag-child.component.html',
    imports: [TranslateModule, MatButtonModule, InvianTableComponent],
})
export class TagChildComponent implements OnChanges {
    public resultsLength?: number;

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'tags',
        params: {
            fields: ['id', 'name', 'description', 'created_at'],
        },
    };

    @Output() loadTable = new EventEmitter<number>();

    @Input() tagId = 0;

    /**
     * constructor
     */
    constructor(
        private tagsService: TagsService,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['tagId']?.currentValue) {
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.parent_id', changes['tagId']?.currentValue));
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get tag data from table
     * @param data : Tag - data of tag
     */
    public getTag(data: Tag) {
        this.matDialog
            .open(DialogFormComponent, {
                disableClose: true,
                data: {
                    tagId: this.tagId,
                    tagChildId: data.id,
                },
            })
            .afterClosed()
            .subscribe((result: boolean) => {
                if (result) {
                    this.serviceParams = cloneDeep(this.serviceParams);
                }
            });
    }

    /**
     * Open dialog to add tag
     */
    public addTag(): void {
        this.matDialog
            .open(DialogFormComponent, {
                disableClose: true,
                data: {
                    tagId: this.tagId,
                    tagChildId: null,
                },
            })
            .afterClosed()
            .subscribe((result: boolean) => {
                if (result) {
                    this.serviceParams = cloneDeep(this.serviceParams);
                }
            });
    }

    /**
     * Sort value
     * @param value : Sort - value to sort
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Delete tag
     * @param id : number - id of tag to delete
     */
    public deleteTag(id: number): void {
        this.tagsService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
