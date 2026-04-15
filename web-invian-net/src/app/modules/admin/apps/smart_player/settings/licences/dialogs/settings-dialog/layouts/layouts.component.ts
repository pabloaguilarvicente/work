import { NgClass, NgStyle } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Layout } from '@modules/admin/apps/smart_player/settings/layouts/layouts.model';
import { LicenceLayout } from '@modules/admin/apps/smart_player/settings/licences/dialogs/settings-dialog/layouts/layouts.model';
import { Dimension } from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-layouts',
    templateUrl: './layouts.component.html',
    imports: [
        NgStyle,
        NgClass,
        MatButtonModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class LayoutsComponent implements OnChanges {
    public haveLayout = false;
    public licenceLayout?: LicenceLayout;

    public layoutsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => `${row.art.name} (${this.translateService.instant('position.' + row.align)})`,
            captions: (row) => `${this.translateService.instant('size.label')}: ${row.size}px`,
        },
        serviceParams: {
            route: 'smart_player/layouts',
            params: {
                sort: { created_at: SortDirection.DESC },
                fields: [],
                contains: { fields: ['art.name'] },
            },
        },
        dataSource: [],
    };

    @Input() layoutFormGroup!: FormGroup;
    @Input() loading!: boolean;
    @Input() selectedLayout?: Layout;
    @Input() configurationDimension?: Dimension;
    @Output() selectedLayoutChange: EventEmitter<Layout> = new EventEmitter<Layout>();

    constructor(private translateService: TranslateService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ('selectedLayout' in changes) {
            this.setLayoutDataSource();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setLayoutDataSource(): void {
        if (!this.selectedLayout) return;

        this.haveLayout = true;
        this.layoutsSelectorConfig.dataSource = [this.selectedLayout];
        this.layoutFormGroup.get('layouts_id')?.addValidators(Validators.required);
        this.layoutFormGroup.get('layouts_id')?.updateValueAndValidity();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get playerDimensions(): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };
        const containerWidth = 100;
        const containerHeight = 100;

        if (!this.configurationDimension) return dimension;

        const sourceWidth = this.configurationDimension.width;
        const sourceHeight = this.configurationDimension.height;

        if (sourceWidth > sourceHeight) {
            dimension.width = containerWidth;
            dimension.height = (sourceHeight * containerHeight) / sourceWidth;
        } else if (sourceWidth < sourceHeight) {
            dimension.width = (sourceWidth * containerWidth) / sourceHeight;
            dimension.height = containerHeight;
        } else {
            dimension.width = containerWidth;
            dimension.height = containerHeight;
        }

        return dimension;
    }

    public get layoutDimensions(): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };

        if (!this.selectedLayout || !this.configurationDimension) return dimension;

        const containerWidth = this.playerDimensions.width;
        const containerHeight = this.playerDimensions.height;

        const sourceWidth = this.selectedLayout.size;
        const sourceHeight = this.selectedLayout.size;

        const referenceWidth = this.configurationDimension.width;
        const referenceHeight = this.configurationDimension.height;

        switch (this.selectedLayout.align) {
            case 'bottom':
            case 'top':
                dimension.width = containerWidth;
                dimension.height = (sourceHeight * containerHeight) / referenceHeight;
                break;
            case 'right':
            case 'left':
                dimension.width = (sourceWidth * containerWidth) / referenceWidth;
                dimension.height = containerHeight;

                break;
        }

        return dimension;
    }

    public get layoutIsInvalid(): boolean {
        let invalid = false;

        if (!this.selectedLayout || !this.configurationDimension) return invalid;

        switch (this.selectedLayout.align) {
            case 'bottom':
            case 'top':
                invalid = this.selectedLayout.size > this.configurationDimension.height;
                break;
            case 'right':
            case 'left':
                invalid = this.selectedLayout.size > this.configurationDimension.width;
                break;
        }

        return invalid;
    }

    public toggleAssignLayout(): void {
        this.haveLayout = !this.haveLayout;

        if (!this.haveLayout) {
            this.selectedLayout = undefined;
            this.layoutFormGroup.get('layouts_id')?.setValue(null);
            this.layoutFormGroup.get('layouts_id')?.markAsDirty();
            this.layoutFormGroup.get('layouts_id')?.clearValidators();
            this.layoutFormGroup.get('layouts_id')?.updateValueAndValidity();
        } else {
            this.layoutFormGroup.get('layouts_id')?.addValidators(Validators.required);
            this.layoutFormGroup.get('layouts_id')?.updateValueAndValidity();
        }
    }
}
