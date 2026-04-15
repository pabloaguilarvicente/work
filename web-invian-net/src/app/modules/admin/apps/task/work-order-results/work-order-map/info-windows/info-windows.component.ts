/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, Output, TemplateRef, ViewChild } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { TranslateModule } from '@ngx-translate/core';
import { NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'app-info-windows',
    templateUrl: './info-windows.component.html',
    styleUrls: ['./info-windows.component.scss'],
    imports: [
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        NgApexchartsModule,
        InvianDatesPipe,
    ],
})
export class InfoWindowsComponent {
    @ViewChild('template', { static: true }) template?: TemplateRef<any>;
    @Output() selectMarker = new EventEmitter<any>();

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onSelectMarker(marker: any, order: any): void {
        const value = {
            marker: marker,
            order: order,
        };

        this.selectMarker.emit(value);
    }
}
