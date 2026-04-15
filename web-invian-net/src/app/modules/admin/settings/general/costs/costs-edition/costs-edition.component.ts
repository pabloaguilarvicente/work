import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { BasicInformationComponent } from '@modules/admin/settings/general/costs/costs-elements/basic-information/basic-information.component';
import { AssignedFacesComponent } from '@modules/admin/settings/general/costs/costs-elements/faces/assigned-faces/assigned-faces.component';
import { UnassignedFacesComponent } from '@modules/admin/settings/general/costs/costs-elements/faces/unassigned-faces/unassigned-faces.component';
import { AssignedMaterialsComponent } from '@modules/admin/settings/general/costs/costs-elements/materials/assigned-materials/assigned-materials.component';
import { UnassignedMaterialsComponent } from '@modules/admin/settings/general/costs/costs-elements/materials/unassigned-materials/unassigned-materials.component';
import { CostsService } from '@modules/admin/settings/general/costs/costs.service';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'app-costs-edition',
    templateUrl: './costs-edition.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        BasicInformationComponent,
        UnassignedMaterialsComponent,
        AssignedMaterialsComponent,
        AssignedFacesComponent,
        UnassignedFacesComponent,
    ],
})
export class CostsEditionComponent implements IDeactivateComponent, OnInit, OnDestroy {
    public hasChanges = false;
    public costsName = '';
    public loading = true;
    public resultsLength = {
        materials: 0,
        faces: 0,
    };
    public lazyLoaded: Record<string, boolean> = {
        basicInformation: false,
        faces: false,
        materials: false,
    };

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private costsService: CostsService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.costsService.costsValue$.pipe(takeUntil(this.onDestroy)).subscribe((costs) => {
            this.costsName = costs?.name || '';
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
        this.costsService.cleanData();
    }

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) {
                return;
            }
            const id = parseInt(params['id']);
            this.getCosts(id);
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCosts(id: number) {
        this.loading = true;
        this.costsService.get(id).subscribe({
            next: (response) => {
                const costs = response.data;
                this.loading = false;
                this.costsService.costsNext = costs;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.hasChanges) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }

    public onTabChange(event: MatTabChangeEvent) {
        switch (event.index) {
            case 1:
                this.lazyLoaded['materials'] = true;
                break;
            case 2:
                this.lazyLoaded['faces'] = true;
                break;
        }
    }

    public onMaterialsCountChange(count: number) {
        this.resultsLength.materials = count;
    }

    public onFacesCountChange(count: number) {
        this.resultsLength.faces = count;
    }
}
