import { DecimalPipe, NgClass } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianCurrenciesPipe } from '@invian/pipes/currencies/currencies.pipe';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { OpportunityDiscounts } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.model';
import { OpportunitiesFacesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, isNil, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'opportunities-discounts',
    templateUrl: './discounts.component.html',
    imports: [
        NgClass,
        DecimalPipe,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianTableComponent,
        InvianCallbackPipe,
        InvianCurrenciesPipe,
    ],
})
export class DiscountsComponent implements OnDestroy {
    private onDestroy = new Subject<void>();

    public opportunity: Opportunity | null = null;
    public opportunityDiscounts: OpportunityDiscounts | null = null;
    public percentageChange = 0;

    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'measure.name', label: 'measure.label' },
            cell: 'measure.name',
            type: 'template',
            sortable: true,
            hide: { label: 'measure.label', visible: true },
        },
        {
            header: { key: 'unit.address', label: 'address.label' },
            cell: 'unit.address',
            type: 'text',
            sortable: true,
            hide: { label: 'address.label', visible: true },
        },
        {
            header: { key: 'list_price', label: 'list_price.label' },
            cell: 'list_price',
            type: 'template',
            sortable: true,
            hide: { label: 'list_price.label', visible: true },
        },
        {
            header: { key: 'discount', label: 'discount_increment.label' },
            cell: 'discount',
            type: 'template',
            sortable: false,
            hide: { label: 'discount_increment.label', visible: true },
        },
        {
            header: { key: 'price', label: 'negotiated_price.label' },
            cell: 'price',
            type: 'template',
            sortable: false,
            hide: { label: 'negotiated_price.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'nucleooh/v2/opportunities/faces',
        params: {
            fields: [],
            contains: { fields: ['unit.name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private opportunitiesService: OpportunitiesService,
        private opportunitiesFacesService: OpportunitiesFacesService
    ) {
        this.getOpportunity();
        this.getOpportunityDiscounts();
        this.getCreateFaces();
        this.getDeleteFaces();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getOpportunity(): void {
        this.opportunitiesService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            if (opportunity) {
                this.opportunity = opportunity;

                this.serviceParams = cloneDeep(set(this.serviceParams, 'params.opportunities', this.opportunity.id));

                this.percentageChange = this.calculatePercentageChange(
                    this.opportunity.amount || 0,
                    this.opportunity.total.price || 0
                );
            }
        });
    }

    private getOpportunityDiscounts(): void {
        this.opportunitiesService.opportunityDiscounts.pipe(takeUntil(this.onDestroy)).subscribe((data) => {
            this.opportunityDiscounts = data;
        });
    }

    private getCreateFaces(): void {
        this.opportunitiesFacesService.onCreate.pipe(takeUntil(this.onDestroy)).subscribe((data) => {
            if (data && data.length > 0) {
                this.serviceParams = cloneDeep(this.serviceParams);
            }
        });
    }

    private getDeleteFaces(): void {
        this.opportunitiesFacesService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe((data) => {
            if (data && data.length > 0) {
                this.serviceParams = cloneDeep(this.serviceParams);
            }
        });
    }

    private calculatePercentageChange(value: number | null, baseValue: number | null): number {
        if (isNil(value) || isNil(baseValue) || baseValue === 0) return 0;
        return Numbers.toFixed(((value - baseValue) / baseValue) * 100, 4);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public applyPercentageChange(amount: number, percentage: number): number {
        return Numbers.toFixed(amount * (1 + percentage / 100), 2);
    }

    public toAbsolute(value: number | null): number | null {
        if (isNil(value)) return null;
        return Math.abs(value);
    }
}
