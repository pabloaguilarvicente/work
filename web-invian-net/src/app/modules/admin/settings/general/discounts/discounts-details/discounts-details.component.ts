import { Component, OnInit, ViewChild } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { DiscutionsBasicInformationComponent } from '@modules/admin/settings/general/discounts/discounts-details/basic-information/basic-information.component';
import { DiscountsTiersComponent } from '@modules/admin/settings/general/discounts/discounts-details/tiers/tiers.component';
import { Discount } from '@modules/admin/settings/general/discounts/discounts.model';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-discounts-details',
    templateUrl: './discounts-details.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        DiscutionsBasicInformationComponent,
        DiscountsTiersComponent,
    ],
})
export class DiscountsDetailsComponent implements IDeactivateComponent, OnInit {
    @ViewChild(DiscutionsBasicInformationComponent)
    private basicInformationComponent!: DiscutionsBasicInformationComponent;

    public editionMode = false;
    public currentData: Discount | null = null;
    public selectedTab = 0;
    public resultsLength = {
        tiers: 0,
    };

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService
    ) {}

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) {
                return;
            }

            this.editionMode = true;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.basicInformationComponent.formGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
