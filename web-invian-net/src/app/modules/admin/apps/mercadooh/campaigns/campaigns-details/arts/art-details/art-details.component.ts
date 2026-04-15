/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { UnitRestrictionsService } from '@modules/admin/settings/inventory/units/unit-elements/restrictions/restrictions.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'campaign-art-details',
    templateUrl: './art-details.component.html',
    styleUrls: ['./art-details.component.scss'],
    imports: [TranslateModule],
})
export class ArtDetailsComponent {
    public filters: any;

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: any,
        private unitRestrictionsService: UnitRestrictionsService
    ) {
        this.filters = data;
        this.getRestrictions(this.filters);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getRestrictions(data: any): void {
        if (!data.campaign.licence.restrictions) {
            data.campaign.licence.loading = true;
            const params = {
                units: data.campaign.licence.unit.id,
            };

            this.unitRestrictionsService.getUnitRestrictions(params).subscribe({
                next: (response) => {
                    const restrictions = response.data?.map((item: any) => item.restriction.name);
                    data.campaign.licence.restrictions = restrictions;
                    data.campaign.licence.loading = false;
                },
            });
        }
    }
}
