/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'invian-street-view',
    templateUrl: './invian-street-view-dialog.component.html',
    imports: [MatButtonModule, MatIconModule, MatDialogModule, TranslateModule],
})
export class InvianStreetViewDialogComponent implements OnInit {
    @ViewChild('streetView', { static: true }) streetView: any;
    marker;
    streetViewObject?: google.maps.StreetViewPanorama;

    constructor(
        private matDialogRef: MatDialogRef<InvianStreetViewDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.marker = data;
    }

    ngOnInit(): void {
        this.streetViewer();
    }

    streetViewer(): void {
        this.streetViewObject = new google.maps.StreetViewPanorama(this.streetView.nativeElement, {
            position: { lat: this.marker.position.lat(), lng: this.marker.position.lng() },
            pov: {
                heading: 34,
                pitch: 10,
            },
            clickToGo: false,
            disableDefaultUI: true,
            scrollwheel: true,
            addressControl: false,
            linksControl: false,
            panControlOptions: {
                position: google.maps.ControlPosition.RIGHT_CENTER,
            },
            addressControlOptions: {
                position: google.maps.ControlPosition.BOTTOM_CENTER,
            },
        });
    }

    closeDialog(): void {
        this.matDialogRef.close();
    }
}
