# TimeManagement (Pontaj Example)

Aplicatie pentru gestionarea pontajului si orelor suplimentare.

## Arhitectura

Proiectul contine 3 componente:

| Componenta | Tehnologie | Port TEST | Port LIVE |
|------------|------------|-----------|-----------|
| Frontend | Next.js | 3001 (intern) | 3002 (intern) |
| API | .NET 8 | 5002 | 5003 |
| Database | PostgreSQL 16 | intern | intern |

## Structura fisierelor

```
TimeManagement/
├── azure-pipelines.yml           # Pipeline principal deploy
├── azure-pipelines-rollback.yml  # Pipeline rollback
├── docker-compose.test.yml       # Docker Compose pentru TEST
├── docker-compose.live.yml       # Docker Compose pentru LIVE
├── Dockerfile                    # Dockerfile pentru API (.NET)
├── OvertimeRequestAPI/           # Codul sursa API
├── overtime-request-frontend/    # Codul sursa Frontend
│   └── Dockerfile               # Dockerfile pentru Frontend (Next.js)
└── nginx/
    ├── pontaj-test-custom.conf  # Config Nginx pentru TEST
    └── pontaj-live-custom.conf  # Config Nginx pentru LIVE
```

## Environments

| Environment | Branch | URL | Folder pe server |
|-------------|--------|-----|------------------|
| TEST | `test` | https://pontaj-test.example.com | /root/pontaj-app-test/TimeManagement |
| LIVE | `main` | https://pontaj.example.com | /root/pontaj-app-live/TimeManagement |

## CI/CD Pipeline

### Cum functioneaza

1. **Push pe `test`** → Deploy automat pe TEST
2. **Push pe `main`** → Deploy pe LIVE (cu aprobare manuala)

### Fluxul variabilelor de environment

```
Azure Library              →    Pipeline           →    Shell              →    Docker Compose
──────────────────────────────────────────────────────────────────────────────────────────────
TimeManagement-Test-Secrets
  POSTGRES_PASSWORD        →   $(POSTGRES_PASSWORD) →  export VAR=...    →   ${POSTGRES_PASSWORD}
```

**Explicatie pas cu pas:**

1. **Azure Library** (`Pipelines → Library → Variable groups`)
   - Contine variabilele secrete (parole, chei API, URL-uri)
   - Doua grupuri: `TimeManagement-Test-Secrets` si `TimeManagement-Live-Secrets`

2. **Pipeline YAML** (`variables: - group: ...`)
   - Incarca variabilele din Library
   - Le face disponibile ca `$(NUMEVAR)`

3. **Export in Shell**
   ```bash
   export POSTGRES_PASSWORD="'"$(POSTGRES_PASSWORD)"'"
   ```
   - Pipeline-ul ruleaza intr-un `sudo bash`
   - `$(VAR)` e inlocuit de Azure cu valoarea reala
   - `export` face variabila disponibila pentru procese copil

4. **Docker Compose**
   ```yaml
   POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?Database password is required}
   ```
   - `${VAR}` e un placeholder care primeste valoarea din environment
   - `:?mesaj` = eroare daca variabila nu exista
   - `:-default` = valoare default daca variabila nu exista

### Structura pipeline-ului

```yaml
stages:
  - stage: Debug                 # Ruleaza mereu - afiseaza info despre branch

  - stage: DeployTest            # Ruleaza DOAR pe branch test
    condition: eq(variables['Build.SourceBranch'], 'refs/heads/test')
    variables:
      - group: TimeManagement-Test-Secrets

  - stage: DeployLive            # Ruleaza DOAR pe branch main
    condition: eq(variables['Build.SourceBranch'], 'refs/heads/main')
    variables:
      - group: TimeManagement-Live-Secrets
    environment: 'production'    # Necesita aprobare manuala
```

### Ce face fiecare deploy

1. `git fetch && git reset --hard origin/branch` - Pull ultimul cod
2. `export VAR=...` - Seteaza variabilele de environment
3. `docker compose down` - Opreste containerele vechi
4. `docker compose up -d --build` - Rebuildeaza si porneste containerele
5. Asteapta ca toate containerele sa fie healthy
6. Copiaza config Nginx si face reload
7. Verifica ca portul API raspunde

## Rollback

Pentru rollback la un commit anterior:

1. Azure DevOps → Pipelines → `TimeManagement-Rollback`
2. Run pipeline
3. Introdu commit hash-ul dorit
4. Selecteaza environment (test/live)
5. Confirma

## Variabile de environment

### Pentru API (.NET)

| Variabila | Descriere |
|-----------|-----------|
| POSTGRES_PASSWORD | Parola PostgreSQL |
| POSTGRES_DB | Numele bazei de date |
| POSTGRES_USER | Username PostgreSQL |
| AZUREAD__TENANTID | Azure AD Tenant ID |
| AZUREAD__CLIENTID | Azure AD Client ID |
| AZUREAD__CLIENTSECRET | Azure AD Client Secret |
| AZUREAD__AUDIENCE | Azure AD Audience |
| PROJECTSAPI__BASEURL | URL-ul API-ului de proiecte |
| PROJECTSAPI__SCOPE | Scope pentru API proiecte |

### Pentru Frontend (Next.js)

| Variabila | Descriere |
|-----------|-----------|
| NEXT_PUBLIC_AZURE_TENANT_ID | Azure AD Tenant ID |
| NEXT_PUBLIC_AZURE_CLIENT_ID | Azure AD Client ID |
| NEXT_PUBLIC_API_SCOPE | Scope pentru API |
| NEXT_PUBLIC_API_URL | URL complet API (https://...) |
| NEXT_PUBLIC_API_BASE_URL | URL baza API |
| NEXT_PUBLIC_REDIRECT_URI | URL redirect dupa login |
| NEXT_PUBLIC_POST_LOGOUT_REDIRECT_URI | URL redirect dupa logout |
| NEXT_PUBLIC_DEV_MODE | true/false |

**Important:** Variabilele `NEXT_PUBLIC_*` sunt "baked in" la build time in Next.js. Daca le schimbi, trebuie rebuild.

## Comenzi utile

```bash
# Vezi containerele
docker ps --filter "name=overtime"

# Vezi logurile API
docker logs overtime-api-test --tail=100
docker logs overtime-api-live --tail=100

# Restart manual containere
cd /root/pontaj-app-test/TimeManagement
docker compose -f docker-compose.test.yml restart

# Rebuild manual (fara pipeline)
docker compose -f docker-compose.test.yml up -d --build

# Vezi variabilele din container
docker exec overtime-api-test printenv | grep -E "AZURE|POSTGRES|API"
```

## Troubleshooting

### Login Microsoft nu merge

1. Verifica variabilele in Azure Library (URL-uri corecte pentru environment)
2. Verifica ca Redirect URI din Azure AD include URL-ul aplicatiei
3. Rebuild frontend-ul (variabilele NEXT_PUBLIC sunt baked in)

### Container nu porneste

```bash
# Vezi logurile
docker logs overtime-api-test

# Verifica daca variabilele sunt setate
docker compose -f docker-compose.test.yml config
```

### Pipeline esueaza

1. Verifica ca variable group-ul exista si e legat corect
2. Verifica ca toate variabilele obligatorii sunt setate
3. Verifica logurile din Azure DevOps

### Network overlap error

```bash
# Sterge containerele si network-urile vechi
docker rm -f overtime-api-test overtime-frontend-test overtime-postgres-test
docker network prune -f
```


