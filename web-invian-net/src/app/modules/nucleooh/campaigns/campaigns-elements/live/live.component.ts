import { AsyncPipe, NgClass } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianHlsVideoComponent } from '@invian/components/hls/hls.component';
import { LiveLicence } from '@modules/admin/apps/live/settings/licences/licences.model';
import { Campaign } from '@modules/nucleooh/campaigns/campaigns.models';
import { NucleoohCampaignService } from '@modules/nucleooh/campaigns/nucleooh-campaigns.service';
import { TranslateModule } from '@ngx-translate/core';
import { PageSizeService } from '@shared/services/page-size.service';
import { ProfileService } from '@shared/services/profile.service';
import { difference } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'campaigns-live',
    templateUrl: './live.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatPaginatorModule,
        MatTooltipModule,
        TranslateModule,
        InvianHlsVideoComponent,
        FuseAlertComponent,
    ],
})
export class LiveComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();
    private readonly viiaLiveId = 7;

    @Input() campaign?: Campaign;
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public licences: LiveLicence[] | null = null;
    public loading = true;

    public resultLength = 0;
    public skeletonFaces = [0, 1, 2, 3, 4, 5];
    public takeScreenshot = new Subject<number>();
    public totalLicences: LiveLicence[] = [];

    public mediaOwnerName = '';

    constructor(
        private nucleoohCampaignService: NucleoohCampaignService,
        private profileService: ProfileService,
        public pageSizeService: PageSizeService
    ) {}

    ngOnInit(): void {
        if (!this.mediaOwnersHasAccessToViiaLive()) return;

        this.licences = [];

        if (this.nucleoohCampaignService.assignedFacesValue.length === 0) {
            this.loading = false;
            return;
        }

        this.getLicences();
    }

    private getLicences(): void {
        this.nucleoohCampaignService
            .getViiaLiveLicences({
                campaign: this.campaign?.id,
                paginate: false,
            })
            .subscribe((response) => {
                const licencesIds = response.data.map((licence) => {
                    return licence.unit.face.id;
                });

                const facesIds = this.nucleoohCampaignService.assignedFacesValue.map((face) => face.face.id);
                const diff = difference(facesIds, licencesIds);

                const facesWithoutLicences = diff.map((faceId) => {
                    {
                        return {
                            unit: {
                                ...this.nucleoohCampaignService._assignedFacesMap.get(faceId)?.unit,
                                face: this.nucleoohCampaignService._assignedFacesMap.get(faceId)?.face || {},
                            },
                            streaming_url: undefined,
                        } as LiveLicence;
                    }
                });

                this.totalLicences = response.data.concat(facesWithoutLicences) as LiveLicence[];

                this.getLicencesPerPage();

                this.resultLength = this.totalLicences.length;
            });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    public getLicencesPerPage(): void {
        const pageSize = this.matPaginator.pageSize ?? this.pageSizeService.getPageSizeValue();
        this.licences = this.totalLicences.slice(
            this.matPaginator.pageIndex * pageSize,
            this.matPaginator.pageIndex * pageSize + pageSize
        );

        this.loading = false;
    }

    private mediaOwnersHasAccessToViiaLive(): boolean {
        if (!this.campaign) return false;

        const client = this.profileService.profile?.clients?.find((item) => item.id === this.campaign?.client?.id);

        this.mediaOwnerName = this.campaign.client?.name || '';

        if (!client || !client.services.find((serviceId) => serviceId === this.viiaLiveId)) return false;

        return true;
    }
}
