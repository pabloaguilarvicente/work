/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { DecimalPipe, KeyValuePipe, UpperCasePipe } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { HealthUnitsService } from '@modules/admin/apps/health/monitoring/monitoring.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subject, finalize } from 'rxjs';

@Component({
    selector: 'health-units-basic-info',
    templateUrl: './basic-info.component.html',
    imports: [
        UpperCasePipe,
        KeyValuePipe,
        DecimalPipe,
        MatIconModule,
        MatTooltipModule,
        MatButtonModule,
        TranslateModule,
        InvianCallbackPipe,
    ],
})
export class BasicInfoComponent implements OnDestroy {
    public unitDevice?: any;
    private onDestroy = new Subject<void>();

    /**
     * constructor
     */
    constructor(
        private healthUnitsService: HealthUnitsService,
        private invianMessages: InvianMessagesService,
        private clipboard: Clipboard,
        private translateService: TranslateService
    ) {
        this.healthUnitsService.onSetUnitDevice.subscribe((unitDevice) => {
            if (unitDevice) {
                this.unitDevice = unitDevice;
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public number(event: any) {
        return Number(event);
    }

    public onCopyDevice(data: any): void {
        this.translateService
            .get([
                'unit.label',
                'device.label',
                'name.label',
                'os.label',
                'proccesor.label',
                'disk.label',
                'system.label',
                'monitors.label',
            ])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                let extra = '';
                if (data.details?.disks) {
                    for (const [key, value] of Object.entries(data.details.disks) as [string, number][]) {
                        const diskLabel = resp['disk.label'];
                        const diskValue = (value / 1073741824).toFixed(2);
                        extra += `\n${diskLabel} ${key}: ${diskValue} Gb`;
                    }
                }
                const message =
                    `*${resp['unit.label']}*\n` +
                    `${resp['name.label']}: ${data.unit?.name || '-'}\n` +
                    `*${resp['device.label']}*\n` +
                    `${resp['name.label']}: ${data.device?.name || '-'}\n` +
                    `${resp['os.label']}: ${data.details?.operation_system || '-'}\n` +
                    `${resp['proccesor.label']}: ${data.details?.processor || '-'}\n` +
                    `Antivirus: ${data.details?.antivirus || '-'}\n` +
                    `CPU: ${data.details?.cpu ? (data.details?.cpu / 1000000000).toFixed(2) + ' Ghz' : '- Ghz'}\n` +
                    `RAM: ${data.details?.ram ? (data.details?.ram / 1073741824).toFixed(2) + ' Gb' : '- Gb'}` +
                    extra +
                    `\n*${resp['system.label']}*\n` +
                    `${resp['monitors.label']}: ${data?.details?.monitors_number || '0'}`;
                this.clipboard.copy(message);
            });
    }
}
