/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { ArtsComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/basic-information/basic-information.component';
import { DistributionComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/faces/faces.component';
import { RequestNotificationsComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/notifications/notifications.component';
import { ReportsComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/reports/reports.component';
import { Request, RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { TranslateModule } from '@ngx-translate/core';
import { ProfileService } from '@shared/services/profile.service';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'requests-edition',
    templateUrl: 'requests-edition.component.html',
    imports: [
        InvianHeaderDetailsComponent,
        TranslateModule,
        FuseAlertComponent,
        AsyncPipe,
        RequestNotificationsComponent,
        MatTabsModule,
        ArtsComponent,
        FacesComponent,
        DistributionComponent,
        ReportsComponent,
        BasicInformationComponent,
    ],
})
export class RequestsEditionComponent implements OnInit, OnDestroy, IDeactivateComponent {
    private onDestroy = new Subject<void>();

    @ViewChild('basicInformation', { static: false }) basicInformation?: BasicInformationComponent;

    public lazyLoaded: Record<string, boolean> = {
        faces: false,
        arts: false,
        distribution: false,
        reports: false,
    };
    public loading = true;
    public request$: Observable<Request | null>;
    public requestSettings!: RequestSettings;

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private requestService: RequestsService,
        private invianConfirmation: InvianConfirmationService,
        public profileService: ProfileService
    ) {
        this.request$ = this.requestService.requestValue$.pipe(takeUntil(this.onDestroy));
    }

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) {
                return;
            }
            const id = parseInt(params['id']);
            this.requestService.setRequestSettingsByKey('mode', 'update');
            this.getRequest(id);
        });

        this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.requestSettings = settings;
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
        if (this.basicInformation?.formGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }

    public onTabChange(event: any) {
        if (event.index === 1 && !this.lazyLoaded['arts']) {
            this.lazyLoaded['arts'] = true;
        }

        if (event.index === 2 && !this.lazyLoaded['faces']) {
            this.lazyLoaded['faces'] = true;
        }

        if (event.index === 3 && !this.lazyLoaded['distribution']) {
            this.lazyLoaded['distribution'] = true;
        }

        if (event.index === 4 && !this.lazyLoaded['reports']) {
            this.lazyLoaded['reports'] = true;
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------
    private getRequest(id: number) {
        this.requestService.getRequest(id).subscribe((response) => {
            const request = response.data;
            const finished =
                request.status === 'approved' || request.status === 'rejected' || request.status === 'expired';
            this.loading = false;

            const editable = !finished && this.profileService.profile.id === request.generated?.id;

            this.requestService.requestNext = request;

            this.requestService.requestSettingsNext = {
                mode: 'update',
                editable: {
                    basicInformation: editable,
                    faces: editable,
                    arts: editable,
                    distribution: editable,
                    reports: !finished,
                },
                fullfilled: {
                    basicInformation: true,
                    faces: request.faces ?? 0,
                    arts: request.arts ?? 0,
                    distribution: false,
                    reports: 0,
                    notifications: 0,
                },
            };
        });
    }
}
