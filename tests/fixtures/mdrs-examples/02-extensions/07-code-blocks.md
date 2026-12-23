````mdrs
```typescript filename="auth.svelte.ts" mark=2,5..7
import { writable } from 'svelte/store';
import type { Session } from '$lib/types';

export function createAuthStore(initial: Session | null) {
    let session = $state(initial);
    let isAuthenticated = $derived(session !== null);
    return { get session() { return session; }, get isAuthenticated() { return isAuthenticated; } };
}
```
````

````mdrs
```diff filename="example.diff"
--- a/src/example.ts
+++ b/src/example.ts
@@ -1,3 +1,3 @@
 import { ai } from '$lib/server/ai';
-const MAX_ATTEMPTS = 2;
+const MAX_ATTEMPTS = 3;
```
````

````mdrs
```sh
bun install
bun run dev
```

```bash filename="deploy.sh"
#!/usr/bin/env bash
for app in web admin api jobs; do
  (cd "apps/$app" && bunx wrangler deploy)
done
```
````
