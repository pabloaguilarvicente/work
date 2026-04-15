/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnInit, ViewChild } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import { ArtsComponent } from '@modules/nucleooh/campaigns/campaigns-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/nucleooh/campaigns/campaigns-elements/basic-information/basic-information.component';
import { DistributionComponent } from '@modules/nucleooh/campaigns/campaigns-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/nucleooh/campaigns/campaigns-elements/faces/faces.component';
import { LiveComponent } from '@modules/nucleooh/campaigns/campaigns-elements/live/live.component';
import { ReportsComponent } from '@modules/nucleooh/campaigns/campaigns-elements/reports/reports.component';
import { Campaign, NucleoohStepTab } from '@modules/nucleooh/campaigns/campaigns.models';
import { NucleoohCampaignService } from '@modules/nucleooh/campaigns/nucleooh-campaigns.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-campaigns-edition',
    templateUrl: './campaigns-edition.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        //components
        BasicInformationComponent,
        ArtsComponent,
        FacesComponent,
        DistributionComponent,
        ReportsComponent,
        LiveComponent,
    ],
})
export class CampaignsEditionComponent implements OnInit {
    @ViewChild('basicInformation', { static: false }) basicInformation?: BasicInformationComponent;

    public campaign?: Campaign;
    public loading = true;
    public resultsLength: Record<string, number> = {
        faces: 0,
        arts: 0,
        reports: 0,
    };
    public lazyLoaded: Record<string, boolean> = {
        faces: false,
        arts: false,
        distribution: false,
        reports: false,
        live: false,
    };

    public computedStatus: 'finalized' | 'published' | 'pending' = 'pending';

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private campaignService: NucleoohCampaignService
    ) {}

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                const id = parseInt(params['id']);
                this.getCampaign(id);
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCampaign(id: number) {
        this.campaignService.find(id).subscribe({
            next: (response) => {
                this.campaign = response.data;
                this.loading = false;
                this.computedStatus = this.getStatus(this.campaign.start_date, this.campaign.finish_date);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onFullfilled(step: NucleoohStepTab) {
        this.resultsLength[step.index] = step.resultLength;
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

        if (event.index === 5 && !this.lazyLoaded['live']) {
            this.lazyLoaded['live'] = true;
        }
    }

    private getStatus(startDate: string, finishDate: string): 'finalized' | 'published' | 'pending' {
        const currentDate = new Date();
        const start = new Date(startDate + DateFormat.START_HOUR);
        const finish = new Date(finishDate + DateFormat.END_HOUR);

        if (currentDate > finish) {
            return 'finalized';
        }

        if (currentDate > start && currentDate < finish) {
            return 'published';
        }

        return 'pending';
    }
}
