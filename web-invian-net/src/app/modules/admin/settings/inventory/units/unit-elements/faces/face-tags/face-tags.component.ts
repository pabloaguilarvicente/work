import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Tag } from '@modules/admin/settings/inventory/tags/tags.models';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { FaceTag } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.model';
import { FaceTagsService } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep } from 'lodash-es';

interface TagWithParent extends Tag {
    children: Tag[];
}

@Component({
    selector: 'app-face-tags',
    templateUrl: './face-tags.component.html',
    imports: [
        MatSelectModule,
        ReactiveFormsModule,
        MatTooltipModule,
        MatIconModule,
        MatButtonModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianFormSelectFieldComponent,
        InvianTableComponent,
    ],
})
export class FaceTagsComponent implements OnInit, OnChanges {
    public formGroup!: FormGroup;
    public tags: TagWithParent[] = [];
    public loading = true;
    public faceTagsLoading = true;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public dataSource: FaceTag[] = [];

    public columns: Columns[] = [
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

    public subtagsFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            disable: (row) => {
                return this.dataSource.some((faceTag) => faceTag.tag.id === row.id);
            },
            settings: {
                dataSourceSearchFields: ['name'],
            },
        },
    };

    @Input() faceId!: number;

    /**
     * Constructor
     */
    constructor(
        private tagsService: TagsService,
        private faceTagsService: FaceTagsService,
        private invianMessages: InvianMessagesService
    ) {
        this.formGroup = new FormGroup({
            parent: new FormControl<number | null>(null),
            child: new FormControl<number | null>(null),
        });
    }

    ngOnInit(): void {
        this.getTags();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('faceId' in changes) {
            this.getFaceTags();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getTags(): void {
        this.loading = true;
        const params = {
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.tagsService.getAll(params).subscribe({
            next: (response) => {
                this.setTags(response.data);
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private setTags(data: Tag[]): void {
        const children = data.filter((tag) => tag.parent_id);
        const parents = data.filter((tag) => !tag.parent_id);

        const tagsWithParent = parents.map((parent) => {
            return {
                ...parent,
                children: children.filter((child) => child.parent_id === parent.id),
            };
        });

        this.tags = tagsWithParent;
    }

    private getFaceTags(): void {
        this.faceTagsLoading = true;
        const params = {
            faces: this.faceId,
            sort: { id: SortDirection.DESC },
            paginate: false,
        };
        this.faceTagsService.getFaceTags(params).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.faceTagsLoading = false;
            },
            error: () => {
                this.faceTagsLoading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getChildren(tags: TagWithParent[], parentId: number | null): Tag[] {
        return tags.find((item) => item.id === parentId)?.children || [];
    }

    public addTag(): void {
        this.loading = true;
        const params = {
            units_faces_id: this.faceId,
            tags_id: this.formGroup.value.child,
        };

        this.faceTagsService.addFaceTag(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.dataSource.unshift(response.data);
                this.dataSource = cloneDeep(this.dataSource);
                this.loading = false;
                this.formGroup.reset();
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * Delete a restriction from a unit
     * @param id : number - restriction id to delete
     */
    public delete(id: number): void {
        this.faceTagsService.deleteFaceTag(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.dataSource = this.dataSource.filter((item) => item.id !== id);
            },
        });
    }

    /**
     * Handle the sort event
     * @param value : Sort - sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }
}
