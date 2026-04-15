import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AdvertisersGroupsService } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/advertisers/advertisers-groups.service';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-assigned-advertisers',
    templateUrl: './assigned-advertisers.component.html',
    imports: [TranslateModule, InvianSearchOptionComponent, InvianTableComponent],
})
export class AssignedAdvertisersComponent implements OnChanges, OnInit, OnDestroy {
    @Input() id?: number | null;

    @Output() resultsLength = new EventEmitter<number>();

    private onDestroy = new Subject<void>();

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
            header: { key: 'delete', label: '' },
            cell: 'id',
            type: 'delete_option',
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
            is_reference: true,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private advertisersGroupsService: AdvertisersGroupsService,
        private advertisersService: AdvertisersService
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
        this.advertisersGroupsService.update.assigned.pipe(takeUntil(this.onDestroy)).subscribe(() => {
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

    public onDeleteRow(id: number): void {
        this.advertisersService.deleteAdvertiser(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.advertisersGroupsService.update.unassigned.next();
                this.serviceParams = cloneDeep(this.serviceParams);
            },
            error: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
