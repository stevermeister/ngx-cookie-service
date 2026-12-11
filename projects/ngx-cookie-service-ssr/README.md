# NGX Cookie Service SSR

Angular cookie service for browser and server-side rendering with `SsrCookieService`.

**[Documentation and live examples](https://ngx-cookie-service.netlify.app/)**

## Installation

```sh
npm install ngx-cookie-service-ssr

# or
pnpm add ngx-cookie-service-ssr
```

## Quick start

`SsrCookieService` is provided in root. Inject it into a component or service to read, set and delete cookies.

```typescript
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SsrCookieService } from 'ngx-cookie-service-ssr';

@Component({
  selector: 'app-cookie-example',
  template: `
    <button (click)="saveTheme()">Save theme</button>
    <button (click)="clearTheme()">Clear theme</button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CookieExample {
  private readonly cookies = inject(SsrCookieService);

  saveTheme(): void {
    this.cookies.set('theme', 'dark', { expires: 7, path: '/' });
    console.log(this.cookies.get('theme')); // 'dark'
  }

  clearTheme(): void {
    this.cookies.delete('theme', { path: '/' });
  }
}
```

`expires: 7` keeps the cookie for seven days. Use the same path when setting and deleting a cookie.

For SSR apps, install `ngx-cookie-service-ssr` as your cookie package. Angular's `AngularNodeAppEngine` or
`AngularAppEngine` supplies the request and response tokens used to read and write cookies on the server.
See the [SSR guide](https://ngx-cookie-service.netlify.app/getting-started/server-side-rendering/) for custom server setup.

For more examples, cookie options, API details and supported Angular versions, check the
[documentation](https://ngx-cookie-service.netlify.app/).

## Contributing

See the [contributing guide](https://ngx-cookie-service.netlify.app/reference/contributing/)
or [report an issue](https://github.com/stevermeister/ngx-cookie-service/issues).

## License

[MIT](https://github.com/stevermeister/ngx-cookie-service/blob/master/LICENSE)
