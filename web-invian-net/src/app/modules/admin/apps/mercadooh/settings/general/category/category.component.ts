import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';

@Component({
    selector: 'app-category',
    templateUrl: './category.component.html',
    imports: [InvianFormSelectFieldComponent, ReactiveFormsModule],
})
export class CategoryComponent {
    @Input() categoryForm?: FormGroup;

    public categoryTypes: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: `clients/${this.profileService.profile.client?.id}/categories`,
            params: {
                fields: ['id', 'name'],
                sort: { name: SortDirection.ASC },
            },
        },
    };

    /**
     * constructor
     */
    constructor(private profileService: ProfileService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.categoryForm?.controls;
    }
}
