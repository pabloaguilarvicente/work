/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { Files } from '@invian/components/media-files/media-files.models';
import {
    FilesUploaded,
    FormDataUpload,
    ListenerUpload,
    ProcessStatus,
} from '@invian/services/uploading-list/uploading-list.model';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import { ChildrenArt, GroupedArtInput } from '@modules/admin/cms/arts/arts.model';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { UploadArtResponse } from '@modules/admin/cms/campaigns/campaigns.models';
import { UploadArtDialogResponse } from '@shared/components/dialogs/upload-art-dialog/upload-art-dialog.component';
import { setInMapArray } from '@shared/functions/map-process';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { ResponseI } from '@shared/models/response.models';
import { set } from 'lodash';
import { Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CampaignArtsUploadingService {
    /**
     * This variable is used to store the ids of the arts that are being added to an existing parent art.
     * Used in the case of adding new arts to and art of type sequence or carousel. After selecting and art, the art id
     * will be stored here, and the will be added to the flow of adding arts to the campaign.
     *
     * @note
     * And existing art is an art that is already uploaded on the application.
     *
     * key: parent id
     * value: array of existing arts id
     */
    private existingArtsAddingToParentArt: Map<number, number[]> = new Map<number, number[]>();

    public listenerUpload: ListenerUpload = {
        subscription: null,
        isDestroyed: false,
        waitingForUpload: false,
        route: this.router.routerState.snapshot.url + '#arts',
    };

    private campaignId?: number;

    constructor(
        private artsService: ArtsService,
        private invianUploadingService: InvianUploadingService,
        private router: Router,
        private campaignsArtsService: CampaignsArtsService
    ) {}

    private clear(): void {
        this.listenerUpload = {
            subscription: null,
            isDestroyed: false,
            waitingForUpload: false,
            route: this.router.routerState.snapshot.url + '#arts',
        };
    }

    public getParentId(formGroup?: FormGroup): Observable<number | null> {
        if (!formGroup?.get('type') || formGroup?.get('type')?.value === 'simple') {
            return new Observable((observer) => observer.next(null));
        }

        const params = {
            name: formGroup.get('name')?.value,
            type: formGroup.get('type')?.value,
        };
        return this.artsService.createArt(params).pipe(map((response) => response.data.id));
    }

    /**
     * Esta función maneja la respuesta del dialog de carga de arte.
     */
    public handleUploadingResponse(
        response: UploadArtDialogResponse,
        campaignId: number,
        currentArts: CampaignArt[] = [],
        parentArt?: CampaignArt
    ): Observable<any> {
        // Se limpia el listener de carga para evitar conflictos con cargas anteriores.
        this.clear();

        this.campaignId = campaignId;

        if (!response) return throwError(() => new Error('No response from upload art dialog'));

        const { arts, formGroup, existingArts } = response;

        const parentArtExists = Boolean(
            parentArt?.art?.id && currentArts.find((art) => art.art.id === parentArt.art.id)
        );

        // Si existe arte padre, significa que las artes deben agruparse en este arte padre.
        if (parentArt) {
            if (existingArts) {
                this.existingArtsAddingToParentArt.set(parentArt.art.id, existingArts);
            }

            return this.uploadAndGroupChildrenArts(parentArt.art.id, arts, parentArtExists);
        }

        // Si no existe arte padre, significa que las artes deben subirse como artes simples o agruparse en un arte compuesto.
        return this.getParentId(formGroup).pipe(
            switchMap((parentId) => {
                if (existingArts && parentId) {
                    this.existingArtsAddingToParentArt.set(parentId, existingArts);
                }

                return this.uploadAndGroupChildrenArts(parentId, arts, parentArtExists);
            })
        );
    }

    /**
     * Llama al servicio de carga de archivos para cargar las artes y agruparlos si es necesario
     * @param parentArtId : number | null - Id of the parent art
     * @param formGroups : FormGroup[] - Array of form groups with the arts to be uploaded
     */
    private uploadAndGroupChildrenArts(
        parentArtId: number | null,
        formGroups: FormGroup[],
        parentArtExists: boolean
    ): Observable<any> {
        if (formGroups.length === 0) {
            if (!parentArtId || this.existingArtsAddingToParentArt.size === 0) {
                return throwError(() => new Error('No arts to upload'));
            }

            if (parentArtExists) {
                const map = new Map([
                    [parentArtId, this.existingArtsAddingToParentArt.get(parentArtId)!.map((id) => ({ id }))],
                ]);

                return sendObservablesInSequence(this.addMoreArtsTo(map)).pipe(
                    tap(() => (this.existingArtsAddingToParentArt = new Map<number, number[]>()))
                );
            }

            return this.addGroupedArts$(
                parentArtId,
                this.existingArtsAddingToParentArt.get(parentArtId)!.map((id) => ({ id }))
            ).pipe(tap(() => (this.existingArtsAddingToParentArt = new Map<number, number[]>())));
        }

        const formDatas: FormData[] = [];
        formGroups.forEach((artForm: FormGroup) => {
            formDatas.push(this.prepareArtForm(artForm));
        });

        const body: FormDataUpload = {
            route: '/arts',
            formData: formDatas,
            listenerRoute: this.router.routerState.snapshot.url + '#arts',
        };

        if (parentArtId) set(body, 'meta', { parentArtId: parentArtId });

        this.listenerUpload.waitingForUpload = true;
        this.invianUploadingService.uploadFilesNext = body;

        return of(null);
    }

    private prepareArtForm(data: FormGroup): FormData {
        const art = data.value;
        const formData = new FormData();

        formData.append('file', art.file);
        formData.append('name', art.name || Files.getFilename(art.file.name));
        formData.append('duration', art.duration.toString());

        return formData;
    }

    private addMoreArtsTo(
        artsBeingAddedToExistingParent: Map<number, Partial<UploadArtResponse>[]>
    ): Observable<ResponseI<ChildrenArt>>[] {
        const totalRequests$: Observable<ResponseI<ChildrenArt>>[] = [];
        for (const [key, value] of artsBeingAddedToExistingParent) {
            const groupedArts$: Observable<ResponseI<ChildrenArt>>[] = value.map((art) => {
                const body: GroupedArtInput = {
                    parent_arts_id: key,
                    arts_id: art.id!,
                };
                return this.artsService.groupArts(body);
            });

            totalRequests$.push(...groupedArts$);
        }

        return totalRequests$;
    }

    /**
     * Assign the arts to the parent art and then assign the parent art.
     * @param parentId : number - Id of the art of type sequence or carousel
     * @param arts : RequestArtTemporary[] - Array of arts to be grouped and belongs to the parent art
     * @returns Observable<any> - Response of the grouped arts
     */
    private addGroupedArts$(parentId: number, arts: Partial<UploadArtResponse>[]): Observable<any> {
        const groupedArts$: Observable<ResponseI<ChildrenArt>>[] = arts.map((art, index) => {
            const body: GroupedArtInput = {
                parent_arts_id: parentId,
                arts_id: art.id!,
                position: index + 1,
            };
            return this.artsService.groupArts(body);
        });

        return sendObservablesInSequence(groupedArts$).pipe(
            switchMap(() => {
                return this.campaignsArtsService.create({
                    arts_id: parentId,
                    campaigns_id: this.campaignId!,
                    generate_dates: true,
                });
            })
        );
    }

    /**
     * Esta función es una suscripción al observable finalizado de carga.
     * Cuando se cargan archivos, los agrupará por arte principal y los agregará a la campaña.
     * Si el arte principal no existe, se agregará el arte cargado a la campaña como un arte simple.
     * Cuando se agregan todas las artes a la campaña, se asignará el arte compuesto a la campaña y se actualizará la lista de artes.
     */
    public handleFileUploadCompletion(dataSource: CampaignArt[]): Observable<number | null> {
        return this.invianUploadingService.uploadFinished$.pipe(
            switchMap((fileUploaded) => {
                return this.handleFileUpload(fileUploaded, dataSource);
            }),
            tap(() => {
                this.listenerUpload.waitingForUpload = false;
                if (this.listenerUpload.isDestroyed) {
                    this.listenerUpload.subscription?.unsubscribe();
                }
            }),
            catchError((error) => {
                if (error instanceof Error && error.message === 'INVALID_ROUTE') {
                    return of(null);
                } else {
                    this.listenerUpload.waitingForUpload = false;
                    if (this.listenerUpload.isDestroyed) {
                        this.listenerUpload.subscription?.unsubscribe();
                    }
                    return throwError(() => error);
                }
            })
        );
    }

    private handleFileUpload(fileUploaded: FilesUploaded, dataSource: CampaignArt[]): Observable<number> {
        if (!this.listenerUpload.waitingForUpload) return throwError(() => new Error('NO_WAITING_FOR_UPLOAD'));

        if (fileUploaded.id !== this.listenerUpload.route) return throwError(() => new Error('INVALID_ROUTE'));

        if (fileUploaded.filesUpload.every((file) => file.status === 'error')) {
            return throwError(() => new Error(fileUploaded.filesUpload[0].response?.message || 'Error uploading file'));
        }

        if (!fileUploaded || !this.campaignId) {
            return of(0);
        }

        const valuesWithoutParentId: Partial<UploadArtResponse>[] = [];
        const artsGroupedByParentId = new Map<number, Partial<UploadArtResponse>[]>();
        const artsBeingAddedToExistingParent = new Map<number, Partial<UploadArtResponse>[]>();

        fileUploaded.filesUpload.forEach((file) => {
            if (!file.response || file.status !== ProcessStatus.SUCCESS) return;

            const campaignArt: Partial<UploadArtResponse> = file.response.data;

            if (file.meta && file.meta['parentArtId']) {
                const parentArtId = file.meta['parentArtId'] as number;

                if (dataSource.find((art) => art.art.id === parentArtId)) {
                    setInMapArray(artsBeingAddedToExistingParent, parentArtId, campaignArt);
                } else {
                    setInMapArray(artsGroupedByParentId, parentArtId, campaignArt);
                }
            } else {
                valuesWithoutParentId.push(campaignArt);
            }
        });

        // Add existing arts to and carousel or sequence
        if (this.existingArtsAddingToParentArt.size > 0) {
            for (const [parentArtId, existingArts] of this.existingArtsAddingToParentArt) {
                if (dataSource.find((art) => art.art.id === parentArtId)) {
                    artsBeingAddedToExistingParent.set(parentArtId, [
                        ...artsBeingAddedToExistingParent.get(parentArtId)!,
                        ...existingArts.map((id) => ({ id })),
                    ]);
                } else {
                    artsGroupedByParentId.set(parentArtId, [
                        ...artsGroupedByParentId.get(parentArtId)!,
                        ...existingArts.map((id) => ({ id })),
                    ]);
                }
            }

            this.existingArtsAddingToParentArt = new Map<number, number[]>();
        }

        if (artsBeingAddedToExistingParent.size > 0) {
            // If there are arts to be grouped to an existing parent art, group them and then assign the parent art
            return sendObservablesInSequence(this.addMoreArtsTo(artsBeingAddedToExistingParent)).pipe(
                map(() => {
                    return 0;
                })
            );
        }

        if (valuesWithoutParentId.length === 0 && artsGroupedByParentId.size === 0) {
            return of(0);
        }

        // Add simple arts
        const requests$ = valuesWithoutParentId.map((file) => {
            return this.campaignsArtsService.create({
                arts_id: file.id!,
                campaigns_id: this.campaignId!,
                generate_dates: true,
            });
        });

        // Add simple arts to their composite art and then assign the composite art
        if (artsGroupedByParentId.size > 0) {
            for (const [key, value] of artsGroupedByParentId) {
                if (value.length === 0) return of(0);
                requests$.push(this.addGroupedArts$(key, value));
            }
        }

        return sendObservablesInSequence(requests$).pipe(
            tap((responses) => {
                this.listenerUpload.waitingForUpload = false;

                if (this.listenerUpload.isDestroyed) {
                    this.listenerUpload.subscription?.unsubscribe();
                    return;
                }
                this.campaignsArtsService.onCreateArt = responses.map((res) => res.data);
            }),
            map((responses) => responses.length)
        );
    }
}
