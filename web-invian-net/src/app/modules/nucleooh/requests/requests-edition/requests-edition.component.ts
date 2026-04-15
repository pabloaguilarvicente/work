/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { ArtsComponent } from '@modules/nucleooh/requests/requests-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/nucleooh/requests/requests-elements/basic-information/basic-information.component';
import { DistributionComponent } from '@modules/nucleooh/requests/requests-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/nucleooh/requests/requests-elements/faces/faces.component';
import { ReportsComponent } from '@modules/nucleooh/requests/requests-elements/reports/reports.component';
import { NucleoohRequest } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { ProfileService } from '@shared/services/profile.service';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'app-requests-edition',
    templateUrl: './requests-edition.component.html',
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
    public request: NucleoohRequest | null = null;
    public requestSettings!: RequestSettings;

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private requestService: NucleoohRequestsService,
        private invianConfirmation: InvianConfirmationService,
        public profileService: ProfileService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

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

        this.requestService.requestValue$.pipe(takeUntil(this.onDestroy)).subscribe((request) => {
            if (request) {
                this.request = request;
                return;
            }
            this.request = null;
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

            const alive = request.status === 'pending' || request.status === 'observed';
            this.loading = false;

            this.requestService.requestNext = request;

            this.requestService.requestSettingsNext = {
                mode: 'update',
                editable: {
                    basicInformation: alive && this.profileService.profile.id === request.generated?.id,
                    faces: alive,
                    arts: alive,
                    distribution: alive,
                    reports: alive,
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
