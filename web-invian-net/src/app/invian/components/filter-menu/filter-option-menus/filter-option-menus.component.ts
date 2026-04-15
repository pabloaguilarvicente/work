import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import {
    FilterColumns,
    FilterOptions,
    MenuType,
} from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { InvianFormSelectListFieldComponent } from '@invian/components/form-select-list-field/form-select-list-field.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, filter, isArray, isBoolean, isNil } from 'lodash-es';

@Component({
    selector: 'invian-filter-option-menus',
    templateUrl: './filter-option-menus.component.html',
    imports: [
        NgClass,
        MatIconModule,
        MatButtonModule,
        MatMenuModule,
        MatBadgeModule,
        FormsModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianFormSelectListFieldComponent,
        InvianCallbackPipe,
    ],
})
export class InvianFilterOptionMenusComponent implements OnChanges {
    @ViewChild('fastMenuTrigger') fastMenuTrigger!: MatMenuTrigger;
    @ViewChild('advancedMenuTrigger') advancedMenuTrigger!: MatMenuTrigger;

    public menuType: typeof MenuType = MenuType;
    public fastFilters: FilterColumns[] = [];
    public advancedFilters: FilterColumns[] = [];
    public currentValues: FilterOptions = {};

    readonly label = input<string>('filter.label');
    readonly hideLabelIcon = input<boolean>(false);
    @Input() formGroup: FormGroup = new FormGroup({});
    @Input() columns: FilterColumns[] = [];
    @Input() lazy = false;
    readonly restoreParams = input<boolean>(false);
    readonly restoreKey = input<string>('advancedFilter');
    readonly saveCompleteFormValues = input<boolean>(true);

    @Output() selectionChange = new EventEmitter<FilterOptions>();

    /**
     * Constructor
     */
    constructor(private invianFiltersService: InvianFiltersService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (Object.keys(this.formGroup.controls).length === 0) {
            this.createFormControls();
        } else {
            this.setCurrentValues();
        }

        if ('columns' in changes) {
            this.setColumns();
        }

        if ('restoreParams' in changes) {
            this.getRestoreParams();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private createFormControls(): void {
        this.columns.forEach((column) => {
            this.formGroup.addControl(column.filter, new FormControl());
        });

        this.setCurrentValues();
    }

    private setCurrentValues(): void {
        if (this.saveCompleteFormValues()) {
            this.currentValues = cloneDeep(this.formGroup.value);
        } else {
            const values: FilterOptions = {};

            this.columns.forEach((column) => {
                values[column.filter] = this.formGroup.controls[column.filter].value;
            });

            this.currentValues = cloneDeep(values);
        }
    }

    private setColumns(): void {
        this.fastFilters = filter(this.columns, { type: MenuType.fast });
        this.advancedFilters = filter(this.columns, { type: MenuType.advanced });
    }

    private getRestoreParams(): void {
        if (this.restoreParams()) {
            const savedFilter = this.invianFiltersService.get(this.restoreKey());
            if (savedFilter) {
                this.formGroup.patchValue(savedFilter);
                this.setCurrentValues();
            }
        }
    }

    private setRestoreParams(): void {
        if (this.restoreParams()) {
            this.invianFiltersService.set(this.restoreKey(), cloneDeep(this.currentValues));
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public changeSelection(type: keyof typeof MenuType): void {
        switch (type) {
            case MenuType.fast:
                this.advancedMenuTrigger.closeMenu();
                this.fastMenuTrigger.openMenu();
                break;
            case MenuType.advanced:
                this.fastMenuTrigger.closeMenu();
                this.advancedMenuTrigger.openMenu();
                break;
        }
    }

    public getCountValues(columns: FilterColumns[], data: FilterOptions): number | null {
        let count = 0;

        for (const [key, value] of Object.entries(data)) {
            const column = columns.find((column) => column.filter === key);

            // Skip if selectedCounted exits and is false
            if (isBoolean(column?.selectedCounted) && !column?.selectedCounted) continue;

            if (column && !isNil(value) && (isArray(value) ? value.length > 0 : true)) count++;
        }

        return count > 0 ? count : null;
    }

    public cancel(type: keyof typeof MenuType): void {
        for (const [key, value] of Object.entries(this.currentValues)) {
            this.formGroup.controls[key].setValue(value);
        }

        this.formGroup.markAsPristine();

        switch (type) {
            case MenuType.fast:
                this.fastMenuTrigger.closeMenu();
                break;
            case MenuType.advanced:
                this.advancedMenuTrigger.closeMenu();
                break;
        }
    }

    public accept(type: keyof typeof MenuType): void {
        this.setCurrentValues();

        this.setRestoreParams();

        this.selectionChange.emit(cloneDeep(this.currentValues));

        this.formGroup.markAsPristine();

        switch (type) {
            case MenuType.fast:
                this.fastMenuTrigger.closeMenu();
                break;
            case MenuType.advanced:
                this.advancedMenuTrigger.closeMenu();
                break;
        }
    }

    public closed(type: keyof typeof MenuType): void {
        if (!this.formGroup.pristine) {
            this.cancel(type);
        }
    }
}
