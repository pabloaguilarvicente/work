import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { Ubication } from '@invian/components/google-map/google-map.model';
import { InvianGoogleMapComponent } from '@invian/components/google-map/invian-google-map/google-map.component';

@Component({
    selector: 'app-location-dialog',
    templateUrl: './google-map-dialog.component.html',
    imports: [MatDialogModule, InvianGoogleMapComponent],
})
export class InvianGoogleMapDialogComponent {
    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: Ubication) {}
}
