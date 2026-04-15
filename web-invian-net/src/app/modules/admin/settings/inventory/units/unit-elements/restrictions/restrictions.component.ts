import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Restriction } from '@modules/admin/settings/inventory/restrictions/restrictions.model';
import { RestrictionsService } from '@modules/admin/settings/inventory/restrictions/restrictions.service';
import { UnitRestriction } from '@modules/admin/settings/inventory/units/unit-elements/restrictions/restrictions.model';
import { UnitRestrictionsService } from '@modules/admin/settings/inventory/units/unit-elements/restrictions/restrictions.service';
import { FullFilled } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'unit-restrictions',
    templateUrl: './restrictions.component.html',
    imports: [NgClass, MatButtonModule, MatIconModule, MatTooltipModule, TranslateModule, InvianTableComponent],
})
export class RestrictionsComponent implements OnChanges {
    public sort: Sort = { active: 'name', direction: SortDirection.DESC };
    public sortAssigned: Sort = { active: 'restriction.name', direction: SortDirection.DESC };
    public restrictionsLoading = new Map<number, boolean>();

    public columns: Columns[] = [
        {
            header: { key: 'allowed', label: 'type.label' },
            cell: 'allowed',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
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
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public columnsAssigned: Columns[] = [
        {
            header: { key: 'restriction.allowed', label: 'type.label' },
            cell: 'allowed',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'restriction.name', label: 'name.label' },
            cell: 'restriction.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'restriction.description', label: 'description.label' },
            cell: 'restriction.description',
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

    public dataSource: Restriction[] = [];
    public dataSourceAssigned: UnitRestriction[] = [];
    public loading = true;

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
        private unitsRestrictionsService: UnitRestrictionsService,
        private restrictionsService: RestrictionsService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['unitId']?.currentValue) {
            this.getUnitRestrictions();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getUnitRestrictions(unassignId?: number): void {
        const params = {
            units: this.unitId,
            paginate: false,
        };

        this.unitsRestrictionsService.getUnitRestrictions(params).subscribe({
            next: (response) => {
                this.dataSourceAssigned = response.data;
                this.loadData.emit(response.data.length);
                this.getRestrictions(unassignId);
            },
        });
    }

    private getRestrictions(unassignId?: number): void {
        const params = {
            paginate: false,
        };
        this.restrictionsService.getAll(params).subscribe({
            next: (response) => {
                this.setRestrictions(response.data);
                if (unassignId) {
                    this.restrictionsLoading.set(unassignId, false);
                }
            },
        });
    }

    private setRestrictions(data: Restriction[]): void {
        this.dataSource = data.filter((restriction) => {
            return !this.dataSourceAssigned.some((assigned) => assigned.restriction.id === restriction.id);
        });
        this.loading = false;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Assign a restriction to a unit
     * @param restriction : any - restriction to assign
     */
    public assign(restriction: Restriction): void {
        this.restrictionsLoading.set(restriction.id, true);

        const params = {
            units_id: this.unitId,
            restrictions_id: restriction.id,
        };
        this.unitsRestrictionsService.addUnitRestriction(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getUnitRestrictions(restriction.id);
            },
            error: () => {
                this.restrictionsLoading.set(restriction.id, false);
            },
        });
    }

    /**
     * Delete a restriction from a unit
     * @param id : number - restriction id to delete
     */
    public delete(id: number): void {
        this.unitsRestrictionsService.deleteUnitRestriction(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getUnitRestrictions();
            },
            error: () => {
                this.getUnitRestrictions();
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
