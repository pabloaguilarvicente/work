import { Component, OnInit, ViewChild } from '@angular/core';
import { MatTabChangeEvent, MatTabGroup, MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { Period, Segment } from '@modules/admin/settings/general/periods/period.model';
import { BasicInformationComponent } from '@modules/admin/settings/general/periods/periods-details/basic-information/basic-information.component';
import { SegmentsComponent } from '@modules/admin/settings/general/periods/periods-details/segments/segments.component';
import { PeriodsService } from '@modules/admin/settings/general/periods/periods.service';
import { TranslateModule } from '@ngx-translate/core';
import { ClientsService } from '@shared/services/clients.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-periods-details',
    templateUrl: './periods-details.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        SegmentsComponent,
        InvianHeaderDetailsComponent,
        BasicInformationComponent,
    ],
})
export class PeriodsDetailsComponent implements OnInit, IDeactivateComponent {
    @ViewChild(MatTabGroup) tabGroup!: MatTabGroup;
    @ViewChild(BasicInformationComponent) basicInfoComponent!: BasicInformationComponent;
    /**
     * Period id. Used to indicates to the header details that is an edition
     */
    public periodId?: number;

    /**
     * Period details
     */
    public period?: Period;

    /**
     * Indicates if the basic information of the period has been completed
     * Always true if it is updating
     */
    public basicInfoCompleted = false;

    /**
     * Indicates if the segments tab should load
     */
    public lazyloadSegments = false;

    constructor(
        private activatedRoute: ActivatedRoute,
        private periodService: PeriodsService,
        private router: Router,
        private invianConfirmation: InvianConfirmationService,
        private clientsService: ClientsService
    ) {}

    //-----------------------------------------------------------------------------------------------------
    //@LifeCycle Hooksmethods
    //-----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) return;
            this.periodId = parseInt(params['id']);
            this.getPeriodDetails(this.periodId);
        });
    }

    //-----------------------------------------------------------------------------------------------------
    //@Private methods
    //-----------------------------------------------------------------------------------------------------

    private getPeriodDetails(id: number): void {
        this.periodService.getPeriod(id).subscribe((response) => {
            this.basicInfoCompleted = true;
            this.period = response.data;
        });
    }

    //-----------------------------------------------------------------------------------------------------
    //@Public methods
    //-----------------------------------------------------------------------------------------------------

    public onTabChange(event: MatTabChangeEvent): void {
        if (event.index === 1) {
            this.lazyloadSegments = true;
        }
    }

    /**
     * In create mode, when the basic information is completed, the user should be redirected to the segments tab
     * @param period : Period - object with the basic information
     */
    public onBasicInfoFullfilled(period: Period): void {
        this.period = period;
        this.basicInfoCompleted = true;
        if (!this.periodId) this.tabGroup.selectedIndex = 1;
    }

    public onGoBack(): void {
        this.tabGroup.selectedIndex = 0;
    }

    public onFinish(segments: Partial<Segment>[]): void {
        if (!this.period) return;
        this.basicInfoComponent.formGroup.disable();
        this.periodService
            .createPeriod({
                types_periods_id: this.period.type.id,
                name: this.period.name,
                start_date: this.period.start_date,
                finish_date: this.period.finish_date,
                segments,
                clients_id: this.clientsService.getClientId(),
            })
            .subscribe({
                next: () => {
                    this.basicInfoComponent.formGroup.markAsPristine();
                    this.router.navigate(['/settings/general/periods']);
                },
                error: () => {
                    this.basicInfoComponent.formGroup.enable();
                },
            });
    }

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.basicInfoComponent.formGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
