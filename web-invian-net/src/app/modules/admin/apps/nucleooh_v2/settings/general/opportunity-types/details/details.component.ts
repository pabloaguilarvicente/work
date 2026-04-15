/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnInit, signal } from '@angular/core';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { BasicInformationComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/basic-information/basic-information.component';
import { FlowRulesComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/flow-rules/flow-rules.component';
import { OpportunityTypesFlowsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.component';
import { OpportunityTypesFlow } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.model';
import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-opportunity-types-details',
    templateUrl: './details.component.html',
    imports: [
        MatTabsModule,
        MatTooltipModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        // Components
        BasicInformationComponent,
        OpportunityTypesFlowsComponent,
        FlowRulesComponent,
    ],
})
export class OpportunityTypesDetailsComponent implements IDeactivateComponent, OnInit {
    public currentData: OpportunityType | null = null;
    public hasChanges = false;
    public selectedTab = 0;
    public resultsLength = {
        flows: 0,
        unitTypes: 0,
    };
    public opportunityTypesFlow = signal<OpportunityTypesFlow[]>([]);
    public lazyLoaded = false;

    /**
     * Constructor
     */
    constructor(
        private activateRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.currentData = {
                    id: parseInt(params['id']),
                    name: '',
                } as OpportunityType;
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.hasChanges) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }

    public onSelectedTabChange(event: MatTabChangeEvent): void {
        if (event.index === 1) {
            this.lazyLoaded = true;
        }
    }

    public onCurrentDataChanges(event: any): void {
        if (!this.currentData && event) {
            this.selectedTab = 1;
            this.lazyLoaded = true;
        }
        this.currentData = event;
    }
}
