import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { fuseAnimations } from '@fuse/animations';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { AssignedComponent } from '@modules/nucleooh/campaigns/campaigns-elements/faces/assigned/assigned.component';
import { Campaign, CampaignFaceSettings, NucleoohStepTab } from '@modules/nucleooh/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';

@Component({
    selector: 'campaigns-faces',
    templateUrl: './faces.component.html',
    animations: [fuseAnimations],
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianSearchOptionComponent,
        AssignedComponent,
    ],
})
export class FacesComponent {
    @Input() campaign: Campaign | null = null;
    @Input() mode: 'create' | 'update' = 'update';
    @Output() fullfilled = new EventEmitter<NucleoohStepTab>();

    public assignedLength = 0;
    public loading = false;
    public params: QueryParams = {};
    public viewMode: 'map' | 'grid' | 'list' = 'list';

    public faceSettings: CampaignFaceSettings = {
        editable: false,
        selectable_faces: '1',
    };

    /**
     * Constructor
     */
    constructor(public pageSizeService: PageSizeService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public emitFullfilled() {
        this.fullfilled.emit({
            resultLength: this.assignedLength,
            index: 'faces',
        });
    }

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        this.params = {
            ...this.params,
            contains: {
                fields: ['unit.name'],
                text: value,
            },
        };
    }
}
