import { Component } from '@angular/core';

@Component({
    selector: 'viooh-svg',
    standalone: true,
    template: `
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
            <path
                class="fill-inherit"
                fill="#00B6FE"
                d="M393.13,54Q482.86,164.4,572.3,274.46c24.87,30.61,49.23,61.68,74.87,91.64,9.56,11.18,11.61,18.83,2.21,32Q528.8,566.37,409.9,735.88c-8.8,12.54-12.62,14.24-22.29.6q-117.74-166-236.78-331c-6-8.37-9.56-14.76-2.07-24.82Q268.07,220.16,386.69,59.17C388,57.36,390.29,56.23,393.13,54Z"
            />
        </svg>
    `,
})
export class VioohSVGComponent {}
