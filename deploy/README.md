# Development deployment

**Build and publish:** pushes to `development` automatically run **Build Development Images**. It verifies the app, then publishes the API and web images to GHCR with both an immutable `sha-<full-commit-sha>` tag and a moving `dev` tag. It can also be run manually from the Actions tab on `development`, which is useful for testing GHCR publishing. Git release tags are not used.

**Deploy:** run **Development Deploy** manually from the Actions tab, select the `development` branch, and choose an image tag. Use `dev` for the most recently published development image, or `sha-<full-commit-sha>` to pin a specific build. Deployment does not build or publish images. GitHub requires each manually dispatched workflow file to exist on the repository's default branch; both workflows reject runs selected from any branch other than `development`.

Docker is already installed on the server. Verify the deploy user can run `docker compose version` and Docker commands without `sudo`; the workflow connects using this account and invokes Docker Compose directly. The deploy user needs no saved GHCR login. Each deploy logs in to GHCR with the workflow run's own short-lived `GITHUB_TOKEN`, sent over the SSH connection's stdin, in a temporary Docker config that is used only for the image pull and deleted when the deploy script exits. If the deploy user still has an old saved login, remove it with `docker logout ghcr.io`. As an administrator, ensure `/opt/template-creation` exists and is owned by the deploy user, for example with `sudo install -d -o deploy -g deploy -m 750 /opt/template-creation` (replace `deploy` if your account has a different name). Copy `deploy/.env.example` to `/opt/template-creation/.env` and fill in the values. Set `REGISTRY_IMAGE` to `ghcr.io/<owner>/<repo>` (without the `-api` or `-web` suffix), and set `CORS_ORIGIN` to the public HTTPS origin. The Compose stack publishes Caddy on `127.0.0.1:${WEB_PORT:-8081}`; the existing host Nginx remains responsible for public ports 80/443 and TLS. The API requires a reachable `EXTERNAL_DATABASE_URL`; use URL-safe characters in `POSTGRES_PASSWORD` because it is embedded in the internal database URL. Keep `.env` private and back up the `postgres_data` volume.

Configure these GitHub Actions secrets for SSH deployment:

- `DEPLOY_HOST`: server hostname or IP.
- `DEPLOY_USER`: the existing deploy SSH account, with permission to run Docker Compose.
- `DEPLOY_SSH_KEY`: private SSH key for that user.
- `DEPLOY_KNOWN_HOSTS`: verified SSH host-key line(s) for the server.
- `DEPLOY_PATH`: `/opt/template-creation`, containing `.env`.
- `DEPLOY_PORT`: optional SSH port; defaults to `22`.

Get the server key out of band, verify its fingerprint against a trusted server console or infrastructure record, and store its `known_hosts` line(s) in `DEPLOY_KNOWN_HOSTS`. Do not populate this secret with an unverified `ssh-keyscan` result.

Add a `location /` proxy to the existing Nginx TLS virtual host for the development domain, preserving its current certificate and redirect configuration:

```nginx
location / {
	proxy_pass http://127.0.0.1:8081;
	proxy_set_header Host $host;
	proxy_set_header X-Real-IP $remote_addr;
	proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
	proxy_set_header X-Forwarded-Proto $scheme;
}
```

Test and reload Nginx using your server's normal process (for example, `sudo nginx -t && sudo systemctl reload nginx`). The deploy workflow copies the Compose file to the server, pulls the selected images using a short-lived GitHub token that is valid for that run only, runs database migrations, and starts the services. Caddy serves the frontend and proxies `/auth` to the API over the private Docker network; host Nginx handles public HTTPS. For production later, use a separate GitHub Environment with its own server credentials and approval rules.