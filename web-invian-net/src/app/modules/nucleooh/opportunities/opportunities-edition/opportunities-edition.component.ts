import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { ArtsComponent } from '@modules/nucleooh/opportunities/opportunities-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/nucleooh/opportunities/opportunities-elements/basic-information/basic-information.component';
import { DistributionComponent } from '@modules/nucleooh/opportunities/opportunities-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/nucleooh/opportunities/opportunities-elements/faces/faces.component';
import { ReportsComponent } from '@modules/nucleooh/opportunities/opportunities-elements/reports/reports.component';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { ProfileService } from '@shared/services/profile.service';
import { startOfDay } from 'date-fns';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-edition',
    templateUrl: './opportunities-edition.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianNumbersPipe,
        FuseAlertComponent,
        BasicInformationComponent,
        ArtsComponent,
        FacesComponent,
        DistributionComponent,
        ReportsComponent,
    ],
})
export class OpportunitiesEditionComponent implements OnDestroy, OnInit, IDeactivateComponent {
    private onDestroy = new Subject<void>();

    protected opportunity?: Opportunity;
    protected opportunitySettings!: OpportunitySettings;

    @ViewChild('basicInformation', { static: false }) public basicInformation?: BasicInformationComponent;
    @ViewChild('distribution', { static: false }) public distribution?: DistributionComponent;
    public lazyLoaded: Record<string, boolean> = {
        faces: false,
        arts: false,
        distribution: false,
        reports: false,
    };
    public loading = false;
    public today = startOfDay(new Date());

    constructor(
        public profileService: ProfileService,
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private opportunityService: OpportunitiesService,
        private invianConfirmation: InvianConfirmationService
    ) {}

    /**
     * Alert User about Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.basicInformation?.formGroup?.dirty || this.distribution?.hasChanges()) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }

    public ngOnDestroy(): void {
        this.opportunityService.cleanData();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    public ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) {
                return;
            }
            const id = parseInt(params['id']);
            this.opportunityService.setSettingsByKey('mode', 'update');
            this.getOpportunity(id);
        });

        this.opportunityService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;
        });

        this.opportunityService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            if (!opportunity) {
                this.loading = false;
                return;
            }
            this.opportunity = opportunity;
            this.computeSettings(opportunity);
            this.loading = false;
        });
    }

    // public onTabChange(event: MatTabChangeEvent): void {
    //     switch (event.index) {
    //         case 1:
    //             this.opportunityService.tab = 'basicInfo';
    //             break;
    //         case 2:
    //             this.opportunityService.tab = 'arts';
    //             this.lazyLoaded['arts'] = true;
    //             break;
    //         case 3:
    //             this.opportunityService.tab = 'faces';
    //             this.lazyLoaded['faces'] = true;
    //             break;
    //         case 4:
    //             this.opportunityService.tab = 'distribution';
    //             this.lazyLoaded['distribution'] = true;
    //             break;
    //         case 5:
    //             this.opportunityService.tab = 'reports';
    //             this.lazyLoaded['reports'] = true;
    //             break;
    //     }
    // }

    public onTabChange(event: MatTabChangeEvent): void {
        switch (event.index) {
            case 0: // Cambiado de 1 a 0 (basicInfo ahora es el primer tab)
                this.opportunityService.tab = 'basicInfo';
                break;
            case 1: // Cambiado de 2 a 1 (arts ahora es el segundo tab)
                this.opportunityService.tab = 'arts';
                this.lazyLoaded['arts'] = true;
                break;
            case 2: // Cambiado de 3 a 2 (faces ahora es el tercer tab)
                this.opportunityService.tab = 'faces';
                this.lazyLoaded['faces'] = true;
                break;
            case 3: // Cambiado de 4 a 3 (distribution ahora es el cuarto tab)
                this.opportunityService.tab = 'distribution';
                this.lazyLoaded['distribution'] = true;
                break;
            case 4: // Cambiado de 5 a 4 (reports ahora es el quinto tab)
                this.opportunityService.tab = 'reports';
                this.lazyLoaded['reports'] = true;
                break;
        }
    }

    private computeSettings(opportunity: Opportunity): void {
        const finished =
            opportunity.status === 'approved' || opportunity.status === 'rejected' || opportunity.status === 'expired';

        const editable = !finished;

        this.opportunityService.opportunitiesSettings = {
            mode: 'update',
            editable: {
                basicInformation: editable,
                faces: editable,
                arts: editable,
                distribution: editable,
                reports: !finished,
            },
            fullfilled: {
                faces: opportunity.total.faces_digital + opportunity.total.faces_static,
                arts: opportunity.total.arts,
                distribution: false,
                reports: null,
                notifications: null,
            },
        };
    }

    private getOpportunity(id: number): void {
        this.opportunityService.get(id).subscribe({
            next: (response) => {
                if (id !== this.opportunity?.id) {
                    // After getting a new opportunity, we clean the data and set the new opportunity.
                    // This avoid conflicts when the user navigates to another opportunity without refreshing the page or
                    // leaving the details page.
                    this.opportunityService.cleanData();
                }

                this.opportunityService.opportunity = response.data;
            },
            error: () => {
                this.router.navigate(['/nucleooh/opportunities']);
            },
        });
    }
}
