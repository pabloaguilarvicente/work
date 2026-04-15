import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AdvertisersGroupsService } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/advertisers/advertisers-groups.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-unassigned-advertisers',
    templateUrl: './unassigned-advertisers.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class UnassignedAdvertisersComponent implements OnChanges, OnInit, OnDestroy {
    @Input() id?: number | null;

    private onDestroy = new Subject<void>();

    public itemsLoading = new Set<number>();

    public columns: Columns[] = [
        {
            header: { key: 'icon_url', label: 'icon.label' },
            cell: 'icon_url',
            type: 'image',
            sortable: true,
            hide: { label: 'icon.label', visible: true },
            settings: {
                hidden: (row) => {
                    return !row.icon_url;
                },
            },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'type.name', label: 'advertiser_type.label' },
            cell: 'type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser_type.label', visible: true },
        },
        {
            header: { key: 'priority', label: 'priority.label' },
            cell: 'priority',
            type: 'priority',
            sortable: true,
            hide: { label: 'priority.label', visible: true },
        },
        {
            header: { key: 'origin', label: 'origin.label' },
            cell: 'origin',
            type: 'text',
            sortable: true,
            hide: { label: 'origin.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'advertisers',
        params: {
            fields: [],
            contains: { fields: ['name'] },
            paginate: true,
            assigned: false,
            is_reference: false,
            type: 'advertiser',
        },
    };

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private advertisersGroupsService: AdvertisersGroupsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if ('id' in changes) {
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.agencies', this.id));
        }
    }

    ngOnInit(): void {
        this.advertisersGroupsService.update.unassigned.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public assign(id: number): void {
        if (!this.id) return;

        this.itemsLoading.add(id);

        const params = {
            agencies_id: this.id,
            advertisers_id: id,
        };

        this.advertisersGroupsService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.advertisersGroupsService.update.assigned.next();
                this.serviceParams = cloneDeep(this.serviceParams);
                this.itemsLoading.delete(id);
            },
            error: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
                this.itemsLoading.delete(id);
            },
        });
    }
}
