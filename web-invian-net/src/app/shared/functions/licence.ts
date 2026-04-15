/* eslint-disable @typescript-eslint/no-explicit-any */
import { Inject, inject, Injectable } from '@angular/core';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

interface GeneralLicence {
    id: number;
    visible: boolean;
    enabled: boolean;
}

interface GeneralLicenceService {
    editLicence(id: number, params: any): Observable<ResponseI<any>>;
}

@Injectable({
    providedIn: 'root',
})
export class InvianLicence<T extends GeneralLicence> {
    private _invianConfirmation = inject(InvianConfirmationService);
    private _invianMessages = inject(InvianMessagesService);

    public loading = {
        unassigned: new Map<number, boolean>(),
        assigned: new Map<number, boolean>(),
    };

    public update = {
        unassigned: new Subject<void>(),
        assigned: new Subject<void>(),
    };

    /**
     * Constructor
     */
    constructor(@Inject('serviceToken') private _licenceService: GeneralLicenceService) {
        this._licenceService = _licenceService;
    }

    /**
     * Toggle the visibility of a face
     * @param data: Licence - The face whose visibility will be toggled
     */
    public toggleVisibility(data: T): void {
        // When the face is hidden, it will be visible
        if (!data.visible) {
            this.editLicenceValues(data.id, { visible: !data.visible });
            return;
        }

        //When the face is visible, it will be hidden
        this._invianConfirmation
            .hideLicence()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.editLicenceValues(data.id, { visible: !data.visible });
                }
            });
    }

    /**
     * Toggle the disponibility of a face
     * @param data: Licence - The face whose disponibility will be toggled
     */
    public toggleDisponibility(data: T): void {
        // When the face is disabled, it will be enabled
        if (!data.enabled) {
            this.editLicenceValues(data.id, { enabled: !data.enabled });
            return;
        }

        //When the face is enabled, it will be disabled
        this._invianConfirmation
            .disableLicence()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.editLicenceValues(data.id, { enabled: !data.enabled });
                }
            });
    }

    /**
     * Change the values of a face according to the parameters
     * @param id: number - The id of the face whose values will be changed
     * @param params: any - The parameters that will be changed
     */
    public editLicenceValues(id: number, params: any): void {
        this.loading.assigned.set(id, true);
        this._licenceService.editLicence(id, params).subscribe({
            next: (response) => {
                this._invianMessages.success(response.message);
                this.loading.assigned.set(id, false);
                this.update.assigned.next();
            },
            error: () => {
                this.loading.assigned.set(id, false);
            },
        });
    }
}
