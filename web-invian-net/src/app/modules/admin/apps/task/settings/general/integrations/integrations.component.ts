/* eslint-disable @typescript-eslint/no-explicit-any */
import { AfterViewInit, Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianCapitalizePipe } from '@invian/pipes/capitalize/capitalize.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Activity, ViiaTaskSettings } from '@modules/admin/apps/task/settings/general/general.model';
import { GeneralSettingsTaskService } from '@modules/admin/apps/task/settings/general/general.service';
import { Instruction } from '@modules/admin/settings/general/instructions/instructions.model';
import { InstructionsService } from '@modules/admin/settings/general/instructions/instructions.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { get, set } from 'lodash-es';

@Component({
    selector: 'app-integrations',
    templateUrl: './integrations.component.html',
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
        MatSlideToggleModule,
        MatSelectModule,
        TranslateModule,
        InvianCapitalizePipe,
    ],
})
export class IntegrationsComponent implements OnInit, AfterViewInit {
    private settings?: ViiaTaskSettings;
    public formGroup!: FormGroup;
    public instructions: Instruction[] = [];
    public boardIntructions = ['installation', 'verification', 'uninstallation'];
    public activities: Activity[] = [];

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private viiaTaskService: GeneralSettingsTaskService,
        private instructionsService: InstructionsService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getPoPInstructions();
        this.getBoardInstructions();
        this.getActivities();
    }

    ngAfterViewInit(): void {
        setTimeout(() => {
            this.getSettings();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            pop_integrations: new FormGroup({}),
            board_integrations: new FormGroup({}),
        });
    }

    private getPoPInstructions(): void {
        const params = {
            sort: { ['id']: SortDirection.DESC },
        };
        this.instructionsService.getAll(params).subscribe({
            next: (response) => {
                this.instructions = response.data;
                this.instructions.forEach((each) => {
                    (this.formControls['pop_integrations'] as FormGroup).addControl(
                        each.id.toString(),
                        new FormControl()
                    );
                });
            },
        });
    }

    private getBoardInstructions(): void {
        this.boardIntructions.forEach((each) => {
            (this.formControls['board_integrations'] as FormGroup).addControl(each, new FormControl());
        });
    }

    private getActivities(): void {
        const params = {
            sort: { ['name']: SortDirection.DESC },
            paginate: false,
            types: ['pop'],
        };
        this.viiaTaskService.getActivities<Activity[]>(params).subscribe({
            next: (response) => {
                this.activities = response.data;
            },
        });
    }

    private setSettings(): void {
        if (!this.settings) {
            return;
        }

        if (get(this.settings, 'options.integrations.pop')) {
            this.settings.options.integrations['pop'].forEach((each: any) => {
                (this.formControls['pop_integrations'] as FormGroup)
                    .get(each.instructions_id.toString())
                    ?.setValue(each.activities_id);
            });
        }

        if (get(this.settings, 'options.integrations.board')) {
            Object.keys(this.settings.options.integrations['board']).forEach((key) => {
                const value = this.settings!.options.integrations['board'][key.toString()];
                (this.formControls['board_integrations'] as FormGroup).get(key)?.setValue(value);
            });
        }

        this.formGroup.enable();
        this.formGroup.markAsPristine();
    }

    private updateSetting(): void {
        this.formGroup.disable();

        if (!this.settings) {
            return;
        }

        const pop_integrations = this.formControls['pop_integrations'].value;
        const pop = [];

        for (const key in pop_integrations) {
            if (pop_integrations[key]) {
                pop.push({
                    instructions_id: parseInt(key),
                    activities_id: pop_integrations[key],
                });
            }
        }

        this.settings = set(this.settings, 'options.integrations.pop', pop);

        const board_integrations = this.formGroup.controls['board_integrations'].value;

        this.settings = set(this.settings, 'options.integrations.board', board_integrations);

        const params = {
            options: this.settings.options,
        };

        this.viiaTaskService.updateSettings<ViiaTaskSettings>(this.settings.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getSettings();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private get formControls() {
        return this.formGroup.controls;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSettings(): void {
        this.viiaTaskService.getSettings<ViiaTaskSettings[]>().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    this.settings = response.data[0];

                    this.setSettings();
                }
            },
        });
    }

    public submit(): void {
        trimForm(this.formGroup);
        this.updateSetting();
    }

    public instructionAvailable(activityId: number, instructionId: number): boolean {
        const pop_integrations = this.formControls['pop_integrations'].value;

        for (const key in pop_integrations) {
            if (pop_integrations[key] === activityId && parseInt(key) !== instructionId) {
                return true;
            }
        }

        return false;
    }
}
