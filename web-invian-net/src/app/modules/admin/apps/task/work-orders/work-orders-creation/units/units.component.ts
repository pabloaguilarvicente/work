import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { WOCreationAssignedCampaignsComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/units/campaigns/assigned-campaigns/assigned-campaigns.component';
import { WOCreationUnassignedCampaignsComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/units/campaigns/unassigned-campaigns/unassigned-campaigns.component';
import { WOCreationAssignedRoutesComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/units/routes/assigned-routes/assigned-routes.component';
import { WOCreationUnassignedRoutesComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/units/routes/unassigned-routes/unassigned-routes.component';
import { WOCreationAssignedUnitsComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/units/units/assigned-units/assigned-units.component';
import { WOCreationUnassignedUnitsComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/units/units/unassigned-units/unassigned-units.component';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'work-orders-units',
    templateUrl: './units.component.html',
    imports: [
        MatSelectModule,
        MatFormFieldModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        WOCreationUnassignedUnitsComponent,
        WOCreationAssignedUnitsComponent,
        WOCreationUnassignedRoutesComponent,
        WOCreationAssignedRoutesComponent,
        WOCreationUnassignedCampaignsComponent,
        WOCreationAssignedCampaignsComponent,
    ],
})
export class WOCreationUnitsComponent {
    public formGroup!: FormGroup;
    public views = [
        { key: 'licences', label: 'licences.label' },
        { key: 'routes', label: 'routes.label' },
        // TODO: Hidden until further notice
        // { key: 'campaigns', label: 'campaigns.label' },
    ];

    public unitTypesFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'units/types',
            params: {
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    public citiesTypesFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'l10n/cities',
            params: {
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    /**
     *constructor
     */
    constructor(private workOrdersNewService: WorkOrdersCreationService) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            view: new FormControl<string>('licences'),
            unit_type: new FormControl<number | null>(null),
            city: new FormControl<number | null>(null),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onViewChange(): void {
        this.workOrdersNewService.setViewLicences(this.formGroup.controls['view'].value);
    }
}
