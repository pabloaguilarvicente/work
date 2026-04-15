import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Tag } from '@modules/admin/settings/inventory/tags/tags.models';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { UnitTag } from '@modules/admin/settings/inventory/units/unit-elements/tags/tags.model';
import { UnitTagsService } from '@modules/admin/settings/inventory/units/unit-elements/tags/tags.service';
import { FullFilled } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

interface TagWithParent {
    parent: Tag | null;
    child: Tag | null;
}

@Component({
    selector: 'unit-tags',
    templateUrl: './tags.component.html',
    standalone: true,
    imports: [
        MatButtonModule,
        MatChipsModule,
        MatTooltipModule,
        MatIconModule,
        ReactiveFormsModule,
        MatSelectModule,
        MatInputModule,
        TranslateModule,
        InvianTableComponent,
    ],
})
export class UnitTagsComponent implements OnChanges {
    public sort: Sort = { active: 'parent.name', direction: SortDirection.DESC };
    public sortAssigned: Sort = { active: 'tag.name', direction: SortDirection.DESC };
    public tagsLoading = new Map<number, boolean>();

    public columns: Columns[] = [
        {
            header: { key: 'parent.name', label: 'tag.label' },
            cell: 'parent.name',
            type: 'text',
            sortable: true,
            hide: { label: 'tag.label', visible: true },
        },
        {
            header: { key: 'child.name', label: 'subtag.label' },
            cell: 'child.name',
            type: 'text',
            sortable: true,
            hide: { label: 'subtag.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public columnsAssigned: Columns[] = [
        {
            header: { key: 'tag.name', label: 'name.label' },
            cell: 'tag.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'tag.description', label: 'description.label' },
            cell: 'tag.description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public dataSource: TagWithParent[] = [];
    public dataSourceAssigned: UnitTag[] = [];

    @Input() mode: 'create' | 'update' = 'create';
    @Input() unitId: number | null = null;

    @Output() goBack = new EventEmitter<boolean>();
    @Output() isFullfilled = new EventEmitter<FullFilled>();
    @Output() loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private tagsService: TagsService,
        private unitTagsService: UnitTagsService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['unitId']?.currentValue) {
            this.getUnitTags();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getUnitTags(unassignId?: number): void {
        const params = {
            units: this.unitId,
            paginate: false,
        };
        this.unitTagsService.getUnitTags(params).subscribe({
            next: (response) => {
                this.dataSourceAssigned = response.data;
                this.loadData.emit(response.data.length);
                this.getTags(unassignId);
            },
        });
    }

    private getTags(unassignId?: number): void {
        const params = {
            paginate: false,
        };
        this.tagsService.getAll(params).subscribe({
            next: (response) => {
                this.setTags(response.data);
                if (unassignId) {
                    this.tagsLoading.set(unassignId, false);
                }
            },
        });
    }

    private setTags(data: Tag[]): void {
        const children = data.filter((tag) => tag.parent_id);
        let parents = data.filter((tag) => !tag.parent_id);

        let tagsWithParent = children.map((child) => {
            return {
                parent: parents.find((parent) => parent.id === child.parent_id),
                child,
            } as TagWithParent;
        });

        parents = parents.filter((parent) => {
            return !children.some((child) => child.parent_id === parent.id);
        });

        tagsWithParent = tagsWithParent.concat(...parents.map((parent) => ({ parent, child: null })));

        tagsWithParent = tagsWithParent.filter((tag) => {
            return !this.dataSourceAssigned.some((assigned) => assigned.tag.id === tag.child?.id);
        });

        this.dataSource = tagsWithParent;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Assign a restriction to a unit
     * @param restriction : any - restriction to assign
     */
    public assign(data: TagWithParent): void {
        if (!data.child) return;

        this.tagsLoading.set(data.child.id, true);

        const params = {
            units_id: this.unitId,
            tags_id: data.child.id,
        };
        this.unitTagsService.addUnitTag(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getUnitTags(data.child!.id);
            },
            error: () => {
                this.tagsLoading.set(data.child!.id, false);
            },
        });
    }

    /**
     * Delete a restriction from a unit
     * @param id : number - restriction id to delete
     */
    public delete(id: number): void {
        this.unitTagsService.deleteUnitTag(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getUnitTags();
            },
            error: () => {
                this.getUnitTags();
            },
        });
    }

    /**
     * Handle the sort event
     * @param value : Sort - sort value
     */
    public getSort(value: Sort, type: 'unassigned' | 'assigned'): void {
        if (type === 'unassigned') {
            this.sort = value;
        } else {
            this.sortAssigned = value;
        }
    }

    /**
     * Handle the cancel or go back event
     */
    public onCancelOrGoBack(): void {
        this.goBack.emit(this.mode === 'create');
    }

    /**
     * Handle the save or go forward event
     */
    public onSaveOrGoForward(): void {
        if (this.mode === 'update') {
            this.router.navigate(['/settings/inventory/units']);
            return;
        }
        this.isFullfilled.emit({ finish: true });
    }
}
