import { Component, ViewChild } from '@angular/core';
import { MatTabGroup, MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { AssignmentFacesComponent } from '@modules/admin/settings/general/routes/routes-details/assignment-faces/assignment-faces.component';
import { BasicInformationComponent } from '@modules/admin/settings/general/routes/routes-details/basic-information/basic-information.component';
import { Routes } from '@modules/admin/settings/general/routes/routes.model';
import { RoutesService } from '@modules/admin/settings/general/routes/routes.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-routes-details',
    templateUrl: './routes-details.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        BasicInformationComponent,
        AssignmentFacesComponent,
    ],
})
export class RoutesDetailsComponent {
    @ViewChild(MatTabGroup) tabGroup!: MatTabGroup;

    public routeId?: number;
    public route?: Routes | null;
    public completedStep1 = false;
    public secondTabName = 'routes.assign_units_faces';

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private routesService: RoutesService
    ) {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) {
                this.route = null;
                return;
            }

            this.completedStep1 = true;

            this.routeId = parseInt(params['id']);
            this.getRoute();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get route details
     */
    private getRoute(): void {
        if (!this.routeId) return;
        this.routesService.getRoute(this.routeId).subscribe({
            next: (response) => {
                this.route = response.data;
                this.secondTabName = this.route.type === 'units' ? 'units.label' : 'faces.label';
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onBasicInformationFullfilled(route: Routes): void {
        this.route = route;
        this.completedStep1 = true;
        this.routeId = route.id;

        this.tabGroup.selectedIndex = 1;
    }
}
