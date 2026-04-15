import { AsyncPipe, NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InfoWindowData } from '@invian/components/google-map/google-map.model';
import { InvianUnitsMapComponent } from '@invian/components/google-map/invian-units-map/invian-units-map.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { MercadoohCampaign, StepTab } from '@modules/admin/apps/mercadooh/campaigns/mercadooh-campaigns';
import { MercadoohService } from '@modules/admin/apps/mercadooh/mercadooh.service';
import { MercadoohCampaignLicence } from '@modules/admin/apps/mercadooh/settings/licences/licences.model';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { set } from 'lodash-es';

@Component({
    selector: 'campaign-faces',
    templateUrl: './faces.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        MatPaginatorModule,
        MatIconModule,
        MatTooltipModule,
        MatButtonModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianUnitsMapComponent,
    ],
})
export class FacesComponent implements OnChanges {
    @Input() campaign?: MercadoohCampaign;
    @Output() fullfilled = new EventEmitter<StepTab<number>>();
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private facesLength = 0;
    private params: QueryParams = {
        sort: {
            id: SortDirection.DESC,
        },
        campaigns: this.campaign?.id,
        paginate: false,
        fields: ['id', 'amount', 'licence'],
    };

    public campaignFaces: MercadoohCampaignLicence[] = [];
    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'licence.unit.name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'face_type', label: 'face_type.label' },
            cell: 'licence.face.type.name',
            type: 'text',
            sortable: false,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'city', label: 'city.label' },
            cell: 'licence.unit.city.name',
            type: 'text',
            sortable: false,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'element_type', label: 'element_type.label' },
            cell: 'licence.face.type_element',
            type: 'translate',
            sortable: false,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'aspect_ratio', label: 'aspect_ratio.label' },
            cell: [{ value: 'licence.aspect_ratio.width', after: ' :' }, { value: 'licence.aspect_ratio.height' }],
            type: 'text',
            sortable: false,
            hide: { label: 'aspect_ratio.label', visible: true },
        },
    ];

    public filteredCampaignFaces: MercadoohCampaignLicence[] = [];
    public loading = false;

    public sort: Sort = { active: 'id', direction: SortDirection.DESC };
    public viewMode: 'map' | 'grid' | 'list' = 'list';

    public serviceParamsMap: ServiceParams = {
        route: 'mercadooh/campaigns/licences',
        params: {
            fields: ['id', 'licence', 'campaign.id', 'distance'],
            campaigns: this.campaign?.id,
        },
    };

    public infoWindowsSettings: InfoWindowData = {
        type: 'assigned',
        readonly: true,
    };

    public formatterToFace = (data: MercadoohCampaignLicence) => {
        return {
            type_face: data.licence.face.type,
            id: data.licence.face.id,
            unit: data.licence.unit,
            assignmentId: data.id,
        };
    };

    public skeletonItems = [...new Array(10).keys()];

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private mercadoohService: MercadoohService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['campaign'].currentValue) {
            this.params = set(this.params, 'campaigns', changes['campaign'].currentValue.id);
            this.serviceParamsMap = set(this.serviceParamsMap, 'params.campaigns', changes['campaign'].currentValue.id);
            this.getUnitsFaces();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private emitFullfilled(direction: 'next' | 'back' | 'stay'): void {
        this.fullfilled.emit({
            value: this.facesLength,
            index: 1,
            direction,
        });
    }

    private getUnitsFaces(params?: QueryParams): void {
        if (this.loading) return;
        this.loading = true;
        const queryParams: QueryParams = {
            sort: {
                id: SortDirection.DESC,
            },
            ...params,
            campaigns: this.campaign?.id,
            paginate: false,
        };

        this.mercadoohService.getCampaignLicences(queryParams).subscribe({
            next: (response) => {
                this.campaignFaces = response.data;
                this.facesLength = response.data.length;
                this.emitFullfilled('stay');
                this.onPageChange();

                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        this.matPaginator.firstPage();
        this.params = {
            ...this.params,
            contains: {
                fields: ['licence.unit.name'],
                text: value,
            },
        };
        this.getUnitsFaces(this.params);
    }

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Get faces of the page selected
     */
    public onPageChange(): void {
        this.filteredCampaignFaces = this.campaignFaces.slice(
            this.matPaginator.pageIndex * this.matPaginator.pageSize,
            this.matPaginator.pageIndex * this.matPaginator.pageSize + this.matPaginator.pageSize
        );
    }
}
