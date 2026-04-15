import { Component, OnInit, ViewChild } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { BasicInformationComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/details/basic-information/basic-information.component';
import { FormsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/details/forms/forms.component';
import { Flows } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-flows-details',
    templateUrl: './details.component.html',
    imports: [MatTabsModule, TranslateModule, InvianHeaderDetailsComponent, BasicInformationComponent, FormsComponent],
})
export class FlowsDetailsComponent implements OnInit, IDeactivateComponent {
    @ViewChild(BasicInformationComponent) private basicInformationComponent!: BasicInformationComponent;

    public editionMode = false;
    public currentData: Flows | null = null;
    public selectedTab = 0;
    public resultsLength = {
        forms: 0,
    };

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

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
