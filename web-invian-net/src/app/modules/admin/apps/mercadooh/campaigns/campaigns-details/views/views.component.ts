/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { InvianPreviewArtInFaceComponent } from '@invian/components/preview-art-in-face/preview-art-in-face.component';
import { MercadoohService } from '@modules/admin/apps/mercadooh/mercadooh.service';
import { setParams } from '@shared/functions/set-params';
import { QueryParams } from '@shared/models/query-params';

@Component({
    selector: 'campaign-views',
    templateUrl: './views.component.html',
    imports: [InvianPreviewArtInFaceComponent],
})
export class ViewsComponent {
    public loading = true;
    public licencesArts: any[] = [];
    private campaignId?: number;

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private mercadoohService: MercadoohService
    ) {
        this.activatedRoute.params.subscribe((params) => {
            this.campaignId = parseInt(params['id']);
            this.getLicenceArts();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(params?: QueryParams): QueryParams {
        const defaultParams = {
            fields: ['id', 'campaign.art', 'campaign.licence'],
            status: ['pending', 'approved', 'rejected'],
            mercadooh_campaigns: this.campaignId,
        };
        return setParams(defaultParams, params);
    }

    private getLicenceArts(): void {
        this.loading = true;
        this.mercadoohService.getLicencesArts(this.getParams()).subscribe({
            next: (response) => {
                this.licencesArts = response.data;
                this.loading = false;
            },
        });
    }

    private humanDuration(seconds: number): string {
        const number = Number(seconds);

        const [_hours, _minutes, _seconds] = [
            Math.floor(number / 3600),
            Math.floor((number % 3600) / 60),
            Math.floor((number % 3600) % 60),
        ];

        return [
            _hours > 0 ? _hours + (_hours === 1 ? ' hr ' : ' hrs ') : '',
            _minutes > 0 ? _minutes + (_minutes === 1 ? ' min ' : ' mins ') : '',
            _seconds > 0 ? _seconds + (_seconds === 1 ? ' seg ' : ' segs ') : '',
        ].join('');
    }
}
