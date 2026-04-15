/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnInit, ViewChild } from '@angular/core';
import { MatTabGroup, MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianCreatorUpdaterInfoComponent } from '@invian/components/creator-updater-info/creator-updater-info.component';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { BasicInformationComponent } from '@modules/admin/settings/inventory/units/unit-elements/basic-information/basic-information.component';
import { CamerasComponent } from '@modules/admin/settings/inventory/units/unit-elements/cameras/cameras.component';
import { FacesComponent } from '@modules/admin/settings/inventory/units/unit-elements/faces/faces.component';
import { RestrictionsComponent } from '@modules/admin/settings/inventory/units/unit-elements/restrictions/restrictions.component';
import { UbicationComponent } from '@modules/admin/settings/inventory/units/unit-elements/ubication/ubication.component';
import { GoBackButtonData } from '@modules/admin/settings/inventory/units/unit.model';
import { UnitsService } from '@modules/admin/settings/inventory/units/units.service';
import { TranslateModule } from '@ngx-translate/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable, mergeMap, of } from 'rxjs';

@Component({
    selector: 'app-units-edition',
    templateUrl: './units-edition.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianCreatorUpdaterInfoComponent,
        InvianNumbersPipe,
        BasicInformationComponent,
        UbicationComponent,
        CamerasComponent,
        FacesComponent,
        RestrictionsComponent,
    ],
})
export class UnitsEditionComponent implements IDeactivateComponent, OnInit {
    @ViewChild('tabGroup') tabGroup!: MatTabGroup;
    @ViewChild(BasicInformationComponent) basicInfoComponent!: BasicInformationComponent;
    @ViewChild(UbicationComponent) ubicationComponent!: UbicationComponent;

    public unitId!: number;
    public unitName = '';
    public isTabCameraVisible = false;
    public loading = false;
    public selectedTabIndex = 0;
    public creatorUpdater: CreatorUpdaterMap | null = null;

    public resultsLength = {
        cameras: 0,
        faces: 0,
        tags: 0,
        restrictions: 0,
    };

    public lazyLoading = {
        cameras: false,
        faces: false,
        restrictions: false,
    };

    public goBackButtonData: GoBackButtonData = {
        link: '/settings/inventory/units',
        label: 'units.label',
    };

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private unitsService: UnitsService,
        private invianConfirmation: InvianConfirmationService
    ) {}

    ngOnInit(): void {
        this.activatedRoute.queryParams.subscribe((params) => {
            if (params['faceId']) {
                this.goBackButtonData.link = '/settings/inventory/faces';
                this.goBackButtonData.label = 'faces.label';
            }
        });

        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) {
                return;
            }
            const id = parseInt(params['id']);
            this.unitId = id;
            this.getUnitData(id);
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get the data of the unit
     * @param unitId : Id of the unit to get the data
     */
    private getUnitData(unitId: number): void {
        this.loading = true;
        this.unitsService.getUnit(unitId).subscribe({
            next: (response: ResponseI) => {
                this.unitName = response.data.name;

                if (response.data.type_element === 'mixed' || response.data.type_element === 'digital') {
                    this.isTabCameraVisible = true;
                }

                // Setea datos de la unidad luego de obtenerla para edición
                this.unitsService.setSelectedUnit(response.data);

                this.loading = false;

                this.creatorUpdater = {
                    creator: {
                        id: response.data.created_by,
                        date: response.data.created_at,
                    },
                    updater: {
                        id: response.data.updated_by,
                        date: response.data.updated_at,
                    },
                };

                this.activatedRoute.queryParams.subscribe((params) => {
                    if (params['faceId']) {
                        setTimeout(() => {
                            this.selectedTabIndex = this.isTabCameraVisible ? 3 : 2;
                        });
                    }
                });
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Alert User about  Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        const isBasicInfoFormDirty = this.basicInfoComponent?.formGroup.dirty;
        const isUbicationFormDirty = this.ubicationComponent?.formGroup.dirty;

        if (isBasicInfoFormDirty || isUbicationFormDirty) {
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

    public onTabChange(event: any): void {
        let index = event.index;
        if (!this.isTabCameraVisible) {
            index = index + 1;
        }

        if (index === 2) {
            this.lazyLoading.cameras = true;
        }
        if (index === 3) {
            this.lazyLoading.faces = true;
        }
        if (index === 4) {
            this.lazyLoading.restrictions = true;
        }
    }

    public get disabledTab(): boolean {
        if (this.basicInfoComponent?.formGroup.dirty || this.ubicationComponent?.formGroup.dirty) {
            return true;
        }

        return false;
    }
}
