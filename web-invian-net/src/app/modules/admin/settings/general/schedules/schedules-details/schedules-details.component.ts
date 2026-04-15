/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { fuseAnimations } from '@fuse/animations';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { BasicInformationComponent } from '@modules/admin/settings/general/schedules/schedules-details/basic-information/basic-information.component';
import { SegmentsComponent } from '@modules/admin/settings/general/schedules/schedules-details/segments/segments.component';
import { Schedule, ScheduleSegment } from '@modules/admin/settings/general/schedules/schedules.model';
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { TranslateModule } from '@ngx-translate/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject, map, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'app-schedules-details',
    templateUrl: './schedules-details.component.html',
    animations: fuseAnimations,
    imports: [
        InvianHeaderDetailsComponent,
        MatTabsModule,
        TranslateModule,
        BasicInformationComponent,
        SegmentsComponent,
    ],
})
export class SchedulesDetailsComponent implements OnInit, OnDestroy, IDeactivateComponent {
    private hasChanges = false;
    private onDestroy: Subject<void> = new Subject<void>();
    private detectChanges = true;

    public basicInfoCompleted = false;
    public idSchedule: number | null = null;
    public schedule?: Schedule;
    public selectedTab = 0;

    /**
     * Constructor
     */
    constructor(
        private schedulesService: SchedulesService,
        private activatedRoute: ActivatedRoute,
        private invianConfirmationService: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private router: Router
    ) {
        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.idSchedule = parseInt(params['id']);
                this.detectChanges = false;
            }
        });
    }

    /**
     * On init
     */
    ngOnInit(): void {
        this.schedulesService.scheduleSave$.pipe(takeUntil(this.onDestroy)).subscribe((schedule: Schedule) => {
            if (this.detectChanges) {
                this.hasChanges = true;
            }

            this.detectChanges = true;

            this.schedule = schedule;
            this.basicInfoCompleted = true;

            // If user is creating a new schedule, we need to redirect to the segments tab
            if (!this.idSchedule) {
                this.selectedTab = 1;
            }
        });

        this.schedulesService.segmentsSave$.pipe(takeUntil(this.onDestroy)).subscribe((segments: ScheduleSegment[]) => {
            if (this.detectChanges) {
                this.hasChanges = true;
            }

            this.detectChanges = true;

            this.hasChanges = true;

            // If user is creating a new schedule, we need to redirect to the segments tab
            if (!this.idSchedule) {
                this.saveSchedule(this.schedule!, segments).subscribe((response) => {
                    this.invianMessages.success(response.message);
                    this.hasChanges = false;
                    this.router.navigate(['/settings/general/schedules']);
                });
            }
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Save the schedule and the segments. Updating is handled by each tab
     * @param schedule : Schedule : The schedule data
     * @param segments : ScheduleSegment[] - the segments to save
     * @returns
     */
    private saveSchedule(schedule: Schedule, segments: ScheduleSegment[]): Observable<ResponseI<any>> {
        //Creating
        if (!this.idSchedule) {
            return this.schedulesService
                .addSchedule(schedule)
                .pipe(switchMap((response) => this.schedulesService.addScheduleSegment(response.data.id!, segments)));
        }

        return new Observable();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public canExit(): Observable<boolean> | boolean {
        if (this.hasChanges) {
            return this.invianConfirmationService
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
