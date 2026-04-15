/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Router } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { BoardCampaignsService } from '@modules/admin/cms/campaigns/board-campaigns/board-campaigns.service';
import { ArtsComponent } from '@modules/admin/cms/campaigns/campaigns-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/admin/cms/campaigns/campaigns-elements/basic-information/basic-information.component';
import { DistributionComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.component';
import { SummaryComponent } from '@modules/admin/cms/campaigns/campaigns-elements/summary/summary.component';
import { Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule } from '@ngx-translate/core';
import { StepperService } from '@shared/services/stepper.service';
import { cloneDeep, set } from 'lodash-es';
import { Observable, Subject, mergeMap, of, takeUntil } from 'rxjs';

@Component({
    selector: 'app-campaigns-creation',
    templateUrl: './campaigns-creation.component.html',
    imports: [
        MatStepperModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        // Components
        BasicInformationComponent,
        ArtsComponent,
        FacesComponent,
        DistributionComponent,
        SummaryComponent,
    ],
})
export class CampaignsCreationComponent implements OnInit, OnDestroy {
    private readonly steps = ['basicInformation', 'arts', 'faces', 'distribution', 'summary'];

    private onDestroy = new Subject<void>();

    @ViewChild('stepper') stepper?: MatStepper;
    @ViewChild('basicInformation') basicInformation?: BasicInformationComponent;
    @ViewChild('distribution', { static: false }) distribution?: DistributionComponent;

    public completed: Record<string, boolean> = {
        arts: false,
        faces: false,
        distribution: false,
        summary: false,
    };
    private campaign: Campaign | null = null;
    public campaignSettings!: CampaignSettings;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianConfirmation: InvianConfirmationService,
        private campaignService: CampaignsService,
        private stepperService: StepperService,
        private boardCampaignsService: BoardCampaignsService,
        private cdr: ChangeDetectorRef
    ) {}

    ngOnInit(): void {
        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });

        this.campaignService.setCampaignSettingsByKey('mode', 'create');

        this.campaignService.campaignValue$.pipe(takeUntil(this.onDestroy)).subscribe((campaign) => {
            this.campaign = campaign;
        });

        this.stepperService.stepper$.pipe(takeUntil(this.onDestroy)).subscribe((stepHandler) => {
            this.handleMoveToStep(stepHandler.direction, this.steps.indexOf(stepHandler.currentStep));
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
        this.campaignService.cleanData();
        this.cleanBoardCampaigns();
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
                        this.completed = cloneDeep(set(this.completed, this.steps[step], true));
                    }

                    setTimeout(() => {
                        if (step === this.stepper?.selectedIndex) {
                            this.stepper.next();
                        } else {
                            this.stepper = set(this.stepper!, 'selectedIndex', step + 1);
                        }
                        this.cdr.detectChanges();
                    });
                } else {
                    this.router.navigate(['/cms/campaigns']);
                }
                break;
        }
    }

    /**
     * Clean Campaigns Board
     */
    private cleanBoardCampaigns(): void {
        this.boardCampaignsService.boardCampaign = null;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onChange(event: any): void {
        switch (event.selectedIndex) {
            case 0:
                this.campaignService.tabNext = 'basicInfo';
                break;
            case 1:
                this.campaignService.tabNext = 'arts';
                break;
            case 2:
                this.campaignService.tabNext = 'faces';
                break;
            case 3:
                this.campaignService.tabNext = 'distribution';
                break;
            case 4:
                this.campaignService.tabNext = 'reports';
                break;
            case 5:
                this.campaignService.tabNext = 'summary';
                break;
        }
    }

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
        } else {
            return true;
        }
    }
}
