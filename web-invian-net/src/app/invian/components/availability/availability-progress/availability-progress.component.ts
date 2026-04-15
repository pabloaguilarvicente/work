import { NgClass } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianAvailabilityChartDialogComponent } from '@invian/components/availability/availability-chart/availability-chart.component';
import {
    AvailabilityType,
    FaceAvailability,
    computeAvailabilityPercentage,
} from '@invian/components/availability/availability-progress/availability.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'invian-availability-progress',
    templateUrl: './availability-progress.component.html',
    imports: [NgClass, MatButtonModule, MatTooltipModule, TranslateModule],
})
export class InvianAvailabilityProgressComponent implements OnChanges {
    public availablePercentage = 0;

    @Input() availability: FaceAvailability[] = [];
    @Input() displayMode: 'percentage' | 'withoutPercentage' = 'percentage';

    /**
     * Face settings to calculate the average reproduction per day
     * @remarks This property required the data:
     *  id: Face id,
     *  type_face: Type face,
     *  unit: Face unit,
     *  type_element: Face type element,
     *  type_unit: Face type unit,
     *  created_at: Face created at,
     */
    @Input() face?: Partial<Face>;
    @Input() startDate?: string;
    @Input() endDate?: string;
    @Input() tag?: string;
    @Input() module?: PlatformRole = 'media_owner';
    @Input() availabilityType?: AvailabilityType = AvailabilityType.PARTIAL;
    @Input() faceSaleType: FaceSaleType = FaceSaleType.IMPRESSION;

    /**
     * Constructor
     */
    constructor(private matDialog: MatDialog) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['availability']?.currentValue) {
            this.availablePercentage = computeAvailabilityPercentage(changes['availability']?.currentValue);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public openDialogToSeeFaceAvailability(): void {
        if (this.displayMode === 'withoutPercentage') return;
        if (!this.availability || !this.startDate || !this.endDate || !this.face) return;

        this.matDialog.open(InvianAvailabilityChartDialogComponent, {
            data: {
                face: this.face,
                availability: this.availability,
                startDate: this.startDate,
                endDate: this.endDate,
                tag: this.tag,
                faceSaleType: this.faceSaleType,
                module: this.module,
            },
            width: '100%',
            maxWidth: '800px',
            autoFocus: false,
        });
    }
}
