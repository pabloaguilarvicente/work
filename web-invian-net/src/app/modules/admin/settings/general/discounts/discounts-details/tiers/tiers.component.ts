import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { DiscountTier } from '@modules/admin/settings/general/discounts/discounts-details/tiers/discount-tiers.model';
import { DiscountTiersService } from '@modules/admin/settings/general/discounts/discounts-details/tiers/discount-tiers.service';
import { TiersDialogComponent } from '@modules/admin/settings/general/discounts/discounts-details/tiers/tiers-dialog/tiers-dialog.component';
import { Discount } from '@modules/admin/settings/general/discounts/discounts.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, isNil, set } from 'lodash-es';

@Component({
    selector: 'discounts-tiers',
    templateUrl: './tiers.component.html',
    imports: [MatButtonModule, MatIconModule, MatMenuModule, TranslateModule, InvianTableComponent, InvianCallbackPipe],
})
export class DiscountsTiersComponent implements OnChanges {
    public sort: Sort = { active: 'position', direction: SortDirection.ASC };
    public itemsLoading = new Set<number>();
    public readonly currencyCode: string = Currencies.getCurrency();

    public columns: Columns[] = [
        {
            header: { key: 'position', label: 'N°' },
            cell: 'position',
            type: 'text',
            sortable: true,
            hide: { label: 'position.label', visible: true },
        },
        {
            header: { key: 'lower_limit', label: 'lower_limit.label' },
            cell: 'lower_limit',
            type: 'template',
            sortable: true,
            hide: { label: 'lower_limit.label', visible: true },
        },
        {
            header: { key: 'upper_limit', label: 'upper_limit.label' },
            cell: 'upper_limit',
            type: 'template',
            sortable: true,
            hide: { label: 'upper_limit.label', visible: true },
        },
        {
            header: { key: 'value', label: 'discount.label' },
            cell: 'value',
            type: 'template',
            sortable: true,
            hide: { label: 'discount.label', visible: true },
        },
        {
            header: { key: 'maximum_value', label: 'discount.maximum' },
            cell: 'maximum_value',
            type: 'template',
            sortable: true,
            hide: { label: 'discount.maximum', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: true,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'discounts/tiers',
        params: {
            fields: [],
            contains: { fields: ['name'] },
        },
    };

    @Input() currentData: Discount | null = null;
    @Output() resultsLength = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private discountTiersService: DiscountTiersService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['currentData']?.currentValue && this.currentData) {
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.discounts', this.currentData.id));
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public toAbsolute(value: number | null): number | null {
        if (isNil(value)) return null;
        return Math.abs(value);
    }

    public onAddTier(): void {
        if (!this.currentData) return;

        this.matDialog
            .open(TiersDialogComponent, {
                data: {
                    discountId: this.currentData.id,
                    tierCriterion: this.currentData.tier_criterion,
                },
                width: '600px',
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((result) => {
                if (result) {
                    this.serviceParams = cloneDeep(this.serviceParams);
                }
            });
    }

    public onEditRow(data: DiscountTier): void {
        if (!this.currentData) return;

        this.matDialog
            .open(TiersDialogComponent, {
                data: {
                    discountId: this.currentData.id,
                    tierCriterion: this.currentData.tier_criterion,
                    tier: data,
                },
                width: '600px',
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((result) => {
                if (result) {
                    this.serviceParams = cloneDeep(this.serviceParams);
                }
            });
    }

    public onDeleteRow(id: number): void {
        this.itemsLoading.add(id);

        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.discountTiersService.delete(id).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);
                            this.serviceParams = cloneDeep(this.serviceParams);
                            this.itemsLoading.delete(id);
                        },
                        error: () => {
                            this.serviceParams = cloneDeep(this.serviceParams);
                            this.itemsLoading.delete(id);
                        },
                    });
                } else {
                    this.itemsLoading.delete(id);
                }
            });
    }
}
