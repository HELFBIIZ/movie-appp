import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { dismissPlacement } from './learning-fixtures';

export const english =
  'WEBVTT\n\n00:01.000 --> 00:04.000\nWe can try again.\n\n00:06.000 --> 00:09.000\nThe train is here.\n';
export const mongolian =
  'WEBVTT\n\n00:01.000 --> 00:04.000\nБид дахин оролдож болно.\n\n00:06.000 --> 00:09.000\nГалт тэрэг энд байна.\n';

export async function seekMovie(page: Page, seconds: number) {
  await page
    .getByRole('slider', { name: 'Киноны хугацаа', exact: true })
    .evaluate((node: HTMLInputElement, value) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(node, String(value));
      node.dispatchEvent(new Event('input', { bubbles: true }));
    }, seconds);
}

// Exercise the documented protocol using decoded, locally authored video.
// This never supplies a movie stream or serves test media in the product.
export async function cineFixture(page: Page, baseURL: string) {
  await dismissPlacement(page);
  await page.route('**/api/watch/inception', (route) => route.fulfill({ json: { allowed: true } }));
  await page.route('https://bingeapi.st/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Backup fixture</title>',
    }),
  );
  await page.route(/\/api\/subtitles\/mongolian\/inception(?:\.vtt)?$/, (route) =>
    route.fulfill({ contentType: 'text/vtt', body: mongolian }),
  );
  await page.route('**/api/learning/subtitles?**', (route) =>
    route.fulfill({ json: { english, mongolian, notice: 'Original fixture only.' } }),
  );
  const media = readFileSync('tests/fixtures/last-train.webm');
  await page.route('https://cinesrc.st/qa/original.webm', (route) =>
    route.fulfill({ contentType: 'video/webm', body: media }),
  );
  let loads = 0;
  await page.route('https://cinesrc.st/embed/movie/27205?**', (route) => {
    loads++;
    return route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><video muted preload="auto" src="/qa/original.webm" style="width:100%;height:100%"></video><script>
      const video=document.querySelector('video'), origin=${JSON.stringify(new URL(baseURL).origin)};
      const emit=(type,extra={})=>parent.postMessage({type:'cinesrc:'+type,...extra},origin);
      const clock=()=>({currentTime:video.currentTime,duration:video.duration});
      for(const name of ['timeupdate','seeked'])video.addEventListener(name,()=>emit(name,clock()));
      for(const name of ['play','pause','error'])video.addEventListener(name,()=>emit(name));
      video.addEventListener('loadedmetadata',()=>emit('loadedmetadata',{duration:video.duration}));
      addEventListener('message',e=>{
        if(e.origin!==origin||e.source!==parent||e.data.type!=='cinesrc:command')return;
        const {command,args}=e.data;
        if(command==='getDuration'&&Number.isFinite(video.duration))emit('response',{command,result:video.duration});
        if(command==='getCurrentTime'&&video.readyState)emit('response',{command,result:video.currentTime});
        if(command==='seek')video.currentTime=args[0];
        if(command==='play')video.play().catch(()=>{});
        if(command==='pause')video.pause();
        if(command==='setVolume')video.volume=args[0];
        if(command==='setMuted')video.muted=args[0];
      });
      emit('ready');
    </script>`,
    });
  });
  return { loads: () => loads };
}
