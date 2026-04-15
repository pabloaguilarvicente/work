/* eslint-disable @typescript-eslint/no-explicit-any */
import { animate, state, style, transition, trigger } from '@angular/animations';
import { AfterViewInit, Component, OnDestroy } from '@angular/core';
import { FormControl, FormControlStatus, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianInputDateRangeComponent } from '@invian/components/input-date-range/input-date-range.component';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianValidators } from '@invian/validators/validators';
import { CampaignDivisionArtsComponent } from '@modules/admin/cms/campaigns/campaign-division/campaign-division-table/campaign-division-arts/campaign-division-arts.component';
import { CampaignDivisionFacesComponent } from '@modules/admin/cms/campaigns/campaign-division/campaign-division-table/campaign-division-faces/campaign-division-faces.component';
import { CampaignDivisionProductComponent } from '@modules/admin/cms/campaigns/campaign-division/campaign-division-table/campaign-division-product/campaign-division-product.component';
import { CampaignDivisionReportsComponent } from '@modules/admin/cms/campaigns/campaign-division/campaign-division-table/campaign-division-reports/campaign-division-reports.component';
import { DEFAULT_COLUMNS } from '@modules/admin/cms/campaigns/campaign-division/campaign-division-table/campaign-division-table.model';
import { CampaignDivisionService } from '@modules/admin/cms/campaigns/campaign-division/campaign-division.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { randomId } from '@shared/functions/randomId';
import { addDays, differenceInDays, min, subDays } from 'date-fns';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-campaign-division-table',
    templateUrl: './campaign-division-table.component.html',
    animations: [
        trigger('detailExpand', [
            state('collapsed,void', style({ height: '0px', minHeight: '0' })),
            state('expanded', style({ height: '*' })),
            transition('expanded <=> collapsed', animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')),
        ]),
    ],
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatTableModule,
        MatSlideToggleModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianInputDateRangeComponent,
        // Internal components
        CampaignDivisionArtsComponent,
        CampaignDivisionFacesComponent,
        CampaignDivisionProductComponent,
        CampaignDivisionReportsComponent,
    ],
})
export class CampaignDivisionTableComponent implements AfterViewInit, OnDestroy {
    private campaignArts: any[] = [];
    private campaignFaces: any[] = [];
    private campaignReports: any[] = [];
    private onDestroy = new Subject<void>();

    public dataSource = new MatTableDataSource<any>([]);
    public displayedColumns: string[] = DEFAULT_COLUMNS;
    public campaignTotalDays = 0;
    public campaignDivisions: any[] = [];
    public campaignDivisionToggles = new Map<number, 'arts' | 'faces' | 'product_services' | 'reports' | null>();
    public campaignArtsSelectionMap = new Map<number, number[]>();
    public campaignFacesSelectionMap = new Map<number, number[]>();
    public campaignReportsMap = new Map<number, any[]>();
    public campaign: Campaign | null = null;
    public formGroup: FormGroup = new FormGroup({});
    public currencyCode: string = Currencies.getCurrency();
    public campaignDivisionDateContraints = new Map<number, { min: Date; max: Date }>();
    public automaticDistributionControl = new FormControl<boolean>(false);

    /**
     * Constructor
     */
    constructor(private campaignDivisionService: CampaignDivisionService) {
        this.formGroup.valueChanges.subscribe(() => {
            // Update the campaign divisions in the service whenever the form changes
            this.campaignDivisions.forEach((division) => {
                const control = this.formGroup.controls[division.id.toString()] as FormGroup;
                division.name = control.value.name;
                division.amount = control.value.amount;
            });
        });

        this.formGroup.statusChanges.subscribe((status: FormControlStatus) => {
            this.campaignDivisionService.divisionFormGroupStatus = status;
        });
    }

