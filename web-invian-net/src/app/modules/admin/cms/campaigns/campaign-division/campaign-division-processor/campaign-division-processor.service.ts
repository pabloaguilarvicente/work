/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Process } from '@modules/admin/cms/campaigns/campaign-division/campaign-division-processor/campaign-division-processor.model';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { removeNulls } from '@shared/functions/remove-nulls';
import { SortDirection } from '@shared/models/query-params';
import { get } from 'lodash-es';
import { catchError, concat, concatMap, map, Observable, of, tap } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CampaignDivisionProcessorService {
    /**
     * Constructor
     */
    constructor(
        private campaignsService: CampaignsService,
        private campaignsArtsService: CampaignsArtsService,
        private campaignsFacesService: CampaignsFacesService,
        private campaignsDistributionService: CampaignsDistributionService
    ) {}

    // --------------------------------------------------------------------------------------------
    // @ Process execution methods
    // --------------------------------------------------------------------------------------------

    /**
     * Executes a series of processes sequentially.
     */
    executeProcesses(
        processes: Process[],
        processCallback: (process: Process) => Observable<any>,
        onComplete: () => void
    ): void {
        const observables: Observable<any>[] = [];

        processes.forEach((process) => {
            if (process.status === 'success') return;

            const observable = processCallback(process).pipe(
                tap({
                    next: (response: any) => {
                        process.status = 'success';
                        process.result = response;
                    },
                    error: (error: HttpErrorResponse) => {
                        process.status = 'error';
                        process.result = error;
                    },
                }),
                catchError((error) => of(error))
            );

            observables.push(observable);
        });

        // Si no hay observables, llamamos a onComplete directamente
        if (observables.length === 0) {
            onComplete();
            return;
        }

        concat(...observables).subscribe({
            complete: () => {
                // Una vez que todos los procesos se han completado, llamamos a onComplete
                onComplete();
            },
        });
    }

    // --------------------------------------------------------------------------------------------
    // @ Process methods
    // --------------------------------------------------------------------------------------------

    /**
     * Campaign update process with the provided campaign and process data.
     */
    updateCampaignProcess(campaign: any, process: Process): Observable<any> {
        const params = {
            name: campaign.name,
            description: campaign.description,
            amount: campaign.amount,
            start_date: campaign.start_date,
            finish_date: campaign.finish_date,
        };

        return this.campaignsService.updateCampaign(process.reference.id, params);
    }

    /**
     * Creates a new campaign process with the provided campaign and process data.
     */
    createCampaignProcess(campaign: any, process: Process): Observable<any> {
        const params = {
            name: campaign.name,
            start_date: campaign.start_date,
            finish_date: campaign.finish_date,
            amount: campaign.amount,
            description: campaign.description,
            advertisers_id: process.reference.advertiser.id,
            types_operations_id: process.reference.operation.id,
            responsable: process.reference.responsable.id,
            contract_code: process.reference.contract_code,
        };

        return this.campaignsService.addCampaign(removeNulls(params));
    }

    /**
     * Deletes the distribution process.
     */
    deleteDistributionProcess(process: Process): Observable<any> {
        return this.campaignsDistributionService.delete(process.reference.id);
    }

    /**
     * Deletes the art process.
     */
    deleteArtProcess(process: Process): Observable<any> {
        return this.campaignsArtsService.delete(process.reference.id);
    }

    /**
     * Deletes the face process.
     */
    deleteFaceProcess(process: Process): Observable<any> {
        return this.campaignsFacesService.deleteCampaignsUnitsFaces(process.reference.id);
    }

    /**
     * Art creation process
     */
    createArtProcess(campaignId: number, process: Process): Observable<any> {
        const params = {
            arts_id: process.reference.art.id,
            campaigns_id: campaignId,
            generate_dates: true,
            verify_campaigns_dates_conflict: false,
            assign_faces: false,
        };

        return this.campaignsArtsService.create(params).pipe(
            concatMap((firstResponse: any) => {
                const secondParams = {
                    fields: ['id'],
                    sort: { id: SortDirection.DESC },
                    paginate: false,
                    campaigns_arts: firstResponse.data.id,
                };

                return this.campaignsService.getArtDates(secondParams).pipe(
                    map((secondResponse: any) => {
                        firstResponse.data.campaigns_arts_dates_id = get(secondResponse, 'data[0].id', null);
                        return firstResponse;
                    })
                );
            })
        );
    }

    /**
     * Face creation process
     */
    createFaceProcess(campaignId: number, process: Process): Observable<any> {
        const params = {
            units_faces_id: process.reference.face.id,
            distribution_types_id: process.reference.distribution.id,
            campaigns_id: campaignId,
        };

        return this.campaignsFacesService.addCampaignsUnitsFaces(params);
    }

    /**
     * Distribution creation process
     */
    createDistributionProcess(artProcess: any, faceProcess: any, process: Process): Observable<any> {
        const sale_value = process.reference.sale_value === 0 ? 1 : process.reference.sale_value;

        const params = {
            campaigns_arts_dates_id: artProcess.result.data.campaigns_arts_dates_id,
            campaigns_units_faces_id: faceProcess.result.data.id,
            sale_value: sale_value,
            auto_adjust: process.reference.auto_adjust,
        };

        return this.campaignsDistributionService.create(params);
    }

    /**
     * Report creation process
     */
    createReportProcess(campaignId: number, process: Process): Observable<any> {
        const formData = new FormData();
        formData.append('file', process.reference.file);
        formData.append('name', process.reference.name);
        formData.append('captured_at', process.reference.captured_at);
        formData.append('campaign_id', campaignId.toString());

        return this.campaignsService.uploadReport(formData);
    }
}
