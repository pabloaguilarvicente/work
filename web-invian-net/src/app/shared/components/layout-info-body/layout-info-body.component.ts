/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgTemplateOutlet } from '@angular/common';
import { Component, Input, OnInit, TemplateRef } from '@angular/core';

@Component({
    selector: 'app-layout-info-body',
    templateUrl: './layout-info-body.component.html',
    imports: [NgTemplateOutlet],
})
export class LayoutInfoBodyComponent implements OnInit {
    @Input() template!: TemplateRef<any>;
    @Input() templateData: any;

    public ctx!: { templateData: any };

    ngOnInit(): void {
        this.ctx = { templateData: this.templateData };
    }
}
