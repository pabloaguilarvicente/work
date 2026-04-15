/**
 *
 * @returns type Promise
 */
export function getDetectAdBlock(): Promise<boolean> {
    return new Promise((resolve) => {
        //create a iframe. Append the iframe to the body. And then after 100ms check if their offsetHeight, display or visibility is set such a way that user cannot see them.
        //In the URL use the words specific to advertising so that Adblock can do string matching.
        const iframe = document.createElement('iframe');
        iframe.height = '0px';
        iframe.width = '0px';
        iframe.id = 'ads-text-iframe';
        iframe.src = 'https://static.ads-twitter.com/uwt.js';

        document.body.appendChild(iframe);

        setTimeout(() => {
            const iframe = document.getElementById('ads-text-iframe') as HTMLElement;

            if (
                iframe.style.display === 'none' ||
                iframe.style.display === 'hidden' ||
                iframe.style.visibility === 'hidden' ||
                iframe.offsetHeight === 0
            ) {
                iframe.remove();
                resolve(true);
            } else {
                iframe.remove();
                resolve(false);
            }
        }, 100);
    });
}
