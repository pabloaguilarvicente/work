import { Injectable } from '@angular/core';
import { Instruction } from '@modules/admin/settings/general/instructions/instructions.model';
import { TemplateInstructions } from '@modules/admin/settings/general/templates/instructions.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PopWOInstructionsService {
    private _instructions = new Subject<Instruction[]>();
    private _templateInstruction = new Subject<TemplateInstructions[]>();
    private _selectedInstructions = new Subject<Map<string, boolean>>();
    private _selectedTemplateInstructions = new Subject<Map<string, TemplateInstructions>>();

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get instructions$(): Observable<Instruction[]> {
        return this._instructions.asObservable();
    }

    set instructions(data: Instruction[]) {
        this._instructions.next(data);
    }

    get templateInstructions$(): Observable<TemplateInstructions[]> {
        return this._templateInstruction.asObservable();
    }

    set templateInstructions(data: TemplateInstructions[]) {
        this._templateInstruction.next(data);
    }

    get selectedInstructions$(): Observable<Map<string, boolean>> {
        return this._selectedInstructions.asObservable();
    }

    set selectedInstructions(data: Map<string, boolean>) {
        this._selectedInstructions.next(data);
    }

    get selectedTemplateInstructions$(): Observable<Map<string, TemplateInstructions>> {
        return this._selectedTemplateInstructions.asObservable();
    }

    set selectedTemplateInstructions(data: Map<string, TemplateInstructions>) {
        this._selectedTemplateInstructions.next(data);
    }
}
