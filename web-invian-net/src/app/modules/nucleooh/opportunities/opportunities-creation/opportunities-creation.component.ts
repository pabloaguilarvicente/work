/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { ArtsComponent } from '@modules/nucleooh/opportunities/opportunities-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/nucleooh/opportunities/opportunities-elements/basic-information/basic-information.component';
import { DistributionComponent } from '@modules/nucleooh/opportunities/opportunities-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/nucleooh/opportunities/opportunities-elements/faces/faces.component';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { StepperService } from '@shared/services/stepper.service';
import { set } from 'lodash-es';
import { Observable, Subject, map, mergeMap, of, takeUntil } from 'rxjs';

interface OpportunitiesCreationStep {
    index: number;
    completed: boolean;
}

@Component({
    selector: 'nucleooh-opportunities-creation',
    templateUrl: './opportunities-creation.component.html',
    imports: [
        MatStepperModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianNumbersPipe,
        BasicInformationComponent,
        ArtsComponent,
        FacesComponent,
        DistributionComponent,
    ],
})
export class OpportunitiesCreationComponent implements OnInit, OnDestroy, IDeactivateComponent {
    @ViewChild('basicInformation') basicInformation?: BasicInformationComponent;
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

    constructor(
        private opportunitiesService: OpportunitiesService,
        private stepperService: StepperService,
        private router: Router,
        private invianConfirmation: InvianConfirmationService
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

    onChange(event: any): void {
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
        }
    }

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
                    this.router.navigate(['/nucleooh/opportunities']);
                }
                break;
        }
    }

    /**
     * Alert User about Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.basicInformation?.formGroup.dirty) {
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
                    if (result === 'confirmed') {
                        const params = {
                            notify_new_request: true,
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
}