    ngAfterViewInit(): void {
        this.getCampaignArts();
        this.getCampaignfaces();
        this.getCampaignReports();
        this.getCampaign();

        this.getCampaignArtsSelectionMap();
        this.getCampaignFacesSelectionMap();
        this.getCampaignReportsMap();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private getCampaignArts(): void {
        this.campaignDivisionService
            .getCampaignArts()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignArts = data;
            });
    }

    private getCampaignfaces(): void {
        this.campaignDivisionService
            .getCampaignFaces()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignFaces = data;
            });
    }

    private getCampaignReports(): void {
        this.campaignDivisionService
            .getCampaignReports()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignReports = data;
            });
    }

    private getCampaign(): void {
        this.campaignDivisionService
            .getCampaign()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaign = data;

                if (data) {
                    this.getCampaignTotalDays();
                    this.addCampaignDivision(true);
                }
            });
    }

    private getCampaignTotalDays(): void {
        if (!this.campaign) return;

        const startDate = new Date(Dates.startOfDay(this.campaign.start_date));
        const finishDate = new Date(Dates.endOfDay(this.campaign.finish_date));

        this.campaignTotalDays = differenceInDays(finishDate, startDate) + 1; // +1 to include the finish date
    }

    private getCampaignArtsSelectionMap(): void {
        this.campaignDivisionService
            .getCampaignArtsSelectionMap()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignArtsSelectionMap = data;
            });
    }

    private getCampaignFacesSelectionMap(): void {
        this.campaignDivisionService
            .getCampaignFacesSelectionMap()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignFacesSelectionMap = data;
            });
    }

    private getCampaignReportsMap(): void {
        this.campaignDivisionService
            .getCampaignReportsMap()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignReportsMap = data;
            });
    }

    private getCampaignDivision(): any | null {
        if (!this.campaign) return null;

        return {
            id: randomId(),
            name: null,
            description: null,
            amount: null,
            start_date: null,
            finish_date: null,
        };
    }

    private updateCampaignDivisions(): void {
        if (!this.campaign || this.campaignDivisions.length === 0) return;

        this.campaignDivisions.forEach((division, index) => {
            division.name = `${this.campaign?.name ?? ''} #${index + 1}`;
            division.description = `${this.campaign?.description ?? ''} divided`;

            this.formGroup.get(division.id.toString() + '.name')?.setValue(division.name);
            this.formGroup.get(division.id.toString() + '.description')?.setValue(division.description);
        });
    }

    private distributeDates(): void {
        if (!this.campaign || this.campaignDivisions.length === 0 || this.campaignTotalDays === 0) return;

        const startDate = new Date(Dates.startOfDay(this.campaign.start_date));
        const finishDate = new Date(Dates.endOfDay(this.campaign.finish_date));
        const totalDivisions = this.campaignDivisions.length;
        const totalDays = this.campaignTotalDays;

        // Calculate the base number of days per division and the remaining days
        const baseDaysPerDivision = Math.floor(totalDays / totalDivisions);
        let remainingDays = totalDays % totalDivisions;

        let currentStartDate = startDate;

        this.campaignDivisions.forEach((division) => {
            division.amount = this.campaign?.amount ? Numbers.toFixed(this.campaign.amount / totalDivisions, 2) : 0;

            let daysForThisDivision = baseDaysPerDivision;

            // If there are remaining days, distribute them one by one
            if (remainingDays > 0) {
                daysForThisDivision++;
                remainingDays--;
            }

            const divisionStartDate = currentStartDate;
            const divisionFinishDate = min([addDays(divisionStartDate, daysForThisDivision - 1), finishDate]);

            division.start_date = Dates.format(divisionStartDate, DateFormat.DATE_01);
            division.finish_date = Dates.format(divisionFinishDate, DateFormat.DATE_01);

            // Set the start and finish dates in the form control
            this.formGroup.get(division.id.toString() + '.amount')?.setValue(division.amount);
            this.formGroup
                .get(division.id.toString() + '.start_date')
                ?.setValue(new Date(Dates.startOfDay(division.start_date)));
            this.formGroup
                .get(division.id.toString() + '.finish_date')
                ?.setValue(new Date(Dates.endOfDay(division.finish_date)));

            // Update the current start date for the next division
            currentStartDate = addDays(divisionFinishDate, 1);
        });

        this.updateDateConstraints();
    }

    private setCampaignArtsSelection(data: any): void {
        if (this.campaignArts.length === 0 || this.campaignArtsSelectionMap.has(data.id)) return;

        this.campaignArtsSelectionMap.set(
            data.id,
            this.campaignArts.map((data) => data.id)
        );

        // Set the arts selection map in the service
        this.campaignDivisionService.setCampaignArtsSelectionMap(this.campaignArtsSelectionMap);
    }

    private deleteCampaignArtsSelection(data: any): void {
        if (!this.campaignArtsSelectionMap.has(data.id)) return;

        this.campaignArtsSelectionMap.delete(data.id);

        // Set the arts selection map in the service
        this.campaignDivisionService.setCampaignArtsSelectionMap(this.campaignArtsSelectionMap);
    }

    private setCampaignFacesSelection(data: any): void {
        if (this.campaignFaces.length === 0 || this.campaignFacesSelectionMap.has(data.id)) return;

        this.campaignFacesSelectionMap.set(
            data.id,
            this.campaignFaces.map((data) => data.id)
        );

        // Set the faces selection map in the service
        this.campaignDivisionService.setCampaignFacesSelectionMap(this.campaignFacesSelectionMap);
    }

    private deleteCampaignFacesSelection(data: any): void {
        if (!this.campaignFacesSelectionMap.has(data.id)) return;

        this.campaignFacesSelectionMap.delete(data.id);

        // Set the faces selection map in the service
        this.campaignDivisionService.setCampaignFacesSelectionMap(this.campaignFacesSelectionMap);
    }

    /**
     * Adds a form control to the form group for a campaign division.
     * @param controlName The name of the control to add to the form group
     */
    private addFormControlToGroup(controlName: string): void {
        if (this.formGroup.contains(controlName)) return;

        this.formGroup.addControl(
            controlName,
            new FormGroup({
                name: new FormControl<string | null>(null, Validators.required),
                amount: new FormControl<number | null>(null),
                start_date: new FormControl<Date | null>(null, Validators.required),
                finish_date: new FormControl<Date | null>(null, Validators.required),
            })
        );
    }

    /**
     * Removes a form control from the form group for a campaign division.
     * @param controlName The name of the control to remove from the form group
     */
    private deleteFormControlToGroup(controlName: string): void {
        if (!this.formGroup.contains(controlName)) return;

        this.formGroup.removeControl(controlName);
    }

    private deleteFormControls(): void {
        Object.keys(this.formGroup.value).forEach((key) => {
            this.formGroup.removeControl(key);
        });
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public formControls(controlName: string): FormControl {
        return this.formGroup.get(controlName) as FormControl;
    }

    public getTimeInDays(start: string, end: string): string {
        return Duration.convertRangeToReadableTime(start, end, 1);
    }

    public toggleExpandDetail(option: 'arts' | 'faces' | 'product_services' | 'reports', row: any): void {
        const currentState = this.campaignDivisionToggles.get(row.id);

        if (currentState === null) {
            this.campaignDivisionToggles.set(row.id, option);
            return;
        }

        if (currentState === option) {
            this.campaignDivisionToggles.set(row.id, null);
        } else {
            this.campaignDivisionToggles.set(row.id, option);
        }
    }

    public addCampaignDivision(automatic = false): void {
        if (!this.campaign) return;

        // Hide all toggles
        this.campaignDivisionToggles.clear();

        const campaignDivision = this.getCampaignDivision();
        this.campaignDivisions.push(campaignDivision);

        // Add a form control for the new campaign division
        this.addFormControlToGroup(campaignDivision.id.toString());

        this.updateCampaignDivisions();

        if (automatic || this.automaticDistributionControl.value) {
            this.distributeDates();

            this.setCampaignArtsSelection(campaignDivision);
            this.setCampaignFacesSelection(campaignDivision);
        }

        this.dataSource.data = this.campaignDivisions;

        // Set the campaign divisions in the service
        this.campaignDivisionService.setCampaignDivisions(this.campaignDivisions);
    }

    public deleteCampaignDivision(row: any): void {
        // Hide all toggles
        this.campaignDivisionToggles.clear();

        const filterDataSource = this.dataSource.data.filter((item) => item.id !== row.id);
        this.campaignDivisions = filterDataSource;

        // Remove the form control for the deleted campaign division
        this.deleteFormControlToGroup(row.id.toString());

        this.updateCampaignDivisions();

        if (this.automaticDistributionControl.value) {
            this.distributeDates();

            this.deleteCampaignArtsSelection(row);
            this.deleteCampaignFacesSelection(row);
        }

        this.dataSource.data = this.campaignDivisions;

        // Set the campaign divisions in the service
        this.campaignDivisionService.setCampaignDivisions(this.campaignDivisions);
    }

    public onDateRangeChange(id: number, event: { start: Date | null; finish: Date | null }): void {
        const divisionIndex = this.campaignDivisions.findIndex((division) => division.id === id);

        if (divisionIndex === -1) return;

        const division = this.campaignDivisions[divisionIndex];

        if (event.start) {
            division.start_date = Dates.format(event.start, DateFormat.DATE_01);

            if (this.automaticDistributionControl.value) {
                if (divisionIndex > 0) {
                    const prevDivision = this.campaignDivisions[divisionIndex - 1];
                    const newPrevFinish = subDays(event.start, 1);

                    prevDivision.finish_date = Dates.format(newPrevFinish, DateFormat.DATE_01);

                    this.formGroup.controls[prevDivision.id.toString()].patchValue({
                        finish_date: newPrevFinish,
                    });
                }
            }
        }

        if (event.finish) {
            division.finish_date = Dates.format(event.finish, DateFormat.DATE_01);

            if (this.automaticDistributionControl.value) {
                if (divisionIndex < this.campaignDivisions.length - 1) {
                    const nextDivision = this.campaignDivisions[divisionIndex + 1];
                    const newNextStart = addDays(event.finish, 1);

                    nextDivision.start_date = Dates.format(newNextStart, DateFormat.DATE_01);

                    this.formGroup.controls[nextDivision.id.toString()].patchValue({
                        start_date: newNextStart,
                    });
                }
            }
        }

        if (this.automaticDistributionControl.value) {
            this.updateDateConstraints();
        }
    }

    private updateDateConstraints(): void {
        this.campaignDivisionDateContraints.clear();

        this.campaignDivisions.forEach((division, index) => {
            let min: Date;
            let max: Date;

            if (index === 0) {
                min = new Date(Dates.startOfDay(division.start_date));
            } else {
                const nextStart = new Date(Dates.startOfDay(this.campaignDivisions[index - 1].start_date));
                min = addDays(nextStart, 1);
            }

            if (index === this.campaignDivisions.length - 1) {
                max = new Date(Dates.endOfDay(division.finish_date));
            } else {
                const prevFinish = new Date(Dates.endOfDay(this.campaignDivisions[index + 1].finish_date));
                max = subDays(prevFinish, 1);
            }

            this.campaignDivisionDateContraints.set(division.id, { min, max });

            const control = this.formGroup.controls[division.id.toString()] as FormGroup;

            control.controls['start_date'].setValidators([
                InvianValidators.minDate(min),
                InvianValidators.maxDate(max),
            ]);
            control.controls['start_date'].updateValueAndValidity();

            control.controls['finish_date'].setValidators([
                InvianValidators.minDate(min),
                InvianValidators.maxDate(max),
            ]);
            control.controls['finish_date'].updateValueAndValidity();
        });
    }

    public resetCampaignDivisions(): void {
        // Hide all toggles
        this.campaignDivisionToggles.clear();

        // Reset the campaign divisions
        this.campaignDivisions = [];
        this.dataSource.data = [];

        // Reset the form group
        this.deleteFormControls();

        this.campaignArtsSelectionMap.clear();
        this.campaignDivisionService.setCampaignArtsSelectionMap(this.campaignArtsSelectionMap);

        this.campaignFacesSelectionMap.clear();
        this.campaignDivisionService.setCampaignFacesSelectionMap(this.campaignFacesSelectionMap);

        this.campaignReportsMap.clear();
        this.campaignDivisionService.setCampaignReportsMap(this.campaignReportsMap);

        this.campaignDivisionDateContraints.clear();

        // Set the campaign divisions in the service
        this.campaignDivisionService.setCampaignDivisions(this.campaignDivisions);

        this.addCampaignDivision(true);
    }
}
