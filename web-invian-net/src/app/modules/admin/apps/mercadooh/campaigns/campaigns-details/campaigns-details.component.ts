/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component } from '@angular/core';
import { MatTabGroup, MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { ArtsComponent } from '@modules/admin/apps/mercadooh/campaigns/campaigns-details/arts/arts.component';
import { DetailsComponent } from '@modules/admin/apps/mercadooh/campaigns/campaigns-details/details/details.component';
import { FacesComponent } from '@modules/admin/apps/mercadooh/campaigns/campaigns-details/faces/faces.component';
import { ViewsComponent } from '@modules/admin/apps/mercadooh/campaigns/campaigns-details/views/views.component';
import { MercadoohCampaign, StepTab } from '@modules/admin/apps/mercadooh/campaigns/mercadooh-campaigns';
import { MercadoohService } from '@modules/admin/apps/mercadooh/mercadooh.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-campaigns-details',
    templateUrl: './campaigns-details.component.html',
    imports: [
        InvianHeaderDetailsComponent,
        ViewsComponent,
        ArtsComponent,
        DetailsComponent,
        TranslateModule,
        MatTabGroup,
        FacesComponent,
        MatTabsModule,
    ],
})
export class CampaignsDetailsComponent {
    private campaignId?: number;
    public actualData?: MercadoohCampaign;
    public resultsLength: Record<string, number> = {
        faces: 0,
        arts: 0,
        reports: 0,
    };

    constructor(
        private mercadoohService: MercadoohService,
        private activatedRoute: ActivatedRoute
    ) {
        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.campaignId = parseInt(params['id']);
                this.getCampaign();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCampaign(): void {
        this.mercadoohService.getCampaign(this.campaignId!).subscribe({
            next: (response) => {
                this.actualData = response.data;
                this.mercadoohService.campaignSelected = response.data;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onFullfilled(step: StepTab<any>): void {
        switch (step.index) {
            case 1:
                this.resultsLength['faces'] = step.value as number;
                break;
            case 2:
                this.resultsLength['arts'] = step.value as number;
                break;
            default:
                break;
        }
    }
}
