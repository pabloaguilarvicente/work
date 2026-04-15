/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { ArtsComponent } from '@modules/nucleooh/requests/requests-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/nucleooh/requests/requests-elements/basic-information/basic-information.component';
import { DistributionComponent } from '@modules/nucleooh/requests/requests-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/nucleooh/requests/requests-elements/faces/faces.component';
import { NucleoohRequest } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { StepperService } from '@shared/services/stepper.service';
import { set } from 'lodash-es';
import { Observable, Subject, map, mergeMap, of, takeUntil } from 'rxjs';

@Component({
    selector: 'requests-requests-creation',
    templateUrl: './requests-creation.component.html',
    imports: [
        MatStepperModule,
        InvianHeaderDetailsComponent,
        InvianNumbersPipe,
        ArtsComponent,
        TranslateModule,
        FacesComponent,
        DistributionComponent,
        BasicInformationComponent,
    ],
})
export class RequestsCreationComponent implements OnInit, OnDestroy, IDeactivateComponent {
    private readonly steps = ['basicInformation', 'arts', 'faces', 'distribution'];

    private onDestroy = new Subject<void>();

    @ViewChild('basicInformation') basicInformation?: BasicInformationComponent;
    @ViewChild('stepper') stepper?: MatStepper;

    public completed: Record<string, boolean> = {
        arts: false,
        faces: false,
        distribution: false,
    };
    public request: NucleoohRequest | null = null;
    public requestSettings!: RequestSettings;

    constructor(
        private router: Router,
        private invianConfirmation: InvianConfirmationService,
        private requestService: NucleoohRequestsService,
        private stepperService: StepperService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.requestSettings = settings;
        });

        this.requestService.setRequestSettingsByKey('mode', 'create');

        this.requestService.requestValue$.pipe(takeUntil(this.onDestroy)).subscribe((request) => {
            this.request = request;
        });

        this.stepperService.stepper$.pipe(takeUntil(this.onDestroy)).subscribe((stepHandler) => {
            this.handleMoveToStep(stepHandler.direction, this.steps.indexOf(stepHandler.currentStep));
        });
    }

    ngOnDestroy(): void {
        this.requestService.cleanData();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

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
        } else if (this.request?.id) {
            return this.sendEmailToInformUser().pipe(
                map((result) => {
                    if (result === 'confirmed') {
                        const params = {
                            notify_new_request: true,
                        };

                        if (this.request) {
                            this.requestService.updateRequest(this.request?.id, params).subscribe();
                        }
                    }
                    return result === 'cancelled' || result === 'confirmed';
                })
            );
        } else {
            return true;
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Determines if the stepper is going to go back, next or exit
     * @param direction : 'back' | 'next' | 'stay' - The direction of the step
     * @param step : number - The current index of the stepper
     */
    private handleMoveToStep(direction: 'back' | 'next', step: number) {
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
                if (step < this.steps.length - 1) {
                    if (!this.completed[this.steps[step]]) {
                        this.completed[this.steps[step]] = true;
                    }

                    setTimeout(() => {
                        if (step === this.stepper?.selectedIndex) {
                            this.stepper.next();
                        } else {
                            this.stepper = set(this.stepper!, 'selectedIndex', step + 1);
                        }
                    });
                } else {
                    this.router.navigate(['/nucleooh/requests']);
                }
                break;
        }
    }

    private sendEmailToInformUser(): Observable<any> {
        return this.invianConfirmation
            .ensureAction({
                title: 'email_request_creation.label',
                template: [
                    {
                        label: 'strong',
                        text: 'email_request_creation.question',
                    },
                    {
                        label: 'span',
                        text: 'email_request_creation.description',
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
