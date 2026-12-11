# NGX Cookie Service

A tiny Angular service to read, set and delete cookies. Typed, tree-shakable, and ready for server-side rendering.

**[Documentation and live examples](https://ngx-cookie-service.netlify.app/)**

## Installation

```sh
npm i ngx-cookie-service

# or

pnpm i ngx-cookie-service
```

## Quick start

`CookieService` is provided in root. Inject it into a component or service to read, set and delete cookies.

```typescript
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';

@Component({
  selector: 'app-cookie-example',
  template: `
    <button (click)="saveTheme()">Save theme</button>
    <button (click)="clearTheme()">Clear theme</button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CookieExample {
  private readonly cookies = inject(CookieService);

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

For server-side rendering, install [ngx-cookie-service-ssr](https://www.npmjs.com/package/ngx-cookie-service-ssr)
and follow the [SSR guide](https://ngx-cookie-service.netlify.app/getting-started/server-side-rendering/).

For more examples, cookie options, API details and supported Angular versions, check the
[documentation](https://ngx-cookie-service.netlify.app/).

## Contributing

See the [contributing guide](https://ngx-cookie-service.netlify.app/reference/contributing/)
or [report an issue](https://github.com/stevermeister/ngx-cookie-service/issues).

## License

[MIT](https://github.com/stevermeister/ngx-cookie-service/blob/master/LICENSE)
