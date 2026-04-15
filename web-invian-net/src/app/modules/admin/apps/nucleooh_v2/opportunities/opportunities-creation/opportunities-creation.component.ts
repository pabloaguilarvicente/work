/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { ArtsComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/basic-information/basic-information.component';
import { DistributionComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/faces.component';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { OpportunityTypesUnitTypesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/unit-types/unit-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { StepperService } from '@shared/services/stepper.service';
import { set } from 'lodash-es';
import { Observable, Subject, map, mergeMap, of, takeUntil } from 'rxjs';

interface OpportunitiesCreationStep {
    index: number;
    completed: boolean;
}

@Component({
    selector: 'app-opportunities-creation',
    templateUrl: './opportunities-creation.component.html',
    imports: [
        MatStepperModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        // Components
        DistributionComponent,
        FacesComponent,
        ArtsComponent,
        BasicInformationComponent,
    ],
})
export class OpportunitiesCreationComponent implements OnInit, OnDestroy, IDeactivateComponent {
    @ViewChild('basicInformation') basicInformation?: BasicInformationComponent;
    @ViewChild('distribution', { static: false }) distribution?: DistributionComponent;
    @ViewChild('stepper') stepper?: MatStepper;

    protected steps: Record<string, OpportunitiesCreationStep> = {
        basicInformation: {
            index: 0,
            completed: true,
        },
        arts: {
            index: 1,
            completed: false,
        },
        faces: {
            index: 2,
            completed: false,
        },
        distribution: {
            index: 3,
            completed: false,
        },
    };

    protected opportunitySettings!: OpportunitySettings;
    protected opportunity: Opportunity | null = null;

    private onDestroy: Subject<void> = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private opportunitiesService: OpportunitiesService,
        private stepperService: StepperService,
        private router: Router,
        private invianConfirmation: InvianConfirmationService,
        private opportunityTypesUnitTypesService: OpportunityTypesUnitTypesService
    ) {}

    ngOnInit(): void {
        this.opportunitiesService.opportunitiesSettings
            .pipe(takeUntil(this.onDestroy))
            .subscribe((opportunitySettings) => {
                this.opportunitySettings = opportunitySettings;
            });

        this.opportunitiesService.setSettingsByKey('mode', 'create');

        this.opportunitiesService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            this.opportunity = opportunity;

            this.getUnitTypesOfOpportunityType();
        });

        this.stepperService.stepper$.pipe(takeUntil(this.onDestroy)).subscribe((stepHandler) => {
            this.handleMoveToStep(stepHandler.direction, this.steps[stepHandler.currentStep].index);
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
        this.opportunitiesService.cleanData();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleMoveToStep(direction: string, step: number): void {
        switch (direction) {
            case 'back':
                if (step > 0) {
                    setTimeout(() => {
                        if (step === this.stepper?.selectedIndex) {
                            this.stepper?.previous();
                        } else {
                            this.stepper = set(this.stepper!, 'selectedIndex', step - 1);
                        }
                    });
                }
                break;
            case 'next':
                if (step < Object.keys(this.steps).length - 1) {
                    const stepName = Object.keys(this.steps)[step];

                    if (!this.steps[stepName].completed) {
                        set(this.steps, `${stepName}.completed`, true);
                    }

                    setTimeout(() => {
                        if (step === this.stepper?.selectedIndex) {
                            this.stepper.next();
                        } else {
                            this.stepper = set(this.stepper!, 'selectedIndex', step + 1);
                        }
                    });
                } else {
                    this.router.navigate(['/apps/nucleooh_v2/opportunities']);
                }
                break;
        }
    }

    private sendEmailToInformUser(): Observable<any> {
        return this.invianConfirmation
            .ensureAction({
                title: 'email_opportunity_creation.label',
                template: [
                    {
                        label: 'strong',
                        text: 'email_opportunity_creation.question',
                    },
                    {
                        label: 'span',
                        text: 'email_opportunity_creation.description',
                    },
                ],
                icon: {
                    show: true,
                    name: 'heroicons_outline:exclamation-triangle',
                    color: 'warning',
                },
                actions: {
                    confirm: { show: true, label: 'send_email.label', color: 'primary' },
                    cancel: { show: true, label: 'cancel.label' },
                },
                dismissible: true,
            })
            .afterClosed();
    }

    /**
     * Get type of opportunity type units for unassigned face filter
     */
    private getUnitTypesOfOpportunityType(): void {
        if (!this.opportunity) return;

        const params = {
            fields: ['id', 'unit_type.id', 'unit_type.name'],
            sort: { id: SortDirection.DESC },
            opportunity_types: this.opportunity.type?.id,
        };
        this.opportunityTypesUnitTypesService.getAll(params).subscribe({
            next: (response) => {
                this.opportunitiesService.unitsTypesOfOpportunityType = response.data;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Alert User about Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.basicInformation?.formGroup.dirty || this.distribution?.hasChanges()) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(
                    mergeMap((result) => {
                        if (result === 'confirmed') {
                            return of(true);
                        }
                        return of(false);
                    })
                );
        } else if (this.opportunity?.id) {
            return this.sendEmailToInformUser().pipe(
                map((result) => {
                    if (result === 'confirmed' || result === 'cancelled') {
                        const params = {
                            notify_new_opportunity: result === 'confirmed' ? true : false,
                        };

                        if (this.opportunity) {
                            this.opportunitiesService.update(this.opportunity.id, params).subscribe();
                        }
                    }

                    return result === 'cancelled' || result === 'confirmed';
                })
            );
        } else {
            return true;
        }
    }

    public onChange(event: any): void {
        switch (event.selectedIndex) {
            case 0:
                this.opportunitiesService.tab = 'basicInfo';
                break;
            case 1:
                this.opportunitiesService.tab = 'arts';
                break;
            case 2:
                this.opportunitiesService.tab = 'faces';
                break;
            case 3:
                this.opportunitiesService.tab = 'distribution';
                break;
            case 4:
                this.opportunitiesService.tab = 'reports';
                break;
        }
    }
}
