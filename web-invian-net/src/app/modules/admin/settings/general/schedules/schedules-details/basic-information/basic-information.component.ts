import { Component, Input, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Schedule } from '@modules/admin/settings/general/schedules/schedules.model';
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { TranslateModule } from '@ngx-translate/core';
import { CancelationService } from '@shared/services/cancelation.service';

@Component({
    selector: 'schedules-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        MatSelectModule,
        MatButtonModule,
        MatProgressSpinnerModule,
    ],
})
export class BasicInformationComponent implements OnInit {
    private schedule?: Schedule;

    @Input() idSchedule: number | null = null;

    public formGroup: FormGroup;
    public pageView: 'creator' | 'editor' = 'editor';
    public sheduleTypes = [
        { id: 'range', name: 'range.label' },
        { id: 'single', name: 'simple.label' },
    ];

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------
    public get formControls() {
        return this.formGroup.controls;
    }

    constructor(
        private invianMessages: InvianMessagesService,
        private schedulesService: SchedulesService,
        private cancelationService: CancelationService
    ) {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [Validators.required, Validators.maxLength(150)]),
            description: new FormControl<string>('', [Validators.maxLength(250)]),
            type: new FormControl<string>('range', Validators.required),
        });
    }

    ngOnInit(): void {
        this.getSchedule();
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.idSchedule), this.formGroup.dirty, '/settings/general/schedules', () => {
                this.getSchedule();
            })
            .subscribe((result: boolean) => {
                if (result) {
                    this.formGroup.markAsPristine();
                }
            });
    }

    public submit(): void {
        const value = this.formGroup.value;
        const schedule = {
            name: value.name,
            description: value.description,
            week_init_day: 'sunday',
            type: value.type,
        } as Schedule;
        this.formGroup.controls['type'].disable();

        if (this.idSchedule) {
            this.updateSchedule(schedule);
        } else {
            this.saveSchedule(schedule);
        }
    }

    private getSchedule(): void {
        if (!this.idSchedule) return;
        this.formGroup.disable();
        this.schedulesService.getSchedule(this.idSchedule).subscribe({
            next: (response) => {
                this.schedule = response.data;
                this.setSchedule();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------
    private saveSchedule(schedule: Schedule): void {
        this.schedulesService.scheduleSave = schedule;
        this.schedule = schedule;
    }

    private setSchedule(): void {
        if (!this.schedule) return;

        this.formGroup.patchValue(this.schedule);
        this.formGroup.markAsPristine();
        this.formGroup.enable();
        this.formGroup.controls['type'].disable();

        this.schedulesService.scheduleSave = this.schedule;
    }

    private updateSchedule(schedule: Schedule): void {
        if (!this.idSchedule) return;
        this.formGroup.disable();
        this.schedulesService.updateSchedule(this.idSchedule, schedule).subscribe({
            next: (response) => {
                this.schedule = response.data;
                this.schedulesService.scheduleSave = this.schedule;

                this.formGroup.enable();
                this.formGroup.markAsPristine();
                this.formGroup.controls['type'].disable();

                this.invianMessages.success(response.message);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }
}
