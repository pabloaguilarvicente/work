import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSliderModule } from '@angular/material/slider';
import { ActivatedRoute, Router } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Configuration } from '@modules/admin/apps/screen/settings/licences/licence.model';
import { SettingsService } from '@modules/admin/apps/screen/settings/settings/settings.service';
import { TranslateModule } from '@ngx-translate/core';
import { CancelationService } from '@shared/services/cancelation.service';

@Component({
    selector: 'app-settings-details',
    templateUrl: './settings-details.component.html',
    imports: [
        ReactiveFormsModule,
        MatButtonModule,
        MatFormFieldModule,
        MatSliderModule,
        MatSlideToggleModule,
        MatProgressSpinnerModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
    ],
})
export class SettingsDetailsComponent {
    public formGroup!: FormGroup;
    public id?: number;
    public isLoading = false;
    public settingName = '';

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private settingsService: SettingsService,
        private cancelationService: CancelationService
    ) {
        this.initForm();

        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getSettingDetails();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            minutes_tba: new FormControl('00', [Validators.min(0), Validators.max(59)]),
            seconds_tba: new FormControl('00', [Validators.min(10), Validators.max(59)]),
            minutes_at: new FormControl('00', [Validators.min(0), Validators.max(59), Validators.maxLength(2)]),
            seconds_at: new FormControl('00', [Validators.min(10), Validators.max(59), Validators.maxLength(2)]),
            alarm_percentage: new FormControl(0, [Validators.required, Validators.min(0), Validators.max(100)]),
            alarm_sensitivity: new FormControl(0, [Validators.required, Validators.min(0), Validators.max(100)]),
            enabled: new FormControl<boolean>(false, Validators.required),
        });

        this.formGroup.get('minutes_at')?.valueChanges.subscribe((value) => {
            if (value > 0) {
                this.formGroup.get('seconds_at')?.setValidators([Validators.min(0), Validators.max(59)]);
            } else {
                this.formGroup.get('seconds_at')?.setValidators([Validators.min(10), Validators.max(59)]);
            }
            this.formGroup.get('seconds_at')?.updateValueAndValidity();
        });

        this.formGroup.get('minutes_tba')?.valueChanges.subscribe((value) => {
            if (value > 0) {
                this.formGroup.get('seconds_tba')?.setValidators([Validators.min(0), Validators.max(59)]);
            } else {
                this.formGroup.get('seconds_tba')?.setValidators([Validators.min(10), Validators.max(59)]);
            }
            this.formGroup.get('seconds_tba')?.updateValueAndValidity();
        });
    }

    private getSettingDetails(): void {
        if (!this.id) return;
        this.formGroup.disable();
        this.settingsService.getSettingDetails<Configuration>(this.id).subscribe({
            next: (response) => {
                this.settingName = response.data.name;
                const minutes_tba = Math.floor(response.data.time_between_alarms / 60);
                const seconds_tba = response.data.time_between_alarms % 60;
                const minutes_at = Math.floor(response.data.alarm_time / 60);
                const seconds_at = response.data.alarm_time % 60;
                const settings = {
                    ...response.data,
                    minutes_tba: (minutes_tba < 10 ? '0' : '') + minutes_tba.toString(),
                    seconds_tba: (seconds_tba < 10 ? '0' : '') + seconds_tba.toString(),
                    minutes_at: (minutes_at < 10 ? '0' : '') + minutes_at.toString(),
                    seconds_at: (seconds_at < 10 ? '0' : '') + seconds_at.toString(),
                };
                this.formGroup.enable();
                this.formGroup.patchValue(settings);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/apps/screen/settings/settings', () => {
                this.getSettingDetails();
            })
            .subscribe((result: boolean) => {
                if (result) this.formGroup.markAsPristine();
            });
    }

    public save(): void {
        if (this.isLoading || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }

        const formValue = this.formGroup.value;
        this.formGroup.disable();

        const setting = {
            ...formValue,
            time_between_alarms: Number(formValue.minutes_tba) * 60 + Number(formValue.seconds_tba),
            alarm_time: Number(formValue.minutes_at) * 60 + Number(formValue.seconds_at),
        };

        this.isLoading = true;
        if (this.id) {
            this.settingsService.updateSetting<Configuration>(this.id, setting).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.markAsPristine();
                    this.formGroup.enable();
                    this.isLoading = false;
                },
            });
        } else {
            this.settingsService.createSetting<Configuration>(setting).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.router.navigate(['/apps/screen/settings/settings']);
                    this.isLoading = false;
                },
            });
        }
    }

    public parseTime(time: Event, type: string): void {
        const { value } = time.target as HTMLInputElement;
        if (value.length === 1) {
            this.formGroup.get(type)?.setValue('0' + value);
            this.formGroup.markAsDirty();
        }

        if (Number(value) > 59) {
            this.formGroup.get(type)?.setValue('59');
            this.formGroup.markAsDirty();
        }
    }

    public verifyTime(event: KeyboardEvent, type: string): void {
        if (event.key === 'ArrowUp') {
            const value = Number(this.formGroup.get(type)?.value) + 1;
            if (value > 59) {
                this.formGroup.get(type)?.setValue('00');
                this.formGroup.markAsDirty();
                return;
            }
            if (value < 10) {
                this.formGroup.get(type)?.setValue('0' + value);
                this.formGroup.markAsDirty();
            } else {
                this.formGroup.get(type)?.setValue(value.toString());
                this.formGroup.markAsDirty();
            }
            return;
        }

        if (event.key === 'ArrowDown') {
            const value = Number(this.formGroup.get(type)?.value) - 1;
            if (value < 0) {
                this.formGroup.get(type)?.setValue('59');
                this.formGroup.markAsDirty();
                return;
            }
            if (value < 10) {
                this.formGroup.get(type)?.setValue('0' + value);
                this.formGroup.markAsDirty();
            } else {
                this.formGroup.get(type)?.setValue(value.toString());
                this.formGroup.markAsDirty();
            }
            return;
        }
    }
}
