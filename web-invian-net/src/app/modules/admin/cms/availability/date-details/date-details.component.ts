import { LowerCasePipe, NgClass, NgStyle } from '@angular/common';
import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatAccordion, MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import {
    FaceAvailability,
    computeOccupiedSeconds,
} from '@invian/components/availability/availability-progress/availability.model';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule } from '@ngx-translate/core';
import { ArtTypesDialogComponent } from '@shared/components/dialogs/art-types/art-types.component';
import { setInMapArray } from '@shared/functions/map-process';
import { SortDirection } from '@shared/models/query-params';
import { startOfDay } from 'date-fns';

interface DateDetailAvailability {
    occupied_time: number;
    occupied_percentage: number;
    total_time: number;
}

interface DateDetails {
    date: Date;
    face: Face;
    availability: Pick<FaceAvailability, 'available_seconds' | 'total_seconds'>;
}

@Component({
    selector: 'availability-date-details',
    templateUrl: './date-details.component.html',
    imports: [
        NgClass,
        NgStyle,
        LowerCasePipe,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatExpansionModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianDatesPipe,
        InvianNumbersPipe,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
    ],
})
export class DateDetailsDialogComponent implements OnInit {
    @ViewChild(MatAccordion) accordion!: MatAccordion;

    public campaigns: Campaign[] = [];

    public fileTypes = FileTypes;

    public campaignArtsMap = new Map<number, CampaignArt[]>();

    public loading = true;

    public artsCounter = 0;

    public unit: 'd' | 's' = 's';

    public advertisersIds = new Set<number>();

    public occupancy: DateDetailAvailability = {
        occupied_time: 0,
        occupied_percentage: 0,
        total_time: 0,
    };

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: DateDetails,
        private campaignFacesService: CampaignsFacesService,
        private campaignDistributionService: CampaignsDistributionService,
        private matDialogRef: MatDialogRef<DateDetailsDialogComponent>,
        private router: Router,
        private matDialog: MatDialog
    ) {}

    ngOnInit(): void {
        this.getCampaignFaces();

        let percentage = 0;

        const occupiedSeconds = computeOccupiedSeconds(
            this.data.availability.total_seconds,
            this.data.availability.available_seconds
        );

        if (this.data.availability.total_seconds > 0) {
            percentage = (occupiedSeconds / this.data.availability.total_seconds) * 100;
        }

        this.occupancy = {
            occupied_time: occupiedSeconds,
            occupied_percentage: Math.round(percentage),
            total_time: this.data.availability.total_seconds,
        };
        this.unit = this.data.face.type_element === 'static' ? 'd' : 's';
    }

    public closeDialog(): void {
        this.matDialogRef.close();
    }

    private getCampaignFaces(): void {
        this.loading = true;

        this.campaignFacesService
            .getCampaignsUnitsFaces({
                fields: ['campaign', 'advertiser', 'created_at'],
                faces: [this.data.face.id],
                campaign_date: Dates.format(startOfDay(this.data.date), DateFormat.DATE_01),
                sort: { created_at: SortDirection.DESC },
                paginate: false,
            })
            .subscribe((response) => {
                this.campaigns = response.data.map((campaignFace) => {
                    this.advertisersIds.add(campaignFace.advertiser.id);

                    return {
                        ...campaignFace.campaign,
                        advertiser: campaignFace.advertiser,
                    };
                });

                this.loading = false;

                setTimeout(() => {
                    this.getFaceArts();
                    if (this.accordion) {
                        this.accordion.openAll();
                    }
                });
            });
    }

    private getFaceArts(): void {
        if (this.campaigns.length === 0) return;
        this.campaignDistributionService
            .getAll({
                fields: ['campaign', 'art', 'duration'],
                sort: { created_at: SortDirection.DESC },
                paginate: false,
                units_faces: this.data.face.id,
                date: Dates.format(startOfDay(this.data.date), DateFormat.DATE_01),
            })
            .subscribe((response) => {
                response.data.forEach((campaignFaceArt) => {
                    if (!campaignFaceArt.campaign || !campaignFaceArt.art) return;
                    this.artsCounter++;
                    setInMapArray(this.campaignArtsMap, campaignFaceArt.campaign.id, campaignFaceArt);
                });

                this.campaigns.forEach((campaign) => {
                    if (this.campaignArtsMap.has(campaign.id)) return;

                    this.campaignArtsMap.set(campaign.id, []);
                });
            });
    }

    public onOpenExpansionPanel(campaignId: number): void {
        if (this.campaignArtsMap.has(campaignId)) return;
    }

    public getCampaignRange(startDate: string, endDate: string): string {
        return Dates.formatRange(
            {
                start: new Date(Dates.startOrEnd('start', startDate)),
                end: new Date(Dates.startOrEnd('end', endDate)),
            },
            true
        );
    }

    private viewPlaylist(): void {
        if (!this.data.date || !this.data.face || this.data.face.type_element === 'static') return;
        this.matDialogRef.close();

        this.router.navigate(['/cms/availability/playlist'], {
            queryParams: {
                date: Dates.format(startOfDay(this.data.date), DateFormat.DATE_01),
                face_id: this.data.face.id,
            },
        });
    }

    public getQueryParams(date: Date, faceId: number): { date: string; face_id: number } {
        return {
            date: Dates.format(startOfDay(date), DateFormat.DATE_01),
            face_id: faceId,
        };
    }

    public openGroupedArts(art: CampaignArt): void {
        if (art.art.type !== FileTypes.sequence && art.art.type !== FileTypes.carousel) return;
        this.matDialog
            .open(ArtTypesDialogComponent, {
                maxWidth: '900px',
                width: '100%',
                maxHeight: '90vh',
                data: {
                    art: art.art,
                    editable: false,
                    type: 'art',
                },
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((reload: boolean) => {
                if (!reload) return;
            });
    }
}
